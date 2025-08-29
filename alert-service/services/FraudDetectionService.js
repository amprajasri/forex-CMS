const logger = require('../../shared/utils/logger');

class FraudDetectionService {
  static async analyzeTransaction(transactionData) {
    try {
      let riskScore = 0;
      const riskFactors = [];

      // 1. Amount-based risk assessment
      const amountRisk = this.assessAmountRisk(transactionData.amount, transactionData.currency);
      riskScore += amountRisk.score;
      if (amountRisk.factor) riskFactors.push(amountRisk.factor);

      // 2. Frequency analysis
      const frequencyRisk = await this.assessFrequencyRisk(transactionData);
      riskScore += frequencyRisk.score;
      if (frequencyRisk.factor) riskFactors.push(frequencyRisk.factor);

      // 3. Time-based analysis
      const timeRisk = this.assessTimeRisk(transactionData.createdAt);
      riskScore += timeRisk.score;
      if (timeRisk.factor) riskFactors.push(timeRisk.factor);

      // 4. Geographic analysis
      const geoRisk = await this.assessGeographicRisk(transactionData);
      riskScore += geoRisk.score;
      if (geoRisk.factor) riskFactors.push(geoRisk.factor);

      // 5. Velocity analysis
      const velocityRisk = await this.assessVelocityRisk(transactionData);
      riskScore += velocityRisk.score;
      if (velocityRisk.factor) riskFactors.push(velocityRisk.factor);

      // 6. Pattern analysis
      const patternRisk = await this.assessPatternRisk(transactionData);
      riskScore += patternRisk.score;
      if (patternRisk.factor) riskFactors.push(patternRisk.factor);

      // Normalize risk score to 0-100
      riskScore = Math.min(100, Math.max(0, riskScore));

      const isSuspicious = riskScore >= 60; // Threshold for suspicious activity

      return {
        isSuspicious,
        riskScore,
        riskFactors,
        analysisTimestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Error in fraud detection analysis:', error);
      return {
        isSuspicious: false,
        riskScore: 0,
        riskFactors: [],
        error: 'Analysis failed'
      };
    }
  }

  static assessAmountRisk(amount, currency) {
    const amountInUSD = this.convertToUSD(amount, currency);
    
    if (amountInUSD > 10000) {
      return { score: 25, factor: 'High transaction amount' };
    } else if (amountInUSD > 5000) {
      return { score: 15, factor: 'Moderately high transaction amount' };
    } else if (amountInUSD > 1000) {
      return { score: 5, factor: null };
    }
    
    return { score: 0, factor: null };
  }

  static async assessFrequencyRisk(transactionData) {
    try {
      // This would typically query the database for recent transactions
      // For now, we'll simulate the analysis
      const recentTransactionCount = await this.getRecentTransactionCount(
        transactionData.userId, 
        transactionData.cardId, 
        60 // last 60 minutes
      );

      if (recentTransactionCount > 10) {
        return { score: 30, factor: 'Extremely high transaction frequency' };
      } else if (recentTransactionCount > 5) {
        return { score: 20, factor: 'High transaction frequency' };
      } else if (recentTransactionCount > 3) {
        return { score: 10, factor: 'Moderate transaction frequency' };
      }

      return { score: 0, factor: null };
    } catch (error) {
      logger.error('Error assessing frequency risk:', error);
      return { score: 0, factor: null };
    }
  }

  static assessTimeRisk(timestamp) {
    const hour = new Date(timestamp).getHours();
    
    // Unusual hours (2 AM - 6 AM)
    if (hour >= 2 && hour <= 6) {
      return { score: 15, factor: 'Transaction during unusual hours' };
    }
    
    // Late night (10 PM - 2 AM)
    if (hour >= 22 || hour <= 2) {
      return { score: 5, factor: 'Late night transaction' };
    }
    
    return { score: 0, factor: null };
  }

  static async assessGeographicRisk(transactionData) {
    try {
      // This would analyze location data if available
      // For simulation, we'll check for rapid geographic changes
      
      if (transactionData.metadata && transactionData.metadata.location) {
        const lastLocation = await this.getLastTransactionLocation(transactionData.userId);
        
        if (lastLocation && this.calculateDistance(lastLocation, transactionData.metadata.location) > 500) {
          return { score: 25, factor: 'Transaction from unusual geographic location' };
        }
      }

      return { score: 0, factor: null };
    } catch (error) {
      logger.error('Error assessing geographic risk:', error);
      return { score: 0, factor: null };
    }
  }

  static async assessVelocityRisk(transactionData) {
    try {
      const totalAmountLast24h = await this.getTotalAmountLast24Hours(
        transactionData.userId,
        transactionData.cardId
      );

      const velocityInUSD = this.convertToUSD(totalAmountLast24h, transactionData.currency);

      if (velocityInUSD > 20000) {
        return { score: 35, factor: 'Extremely high transaction velocity' };
      } else if (velocityInUSD > 10000) {
        return { score: 25, factor: 'High transaction velocity' };
      } else if (velocityInUSD > 5000) {
        return { score: 15, factor: 'Moderate transaction velocity' };
      }

      return { score: 0, factor: null };
    } catch (error) {
      logger.error('Error assessing velocity risk:', error);
      return { score: 0, factor: null };
    }
  }

  static async assessPatternRisk(transactionData) {
    try {
      // Check for round number patterns
      if (transactionData.amount % 100 === 0 && transactionData.amount >= 1000) {
        return { score: 10, factor: 'Round amount transaction pattern' };
      }

      // Check for repeating amounts
      const recentSimilarTransactions = await this.getRecentSimilarAmountTransactions(
        transactionData.userId,
        transactionData.amount,
        transactionData.currency
      );

      if (recentSimilarTransactions > 3) {
        return { score: 20, factor: 'Repeating transaction amount pattern' };
      }

      return { score: 0, factor: null };
    } catch (error) {
      logger.error('Error assessing pattern risk:', error);
      return { score: 0, factor: null };
    }
  }

  // Helper methods (these would interact with actual database in production)
  static convertToUSD(amount, currency) {
    // Simplified currency conversion
    const rates = {
      'USD': 1,
      'EUR': 1.1,
      'GBP': 1.3,
      'JPY': 0.0067,
      'CAD': 0.75,
      'AUD': 0.65,
      'CHF': 1.05,
      'SGD': 0.74
    };
    return amount * (rates[currency] || 1);
  }

  static async getRecentTransactionCount(userId, cardId, minutes) {
    // This would query the actual database
    // For simulation, return a random number
    return Math.floor(Math.random() * 8);
  }

  static async getLastTransactionLocation(userId) {
    // This would query the actual database for location data
    return null;
  }

  static calculateDistance(location1, location2) {
    // Simplified distance calculation
    // In production, this would use proper geolocation formulas
    return Math.random() * 1000;
  }

  static async getTotalAmountLast24Hours(userId, cardId) {
    // This would query the actual database
    // For simulation, return a random amount
    return Math.random() * 15000;
  }

  static async getRecentSimilarAmountTransactions(userId, amount, currency) {
    // This would query the actual database
    // For simulation, return a random count
    return Math.floor(Math.random() * 5);
  }

  static async checkBlacklist(userId, cardId, merchantId) {
    // Check against blacklisted users, cards, or merchants
    // This would typically query a blacklist database
    return false;
  }

  static async analyzeTransactionBehavior(userId) {
    // Analyze user's historical transaction behavior
    // This would involve machine learning models in production
    return {
      isTypicalBehavior: true,
      behaviorScore: 85
    };
  }
}

module.exports = FraudDetectionService;
