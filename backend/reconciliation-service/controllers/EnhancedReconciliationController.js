const { validationResult } = require('express-validator');
const { logger, database } = require('../../shared');
const ReconciliationBatch = require('../models/ReconciliationBatch');
const ReconciliationRecord = require('../models/ReconciliationRecord');
const ReconciliationEngine = require('../services/ReconciliationEngine');
const TransactionService = require('../services/TransactionService');
const TransactionValidationService = require('../services/TransactionValidationService');
const EmailVerificationService = require('../services/EmailVerificationService');
const crypto = require('crypto');

const serviceLogger = logger.createLogger('enhanced-reconciliation-controller');

class EnhancedReconciliationController {
  
  // Validate and process a single transaction with fraud detection
  static async validateTransaction(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const {
        amount,
        currency,
        merchantName,
        merchantId,
        type,
        cardNumber,
        location,
        deviceInfo,
        userIp
      } = req.body;

      const userId = req.user.id;

      // Prepare transaction data
      const transactionData = {
        userId,
        amount: parseFloat(amount),
        currency,
        merchantName,
        merchantId,
        type,
        cardNumber: cardNumber ? cardNumber.slice(-4) : null, // Store only last 4 digits
        location,
        deviceInfo,
        userIp,
        timestamp: new Date()
      };

      serviceLogger.info('Processing transaction validation', {
        userId,
        amount: transactionData.amount,
        currency,
        merchantName,
        type
      });

      // Run comprehensive validation
      const validationResult = await TransactionValidationService.validateTransaction(transactionData);

      // Log validation result
      serviceLogger.info('Transaction validation completed', {
        userId,
        isLegitimate: validationResult.isLegitimate,
        riskScore: validationResult.riskScore,
        requiresVerification: validationResult.requiresVerification,
        triggeredRulesCount: validationResult.triggeredRules.length
      });

      let response = {
        success: true,
        transaction: {
          amount: transactionData.amount,
          currency: transactionData.currency,
          merchantName: transactionData.merchantName,
          type: transactionData.type
        },
        validation: {
          isLegitimate: validationResult.isLegitimate,
          riskScore: validationResult.riskScore,
          riskLevel: validationResult.riskLevel,
          requiresVerification: validationResult.requiresVerification,
          triggeredRules: validationResult.triggeredRules.map(rule => ({
            type: rule.rule_type,
            severity: rule.severity,
            message: rule.details.message
          }))
        }
      };

      // If verification is required, create verification record and send email
      if (validationResult.requiresVerification) {
        
        // Create transaction record first
        const insertTransactionQuery = `
          INSERT INTO transactions (
            user_id, amount, currency, merchant_name, merchant_id, type, 
            card_last_four, location, device_info, user_ip, status, risk_score, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
          RETURNING id
        `;

        const transactionResult = await database.query(insertTransactionQuery, [
          userId, transactionData.amount, transactionData.currency,
          transactionData.merchantName, transactionData.merchantId, transactionData.type,
          transactionData.cardNumber, JSON.stringify(transactionData.location),
          JSON.stringify(transactionData.deviceInfo), transactionData.userIp,
          'pending_verification', validationResult.riskScore
        ]);

        const transactionId = transactionResult.rows[0].id;

        // Generate verification token
        const verificationToken = crypto.randomBytes(32).toString('hex');

        // Create verification record
        const insertVerificationQuery = `
          INSERT INTO transaction_verifications (
            transaction_id, user_id, verification_token, risk_score, 
            verification_reason, amount, currency, status, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
          RETURNING id
        `;

        const verificationResult = await database.query(insertVerificationQuery, [
          transactionId, userId, verificationToken, validationResult.riskScore,
          validationResult.verificationReason, transactionData.amount, 
          transactionData.currency, 'pending'
        ]);

        const verificationId = verificationResult.rows[0].id;

        // Send verification email
        try {
          await EmailVerificationService.sendVerificationEmail(
            verificationToken,
            transactionData,
            validationResult
          );

          serviceLogger.info('Verification email sent successfully', {
            verificationId,
            transactionId,
            userId
          });

        } catch (emailError) {
          serviceLogger.error('Failed to send verification email:', emailError);
          // Update verification status to failed
          await database.query(
            'UPDATE transaction_verifications SET status = $1 WHERE id = $2',
            ['email_failed', verificationId]
          );
        }

        // Add verification info to response
        response.verification = {
          ...response.validation,
          verificationId,
          verificationToken,
          expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
          message: 'Transaction requires verification. Please check your email.',
          status: 'pending_verification'
        };

        // Store triggered rules for reference
        for (const rule of validationResult.triggeredRules) {
          await database.query(
            'INSERT INTO transaction_risk_scores (transaction_id, rule_type, severity, score, details, created_at) VALUES ($1, $2, $3, $4, $5, NOW())',
            [transactionId, rule.rule_type, rule.severity, rule.score, JSON.stringify(rule.details)]
          );
        }

      } else if (validationResult.isLegitimate) {
        // Transaction is legitimate, proceed directly
        const insertTransactionQuery = `
          INSERT INTO transactions (
            user_id, amount, currency, merchant_name, merchant_id, type,
            card_last_four, location, device_info, user_ip, status, risk_score, 
            approved_at, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
          RETURNING id
        `;

        const transactionResult = await database.query(insertTransactionQuery, [
          userId, transactionData.amount, transactionData.currency,
          transactionData.merchantName, transactionData.merchantId, transactionData.type,
          transactionData.cardNumber, JSON.stringify(transactionData.location),
          JSON.stringify(transactionData.deviceInfo), transactionData.userIp,
          'approved', validationResult.riskScore
        ]);

        response.verification.status = 'approved';
        response.verification.transactionId = transactionResult.rows[0].id;
        response.verification.message = 'Transaction approved successfully';

        serviceLogger.info('Transaction approved directly', {
          transactionId: transactionResult.rows[0].id,
          userId,
          riskScore: validationResult.riskScore
        });

      } else {
        // Transaction is flagged as fraudulent, block immediately
        const insertTransactionQuery = `
          INSERT INTO transactions (
            user_id, amount, currency, merchant_name, merchant_id, type,
            card_last_four, location, device_info, user_ip, status, risk_score,
            blocked_at, block_reason, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), $13, NOW())
          RETURNING id
        `;

        const transactionResult = await database.query(insertTransactionQuery, [
          userId, transactionData.amount, transactionData.currency,
          transactionData.merchantName, transactionData.merchantId, transactionData.type,
          transactionData.cardNumber, JSON.stringify(transactionData.location),
          JSON.stringify(transactionData.deviceInfo), transactionData.userIp,
          'blocked', validationResult.riskScore,
          'Automated fraud detection - high risk score'
        ]);

        response.verification.status = 'blocked';
        response.verification.transactionId = transactionResult.rows[0].id;
        response.verification.message = 'Transaction blocked due to security concerns';

        serviceLogger.warn('Transaction blocked automatically', {
          transactionId: transactionResult.rows[0].id,
          userId,
          riskScore: validationResult.riskScore,
          triggeredRules: validationResult.triggeredRules.length
        });
      }

      res.json(response);

    } catch (error) {
      serviceLogger.error('Error validating transaction:', error);
      res.status(500).json({
        success: false,
        message: 'Error processing transaction validation',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get user's transaction history with risk assessment
  static async getTransactionHistory(req, res) {
    try {
      const userId = req.user.id;
      const {
        status,
        dateFrom,
        dateTo,
        limit = 50,
        offset = 0,
        riskLevel
      } = req.query;

      let whereConditions = ['user_id = $1'];
      let queryParams = [userId];
      let paramCounter = 2;

      // Add filters
      if (status) {
        whereConditions.push(`status = $${paramCounter}`);
        queryParams.push(status);
        paramCounter++;
      }

      if (dateFrom) {
        whereConditions.push(`created_at >= $${paramCounter}`);
        queryParams.push(new Date(dateFrom));
        paramCounter++;
      }

      if (dateTo) {
        whereConditions.push(`created_at <= $${paramCounter}`);
        queryParams.push(new Date(dateTo));
        paramCounter++;
      }

      if (riskLevel) {
        const riskRanges = {
          'LOW': [0, 25],
          'MEDIUM': [26, 60],
          'HIGH': [61, 85],
          'CRITICAL': [86, 100]
        };
        
        if (riskRanges[riskLevel]) {
          whereConditions.push(`risk_score >= $${paramCounter} AND risk_score <= $${paramCounter + 1}`);
          queryParams.push(riskRanges[riskLevel][0], riskRanges[riskLevel][1]);
          paramCounter += 2;
        }
      }

      const whereClause = whereConditions.join(' AND ');

      // Get transactions with verification info
      const transactionsQuery = `
        SELECT 
          t.id, t.amount, t.currency, t.merchant_name, t.type, t.status,
          t.risk_score, t.created_at, t.approved_at, t.blocked_at, t.block_reason,
          tv.id as verification_id, tv.status as verification_status,
          tv.verification_reason, tv.verified_at
        FROM transactions t
        LEFT JOIN transaction_verifications tv ON t.id = tv.transaction_id
        WHERE ${whereClause}
        ORDER BY t.created_at DESC
        LIMIT $${paramCounter} OFFSET $${paramCounter + 1}
      `;

      queryParams.push(parseInt(limit), parseInt(offset));

      const result = await database.query(transactionsQuery, queryParams);

      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM transactions t
        WHERE ${whereClause}
      `;

      const countResult = await database.query(countQuery, queryParams.slice(0, -2)); // Remove limit and offset
      const total = parseInt(countResult.rows[0].total);

      const transactions = result.rows.map(row => ({
        id: row.id,
        amount: parseFloat(row.amount),
        currency: row.currency,
        merchantName: row.merchant_name,
        type: row.type,
        status: row.status,
        riskScore: row.risk_score,
        riskLevel: TransactionValidationService.calculateRiskLevel(row.risk_score),
        createdAt: row.created_at,
        approvedAt: row.approved_at,
        blockedAt: row.blocked_at,
        blockReason: row.block_reason,
        verification: row.verification_id ? {
          id: row.verification_id,
          status: row.verification_status,
          reason: row.verification_reason,
          verifiedAt: row.verified_at
        } : null
      }));

      res.json({
        success: true,
        data: {
          transactions,
          pagination: {
            limit: parseInt(limit),
            offset: parseInt(offset),
            total,
            hasNext: (parseInt(offset) + parseInt(limit)) < total
          },
          summary: {
            totalTransactions: total,
            riskDistribution: await EnhancedReconciliationController.getRiskDistribution(userId)
          }
        }
      });

    } catch (error) {
      serviceLogger.error('Error getting transaction history:', error);
      res.status(500).json({
        success: false,
        message: 'Error retrieving transaction history'
      });
    }
  }

  // Get risk distribution summary for user
  static async getRiskDistribution(userId) {
    try {
      const query = `
        SELECT 
          CASE 
            WHEN risk_score <= 25 THEN 'LOW'
            WHEN risk_score <= 60 THEN 'MEDIUM'
            WHEN risk_score <= 85 THEN 'HIGH'
            ELSE 'CRITICAL'
          END as risk_level,
          COUNT(*) as count,
          AVG(amount) as avg_amount
        FROM transactions 
        WHERE user_id = $1 AND created_at >= NOW() - INTERVAL '30 days'
        GROUP BY risk_level
        ORDER BY risk_level
      `;

      const result = await database.query(query, [userId]);
      return result.rows.map(row => ({
        riskLevel: row.risk_level,
        count: parseInt(row.count),
        averageAmount: parseFloat(row.avg_amount) || 0
      }));

    } catch (error) {
      serviceLogger.error('Error getting risk distribution:', error);
      return [];
    }
  }

  // Get fraud detection statistics for admin
  static async getFraudStatistics(req, res) {
    try {
      // Check admin permissions
      if (req.user.role !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          message: 'Admin access required'
        });
      }

      const { period = '30' } = req.query; // days

      // Get overall statistics
      const statsQuery = `
        SELECT 
          COUNT(*) as total_transactions,
          COUNT(CASE WHEN status = 'blocked' THEN 1 END) as blocked_transactions,
          COUNT(CASE WHEN status = 'pending_verification' THEN 1 END) as pending_verifications,
          AVG(risk_score) as avg_risk_score,
          SUM(CASE WHEN status = 'blocked' THEN amount ELSE 0 END) as blocked_amount,
          SUM(amount) as total_amount
        FROM transactions 
        WHERE created_at >= NOW() - INTERVAL '${period} days'
      `;

      const statsResult = await database.query(statsQuery);
      const stats = statsResult.rows[0];

      // Get fraud rules effectiveness
      const rulesQuery = `
        SELECT 
          trs.rule_type,
          COUNT(*) as triggered_count,
          AVG(trs.score) as avg_score,
          COUNT(CASE WHEN t.status = 'blocked' THEN 1 END) as blocked_count
        FROM transaction_risk_scores trs
        JOIN transactions t ON trs.transaction_id = t.id
        WHERE t.created_at >= NOW() - INTERVAL '${period} days'
        GROUP BY trs.rule_type
        ORDER BY triggered_count DESC
      `;

      const rulesResult = await database.query(rulesQuery);

      // Get daily fraud trend
      const trendQuery = `
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as total_transactions,
          COUNT(CASE WHEN status = 'blocked' THEN 1 END) as blocked_transactions,
          AVG(risk_score) as avg_risk_score
        FROM transactions 
        WHERE created_at >= NOW() - INTERVAL '${period} days'
        GROUP BY DATE(created_at)
        ORDER BY date DESC
        LIMIT 30
      `;

      const trendResult = await database.query(trendQuery);

      res.json({
        success: true,
        data: {
          overview: {
            totalTransactions: parseInt(stats.total_transactions),
            blockedTransactions: parseInt(stats.blocked_transactions),
            pendingVerifications: parseInt(stats.pending_verifications),
            blockRate: (parseInt(stats.blocked_transactions) / parseInt(stats.total_transactions) * 100).toFixed(2),
            averageRiskScore: parseFloat(stats.avg_risk_score).toFixed(2),
            blockedAmount: parseFloat(stats.blocked_amount),
            totalAmount: parseFloat(stats.total_amount),
            savedAmount: parseFloat(stats.blocked_amount)
          },
          ruleEffectiveness: rulesResult.rows.map(row => ({
            ruleType: row.rule_type,
            triggeredCount: parseInt(row.triggered_count),
            averageScore: parseFloat(row.avg_score).toFixed(2),
            blockedCount: parseInt(row.blocked_count),
            effectivenessRate: (parseInt(row.blocked_count) / parseInt(row.triggered_count) * 100).toFixed(2)
          })),
          dailyTrend: trendResult.rows.map(row => ({
            date: row.date,
            totalTransactions: parseInt(row.total_transactions),
            blockedTransactions: parseInt(row.blocked_transactions),
            blockRate: (parseInt(row.blocked_transactions) / parseInt(row.total_transactions) * 100).toFixed(2),
            averageRiskScore: parseFloat(row.avg_risk_score).toFixed(2)
          }))
        }
      });

    } catch (error) {
      serviceLogger.error('Error getting fraud statistics:', error);
      res.status(500).json({
        success: false,
        message: 'Error retrieving fraud statistics'
      });
    }
  }

  // Update fraud detection rules (admin only)
  static async updateFraudRules(req, res) {
    try {
      if (req.user.role !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          message: 'Admin access required'
        });
      }

      const { ruleType, isActive, threshold, severity, description } = req.body;

      const updateQuery = `
        UPDATE fraud_detection_rules 
        SET is_active = $1, threshold_value = $2, severity = $3, description = $4, updated_at = NOW()
        WHERE rule_type = $5
        RETURNING *
      `;

      const result = await database.query(updateQuery, [
        isActive, threshold, severity, description, ruleType
      ]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Fraud rule not found'
        });
      }

      serviceLogger.info('Fraud rule updated', {
        ruleType,
        updatedBy: req.user.id,
        isActive,
        threshold
      });

      res.json({
        success: true,
        message: 'Fraud rule updated successfully',
        rule: result.rows[0]
      });

    } catch (error) {
      serviceLogger.error('Error updating fraud rule:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating fraud rule'
      });
    }
  }

}

module.exports = EnhancedReconciliationController;