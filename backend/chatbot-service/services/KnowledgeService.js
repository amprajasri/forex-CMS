const natural = require('natural');
const stringSimilarity = require('string-similarity');
const logger = require('./logger');

class KnowledgeService {
  constructor(pool) {
    this.pool = pool;
    this.stemmer = natural.PorterStemmer;
    this.tokenizer = new natural.WordTokenizer();
    this.tfidf = new natural.TfIdf();
    this.cache = new Map();
    this.cacheExpiry = 5 * 60 * 1000; // 5 minutes
    
    // Initialize knowledge base cache
    this.initializeCache();
  }

  async initializeCache() {
    try {
      await this.loadKnowledgeBase();
      logger.info('Knowledge base cache initialized');
    } catch (error) {
      logger.error('Failed to initialize knowledge base cache', error);
    }
  }

  async loadKnowledgeBase() {
    try {
      const query = `
        SELECT id, category, question, answer, keywords, priority
        FROM knowledge_base 
        WHERE is_active = true
        ORDER BY priority DESC, category
      `;
      
      const result = await this.pool.query(query);
      const knowledgeBase = result.rows;

      // Clear existing cache
      this.cache.clear();
      this.tfidf = new natural.TfIdf();

      // Process each knowledge base entry
      knowledgeBase.forEach((item, index) => {
        // Create searchable text combining question, keywords, and category
        const searchableText = [
          item.question,
          item.category,
          ...(item.keywords || [])
        ].join(' ').toLowerCase();

        // Add to TF-IDF for semantic search
        this.tfidf.addDocument(searchableText);

        // Cache the processed item
        this.cache.set(index, {
          ...item,
          searchableText,
          processedKeywords: this.processKeywords(item.keywords || [])
        });
      });

      logger.info(`Loaded ${knowledgeBase.length} knowledge base entries`);
    } catch (error) {
      logger.error('Error loading knowledge base', error);
      throw error;
    }
  }

  async findBestMatch(userQuery) {
    try {
      const processedQuery = this.preprocessQuery(userQuery);
      
      // If cache is old, reload
      if (this.cache.size === 0) {
        await this.loadKnowledgeBase();
      }

      const candidates = await this.findCandidates(processedQuery);
      
      if (candidates.length === 0) {
        return null;
      }

      // Score and rank candidates
      const scoredCandidates = candidates.map(candidate => ({
        ...candidate,
        confidence: this.calculateConfidence(processedQuery, candidate)
      }));

      // Sort by confidence score
      scoredCandidates.sort((a, b) => b.confidence - a.confidence);

      const bestMatch = scoredCandidates[0];
      
      logger.info('Knowledge base search completed', {
        query: userQuery,
        bestMatchId: bestMatch.id,
        confidence: bestMatch.confidence,
        candidatesCount: candidates.length
      });

      return bestMatch.confidence > 0.3 ? bestMatch : null;
    } catch (error) {
      logger.error('Error finding best match', error);
      return null;
    }
  }

  preprocessQuery(query) {
    // Clean and normalize the query
    const cleaned = query.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // Tokenize and stem
    const tokens = this.tokenizer.tokenize(cleaned);
    const stemmed = tokens.map(token => this.stemmer.stem(token));

    return {
      original: query,
      cleaned,
      tokens,
      stemmed,
      stemmedText: stemmed.join(' ')
    };
  }

  async findCandidates(processedQuery) {
    const candidates = [];
    
    // Method 1: Keyword matching
    const keywordMatches = this.findKeywordMatches(processedQuery);
    candidates.push(...keywordMatches);

    // Method 2: TF-IDF semantic search
    const semanticMatches = this.findSemanticMatches(processedQuery);
    candidates.push(...semanticMatches);

    // Method 3: String similarity
    const similarityMatches = this.findSimilarityMatches(processedQuery);
    candidates.push(...similarityMatches);

    // Remove duplicates
    const uniqueCandidates = this.removeDuplicates(candidates);
    
    return uniqueCandidates;
  }

  findKeywordMatches(processedQuery) {
    const matches = [];
    
    this.cache.forEach((item, index) => {
      let score = 0;
      
      // Check keyword matches
      if (item.processedKeywords.length > 0) {
        const matchingKeywords = item.processedKeywords.filter(keyword =>
          processedQuery.stemmedText.includes(keyword) ||
          processedQuery.cleaned.includes(keyword)
        );
        score += (matchingKeywords.length / item.processedKeywords.length) * 0.8;
      }

      // Check category match
      if (processedQuery.cleaned.includes(item.category.toLowerCase())) {
        score += 0.3;
      }

      // Check question similarity
      const questionSimilarity = stringSimilarity.compareTwoStrings(
        processedQuery.cleaned,
        item.question.toLowerCase()
      );
      score += questionSimilarity * 0.6;

      if (score > 0.2) {
        matches.push({
          ...item,
          index,
          keywordScore: score
        });
      }
    });

    return matches;
  }

  findSemanticMatches(processedQuery) {
    const matches = [];
    
    try {
      // Use TF-IDF to find semantically similar documents
      const scores = this.tfidf.tfidfs(processedQuery.stemmedText);
      
      scores.forEach((score, index) => {
        if (score > 0.1 && this.cache.has(index)) {
          matches.push({
            ...this.cache.get(index),
            index,
            semanticScore: score
          });
        }
      });
    } catch (error) {
      logger.error('Error in semantic matching', error);
    }

    return matches;
  }

  findSimilarityMatches(processedQuery) {
    const matches = [];
    
    this.cache.forEach((item, index) => {
      // Calculate string similarity with question and searchable text
      const questionSimilarity = stringSimilarity.compareTwoStrings(
        processedQuery.cleaned,
        item.question.toLowerCase()
      );
      
      const textSimilarity = stringSimilarity.compareTwoStrings(
        processedQuery.cleaned,
        item.searchableText
      );

      const maxSimilarity = Math.max(questionSimilarity, textSimilarity);

      if (maxSimilarity > 0.3) {
        matches.push({
          ...item,
          index,
          similarityScore: maxSimilarity
        });
      }
    });

    return matches;
  }

  calculateConfidence(processedQuery, candidate) {
    let confidence = 0;
    
    // Keyword score (40% weight)
    if (candidate.keywordScore) {
      confidence += candidate.keywordScore * 0.4;
    }

    // Semantic score (30% weight)
    if (candidate.semanticScore) {
      confidence += Math.min(candidate.semanticScore, 1) * 0.3;
    }

    // Similarity score (25% weight)
    if (candidate.similarityScore) {
      confidence += candidate.similarityScore * 0.25;
    }

    // Priority boost (5% weight)
    const priorityBoost = Math.min(candidate.priority / 5, 1) * 0.05;
    confidence += priorityBoost;

    // Exact question match bonus
    if (candidate.question.toLowerCase() === processedQuery.cleaned) {
      confidence += 0.3;
    }

    // Normalize confidence to 0-1 range
    return Math.min(confidence, 1);
  }

  processKeywords(keywords) {
    return keywords.map(keyword => 
      this.stemmer.stem(keyword.toLowerCase().trim())
    );
  }

  removeDuplicates(candidates) {
    const seen = new Set();
    return candidates.filter(candidate => {
      if (seen.has(candidate.id)) {
        return false;
      }
      seen.add(candidate.id);
      return true;
    });
  }

  // Admin methods for managing knowledge base
  async addKnowledgeEntry(category, question, answer, keywords = [], priority = 1) {
    try {
      const query = `
        INSERT INTO knowledge_base (category, question, answer, keywords, priority)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
      `;
      
      const result = await this.pool.query(query, [category, question, answer, keywords, priority]);
      
      // Reload cache to include new entry
      await this.loadKnowledgeBase();
      
      logger.info('Knowledge base entry added', { id: result.rows[0].id, category });
      
      return result.rows[0];
    } catch (error) {
      logger.error('Error adding knowledge base entry', error);
      throw error;
    }
  }

  async updateKnowledgeEntry(id, updates) {
    try {
      const setClause = Object.keys(updates)
        .map((key, index) => `${key} = $${index + 2}`)
        .join(', ');
      
      const query = `
        UPDATE knowledge_base 
        SET ${setClause}, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        RETURNING *
      `;
      
      const values = [id, ...Object.values(updates)];
      const result = await this.pool.query(query, values);
      
      if (result.rows.length > 0) {
        await this.loadKnowledgeBase();
        logger.info('Knowledge base entry updated', { id });
      }
      
      return result.rows[0];
    } catch (error) {
      logger.error('Error updating knowledge base entry', error);
      throw error;
    }
  }

  async deleteKnowledgeEntry(id) {
    try {
      const query = `
        UPDATE knowledge_base 
        SET is_active = false, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        RETURNING *
      `;
      
      const result = await this.pool.query(query, [id]);
      
      if (result.rows.length > 0) {
        await this.loadKnowledgeBase();
        logger.info('Knowledge base entry deactivated', { id });
      }
      
      return result.rows[0];
    } catch (error) {
      logger.error('Error deleting knowledge base entry', error);
      throw error;
    }
  }

  async getAnalytics() {
    try {
      const query = `
        SELECT 
          kb.category,
          kb.question,
          COUNT(cm.id) as usage_count,
          AVG(cm.confidence_score) as avg_confidence,
          COUNT(CASE WHEN cm.is_helpful = true THEN 1 END) as helpful_count,
          COUNT(CASE WHEN cm.is_helpful = false THEN 1 END) as not_helpful_count
        FROM knowledge_base kb
        LEFT JOIN chat_messages cm ON kb.id = cm.knowledge_base_id
        WHERE kb.is_active = true
        GROUP BY kb.id, kb.category, kb.question
        ORDER BY usage_count DESC, avg_confidence DESC
      `;
      
      const result = await this.pool.query(query);
      return result.rows;
    } catch (error) {
      logger.error('Error getting knowledge base analytics', error);
      throw error;
    }
  }
}

module.exports = KnowledgeService;