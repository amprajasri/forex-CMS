const { database, logger } = require('../../shared');
const crypto = require('crypto');
const moment = require('moment');

class TransactionValidationService {
  static serviceLogger = logger.createLogger('transaction-validation-service');

  // Main validation method called before processing a transaction
  static async validateTransaction(transactionData) {
    try {
      this.serviceLogger.info(`Starting validation for transaction`, { 
        userId: transactionData.userId,
        amount: transactionData.amount,
        type: transactionData.type 
      });

      const validationResult = {
        isValid: true,
        requiresVerification: false,
        riskLevel: 'LOW',
        riskScore: 0,
        triggeredRules: [],
        verificationToken: null,
        actions: []
      };

      // Step 1: Basic validation
      const basicValidation = await this.performBasicValidation(transactionData);
      if (!basicValidation.isValid) {
        return { ...validationResult, ...basicValidation };
      }

      // Step 2: Get user card limits and spending patterns
      const userContext = await this.getUserContext(transactionData.userId, transactionData.cardId);
      
      // Step 3: Check if transaction requires verification (>50% of limit)
      const verificationCheck = await this.checkVerificationRequirement(transactionData, userContext);
      
      // Step 4: Run fraud detection rules
      const fraudCheck = await this.runFraudDetection(transactionData, userContext);
      
      // Step 5: Calculate final risk score and determine actions
      const finalResult = this.calculateFinalRisk(validationResult, verificationCheck, fraudCheck);
      
      // Step 6: If verification required, create verification record
      if (finalResult.requiresVerification) {
        finalResult.verificationToken = await this.createVerificationRequest(transactionData, finalResult);
      }

      // Step 7: Log risk assessment
      await this.logRiskAssessment(transactionData, finalResult);

      this.serviceLogger.info(`Transaction validation completed`, {
        userId: transactionData.userId,
        riskLevel: finalResult.riskLevel,
        requiresVerification: finalResult.requiresVerification,
        riskScore: finalResult.riskScore
      });

      return finalResult;

    } catch (error) {
      this.serviceLogger.error('Error in transaction validation:', error);
      throw error;
    }
  }

  // Basic validation checks
  static async performBasicValidation(transactionData) {
    const errors = [];

    // Check required fields
    if (!transactionData.userId || !transactionData.amount || !transactionData.currency) {
      errors.push('Missing required transaction data');
    }

    // Check amount is positive
    if (transactionData.amount <= 0) {
      errors.push('Transaction amount must be positive');
    }

    // Check if card is active and valid
    if (transactionData.cardId) {
      const card = await this.getCardDetails(transactionData.cardId);
      if (!card || !card.is_active) {
        errors.push('Card is not active or does not exist');
      }
      
      if (card && card.expiry_date && new Date(card.expiry_date) < new Date()) {
        errors.push('Card has expired');
      }
    }

    return {
      isValid: errors.length === 0,
      errors: errors
    };
  }

  // Check if transaction requires email verification
  static async checkVerificationRequirement(transactionData, userContext) {
    try {
      const { amount, type } = transactionData;
      const { card } = userContext;

      // Only check for outgoing transactions
      const outgoingTypes = ['WITHDRAWAL', 'TRANSFER', 'EXCHANGE', 'PAYMENT'];
      if (!outgoingTypes.includes(type)) {
        return { requiresVerification: false, reason: 'incoming_transaction' };
      }

      // Get applicable limit (daily or monthly based on configuration)
      const dailyLimit = parseFloat(card.daily_limit) || 0;
      const monthlyLimit = parseFloat(card.monthly_limit) || 0;

      // Check against daily limit
      if (dailyLimit > 0) {
        const percentageOfDaily = (amount / dailyLimit) * 100;
        if (percentageOfDaily >= 50) {
          return {
            requiresVerification: true,
            reason: 'large_payment_daily',
            percentage: percentageOfDaily,
            limit: dailyLimit,
            limitType: 'daily'
          };
        }
      }

      // Check against monthly limit
      if (monthlyLimit > 0) {
        const percentageOfMonthly = (amount / monthlyLimit) * 100;
        if (percentageOfMonthly >= 50) {
          return {
            requiresVerification: true,
            reason: 'large_payment_monthly',
            percentage: percentageOfMonthly,
            limit: monthlyLimit,
            limitType: 'monthly'
          };
        }
      }

      return { requiresVerification: false };

    } catch (error) {
      this.serviceLogger.error('Error checking verification requirement:', error);
      return { requiresVerification: false, error: error.message };
    }
  }

  // Run fraud detection algorithms
  static async runFraudDetection(transactionData, userContext) {
    try {
      const { userId, amount, cardId, merchantName, location } = transactionData;
      let totalRiskScore = 0;
      const triggeredRules = [];
      const riskFactors = {};

      // Get active fraud detection rules
      const rules = await this.getFraudDetectionRules();

      for (const rule of rules) {
        const ruleResult = await this.evaluateRule(rule, transactionData, userContext);
        if (ruleResult.triggered) {
          totalRiskScore += rule.risk_score;
          triggeredRules.push({
            ruleId: rule.id,
            ruleName: rule.rule_name,
            riskScore: rule.risk_score,
            details: ruleResult.details
          });
          riskFactors[rule.rule_type] = ruleResult.details;
        }
      }

      // Determine risk level based on total score
      let riskLevel = 'LOW';
      if (totalRiskScore >= 80) riskLevel = 'CRITICAL';
      else if (totalRiskScore >= 60) riskLevel = 'HIGH';
      else if (totalRiskScore >= 30) riskLevel = 'MEDIUM';

      return {
        riskScore: totalRiskScore,
        riskLevel,
        triggeredRules,
        riskFactors
      };

    } catch (error) {
      this.serviceLogger.error('Error in fraud detection:', error);
      return {
        riskScore: 0,
        riskLevel: 'LOW',
        triggeredRules: [],
        riskFactors: {}
      };
    }
  }

  // Evaluate individual fraud detection rule
  static async evaluateRule(rule, transactionData, userContext) {
    const { conditions } = rule;
    const { userId, amount, cardId, timestamp } = transactionData;

    try {
      switch (rule.rule_type) {
        case 'amount':
          return await this.evaluateAmountRule(conditions, transactionData, userContext);
        
        case 'velocity':
          return await this.evaluateVelocityRule(conditions, transactionData);
        
        case 'pattern':
          return await this.evaluatePatternRule(conditions, transactionData, userContext);
        
        case 'location':
          return await this.evaluateLocationRule(conditions, transactionData, userContext);
        
        default:
          return { triggered: false };
      }
    } catch (error) {
      this.serviceLogger.error(`Error evaluating rule ${rule.rule_name}:`, error);
      return { triggered: false };
    }
  }

  // Evaluate amount-based rules
  static async evaluateAmountRule(conditions, transactionData, userContext) {
    const { amount } = transactionData;
    const { card } = userContext;

    if (conditions.min_amount && amount >= conditions.min_amount) {
      return {
        triggered: true,
        details: {
          amount,
          threshold: conditions.min_amount,
          message: `Transaction amount ${amount} exceeds threshold ${conditions.min_amount}`
        }
      };
    }

    if (conditions.percentage_of_limit && card) {
      const limit = parseFloat(card.daily_limit) || parseFloat(card.monthly_limit) || 0;
      const percentage = (amount / limit) * 100;
      
      if (percentage >= conditions.percentage_of_limit) {
        return {
          triggered: true,
          details: {
            amount,
            limit,
            percentage: percentage.toFixed(2),
            threshold: conditions.percentage_of_limit,
            message: `Transaction is ${percentage.toFixed(1)}% of card limit`
          }
        };
      }
    }

    return { triggered: false };
  }

  // Evaluate velocity-based rules
  static async evaluateVelocityRule(conditions, transactionData) {
    const { userId, cardId } = transactionData;
    const now = new Date();

    // Check hourly velocity
    if (conditions.max_transactions_per_hour) {
      const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      const hourlyCount = await this.getTransactionCount(userId, cardId, hourAgo, now);
      
      if (hourlyCount >= conditions.max_transactions_per_hour) {
        return {
          triggered: true,
          details: {
            count: hourlyCount,
            threshold: conditions.max_transactions_per_hour,
            period: 'hour',
            message: `${hourlyCount} transactions in the last hour`
          }
        };
      }
    }

    // Check daily velocity
    if (conditions.max_transactions_per_day) {
      const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const dailyCount = await this.getTransactionCount(userId, cardId, dayAgo, now);
      
      if (dailyCount >= conditions.max_transactions_per_day) {
        return {
          triggered: true,
          details: {
            count: dailyCount,
            threshold: conditions.max_transactions_per_day,
            period: 'day',
            message: `${dailyCount} transactions in the last 24 hours`
          }
        };
      }
    }

    return { triggered: false };
  }

  // Evaluate pattern-based rules
  static async evaluatePatternRule(conditions, transactionData, userContext) {
    const { userId, amount, merchantName, timestamp } = transactionData;

    // Check for unusual time patterns
    if (conditions.night_hours) {
      const hour = new Date(timestamp).getHours();
      const { start, end } = conditions.night_hours;
      
      const isNightTime = (hour >= start || hour <= end);
      if (isNightTime && conditions.max_night_transactions) {
        const nightCount = await this.getNightTransactionCount(userId);
        if (nightCount >= conditions.max_night_transactions) {
          return {
            triggered: true,
            details: {
              hour,
              nightCount,
              threshold: conditions.max_night_transactions,
              message: `Transaction at ${hour}:00 during night hours`
            }
          };
        }
      }
    }

    // Check for duplicate transactions
    if (conditions.same_amount_window_minutes) {
      const windowStart = new Date(timestamp.getTime() - conditions.same_amount_window_minutes * 60 * 1000);
      const duplicateCount = await this.getDuplicateTransactionCount(userId, amount, windowStart, timestamp);
      
      if (duplicateCount > 0) {
        return {
          triggered: true,
          details: {
            amount,
            duplicateCount,
            windowMinutes: conditions.same_amount_window_minutes,
            message: `Duplicate transaction amount ${amount} within ${conditions.same_amount_window_minutes} minutes`
          }
        };
      }
    }

    return { triggered: false };
  }

  // Create verification request
  static async createVerificationRequest(transactionData, validationResult) {
    try {
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

      const verificationType = validationResult.riskLevel === 'CRITICAL' ? 'fraud_alert' :
                              validationResult.riskLevel === 'HIGH' ? 'suspicious_activity' :
                              'large_payment';

      const query = `
        INSERT INTO transaction_verifications (
          transaction_id, user_id, verification_type, verification_token,
          amount, currency, percentage_of_limit, expires_at, verification_data
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING id, verification_token
      `;

      const values = [
        transactionData.transactionId || null,
        transactionData.userId,
        verificationType,
        token,
        transactionData.amount,
        transactionData.currency,
        validationResult.percentageOfLimit || null,
        expiresAt,
        JSON.stringify({
          riskScore: validationResult.riskScore,
          triggeredRules: validationResult.triggeredRules,
          timestamp: new Date()
        })
      ];

      const result = await database.query(query, values);
      
      this.serviceLogger.info('Verification request created', {
        userId: transactionData.userId,
        token: token.substring(0, 8) + '...',
        type: verificationType
      });

      return token;

    } catch (error) {
      this.serviceLogger.error('Error creating verification request:', error);
      throw error;
    }
  }

  // Calculate final risk assessment
  static calculateFinalRisk(baseResult, verificationCheck, fraudCheck) {
    let finalResult = { ...baseResult };

    // Apply verification requirement
    if (verificationCheck.requiresVerification) {
      finalResult.requiresVerification = true;
      finalResult.verificationReason = verificationCheck.reason;
      finalResult.percentageOfLimit = verificationCheck.percentage;
      finalResult.limitType = verificationCheck.limitType;
    }

    // Apply fraud detection results
    finalResult.riskScore = Math.max(finalResult.riskScore, fraudCheck.riskScore);
    finalResult.riskLevel = this.getHigherRiskLevel(finalResult.riskLevel, fraudCheck.riskLevel);
    finalResult.triggeredRules = [...finalResult.triggeredRules, ...fraudCheck.triggeredRules];
    finalResult.riskFactors = { ...finalResult.riskFactors, ...fraudCheck.riskFactors };

    // If risk is CRITICAL, always require verification
    if (finalResult.riskLevel === 'CRITICAL') {
      finalResult.requiresVerification = true;
      finalResult.verificationReason = 'critical_risk';
    }

    // Determine actions based on risk level
    if (finalResult.riskLevel === 'CRITICAL') {
      finalResult.actions = ['BLOCK', 'VERIFY', 'ALERT_ADMIN'];
    } else if (finalResult.riskLevel === 'HIGH') {
      finalResult.actions = ['VERIFY', 'FLAG'];
    } else if (finalResult.requiresVerification) {
      finalResult.actions = ['VERIFY'];
    } else {
      finalResult.actions = ['ALLOW'];
    }

    return finalResult;
  }

  // Helper methods
  static getHigherRiskLevel(level1, level2) {
    const levels = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
    const index1 = levels.indexOf(level1);
    const index2 = levels.indexOf(level2);
    return levels[Math.max(index1, index2)];
  }

  static async getUserContext(userId, cardId) {
    const userQuery = 'SELECT id, email, first_name, last_name FROM users WHERE id = $1';
    const userResult = await database.query(userQuery, [userId]);

    const cardQuery = `
      SELECT id, user_id, card_number, bank_name, daily_limit, monthly_limit, 
             expiry_date, is_active
      FROM cards WHERE id = $1 AND user_id = $2
    `;
    const cardResult = await database.query(cardQuery, [cardId, userId]);

    return {
      user: userResult.rows[0],
      card: cardResult.rows[0]
    };
  }

  static async getCardDetails(cardId) {
    const query = 'SELECT * FROM cards WHERE id = $1';
    const result = await database.query(query, [cardId]);
    return result.rows[0];
  }

  static async getFraudDetectionRules() {
    const query = 'SELECT * FROM fraud_detection_rules WHERE is_active = true ORDER BY risk_score DESC';
    const result = await database.query(query);
    return result.rows;
  }

  static async getTransactionCount(userId, cardId, startDate, endDate) {
    const query = `
      SELECT COUNT(*) as count
      FROM transactions 
      WHERE user_id = $1 AND account_id = $2 
        AND created_at >= $3 AND created_at <= $4
        AND status = 'COMPLETED'
    `;
    const result = await database.query(query, [userId, cardId, startDate, endDate]);
    return parseInt(result.rows[0].count) || 0;
  }

  static async getNightTransactionCount(userId) {
    const today = new Date().toISOString().split('T')[0];
    const query = `
      SELECT COUNT(*) as count
      FROM transactions 
      WHERE user_id = $1 
        AND DATE(created_at) = $2
        AND (EXTRACT(HOUR FROM created_at) >= 23 OR EXTRACT(HOUR FROM created_at) <= 6)
        AND status = 'COMPLETED'
    `;
    const result = await database.query(query, [userId, today]);
    return parseInt(result.rows[0].count) || 0;
  }

  static async getDuplicateTransactionCount(userId, amount, startDate, endDate) {
    const query = `
      SELECT COUNT(*) as count
      FROM transactions 
      WHERE user_id = $1 AND amount = $2
        AND created_at >= $3 AND created_at < $4
        AND status = 'COMPLETED'
    `;
    const result = await database.query(query, [userId, amount, startDate, endDate]);
    return parseInt(result.rows[0].count) || 0;
  }

  static async logRiskAssessment(transactionData, validationResult) {
    try {
      const query = `
        INSERT INTO transaction_risk_scores (
          transaction_id, user_id, total_risk_score, risk_level, 
          triggered_rules, risk_factors, action_taken
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      `;

      const values = [
        transactionData.transactionId || null,
        transactionData.userId,
        validationResult.riskScore,
        validationResult.riskLevel,
        JSON.stringify(validationResult.triggeredRules),
        JSON.stringify(validationResult.riskFactors),
        JSON.stringify(validationResult.actions)
      ];

      await database.query(query, values);
    } catch (error) {
      this.serviceLogger.error('Error logging risk assessment:', error);
    }
  }
}

module.exports = TransactionValidationService;