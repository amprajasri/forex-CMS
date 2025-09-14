const cron = require('node-cron');
const nodemailer = require('nodemailer');
const moment = require('moment');
const ReportModel = require('../models/ReportModel');
const ReportService = require('./ReportService');
const { createLogger } = require('../../shared/logger');

const logger = createLogger('email-scheduler');

class EmailSchedulerService {
  constructor() {
    this.transporter = null;
    this.scheduledJobs = new Map();
    this.initializeTransporter();
    this.setupDefaultSchedules();
  }

  initializeTransporter() {
    try {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });

      logger.info('Email transporter initialized');
    } catch (error) {
      logger.error('Failed to initialize email transporter:', error);
    }
  }

  setupDefaultSchedules() {
    // Weekly reports - Every Monday at 9:00 AM
    this.scheduleWeeklyReports();
    
    // Monthly reports - 1st of every month at 9:00 AM
    this.scheduleMonthlyReports();
    
    // Cleanup old reports - Every day at 2:00 AM
    this.scheduleCleanup();

    logger.info('Default email schedules set up');
  }

  scheduleWeeklyReports() {
    const job = cron.schedule('0 9 * * 1', async () => {
      logger.info('Starting weekly report generation');
      await this.sendWeeklyReports();
    }, {
      scheduled: false,
      timezone: 'UTC'
    });

    this.scheduledJobs.set('weekly-reports', job);
    job.start();
  }

  scheduleMonthlyReports() {
    const job = cron.schedule('0 9 1 * *', async () => {
      logger.info('Starting monthly report generation');
      await this.sendMonthlyReports();
    }, {
      scheduled: false,
      timezone: 'UTC'
    });

    this.scheduledJobs.set('monthly-reports', job);
    job.start();
  }

  scheduleCleanup() {
    const job = cron.schedule('0 2 * * *', async () => {
      logger.info('Starting report cleanup');
      await ReportService.cleanupOldReports(7);
    }, {
      scheduled: false,
      timezone: 'UTC'
    });

    this.scheduledJobs.set('cleanup', job);
    job.start();
  }

  async sendWeeklyReports() {
    try {
      // Get all active users who want weekly reports
      const users = await this.getUsersForWeeklyReports();
      
      const weekStart = moment().subtract(1, 'week').startOf('week');
      
      for (const user of users) {
        try {
          await this.generateAndSendWeeklyReport(user, weekStart.toDate());
          logger.info(`Weekly report sent to user ${user.id}`);
        } catch (error) {
          logger.error(`Failed to send weekly report to user ${user.id}:`, error);
        }
      }
      
      logger.info(`Weekly reports sent to ${users.length} users`);
    } catch (error) {
      logger.error('Error in weekly report batch:', error);
    }
  }

  async sendMonthlyReports() {
    try {
      // Get all active users who want monthly reports
      const users = await this.getUsersForMonthlyReports();
      
      const monthStart = moment().subtract(1, 'month').startOf('month');
      
      for (const user of users) {
        try {
          await this.generateAndSendMonthlyReport(user, monthStart.toDate());
          logger.info(`Monthly report sent to user ${user.id}`);
        } catch (error) {
          logger.error(`Failed to send monthly report to user ${user.id}:`, error);
        }
      }
      
      logger.info(`Monthly reports sent to ${users.length} users`);
    } catch (error) {
      logger.error('Error in monthly report batch:', error);
    }
  }

  async getUsersForWeeklyReports() {
    // For now, get all active users. Later we can add user preferences
    const query = `
      SELECT u.id, u.email, u.first_name, u.last_name
      FROM users u
      WHERE u.is_active = true 
        AND u.email_verified = true
      ORDER BY u.created_at DESC
    `;
    
    const { database } = require('../../shared');
    const result = await database.query(query);
    return result.rows;
  }

  async getUsersForMonthlyReports() {
    // For now, get all active users. Later we can add user preferences
    const query = `
      SELECT u.id, u.email, u.first_name, u.last_name
      FROM users u
      WHERE u.is_active = true 
        AND u.email_verified = true
      ORDER BY u.created_at DESC
    `;
    
    const { database } = require('../../shared');
    const result = await database.query(query);
    return result.rows;
  }

  async generateAndSendWeeklyReport(user, weekStart) {
    try {
      // Generate report data
      const reportData = await ReportModel.getWeeklyReport(user.id, weekStart);
      
      // Generate PDF
      const { fileName, filePath } = await ReportService.generatePDFReport(
        user.id, 
        'weekly', 
        reportData,
        { 
          startDate: weekStart, 
          endDate: moment(weekStart).add(1, 'week').toDate() 
        }
      );

      // Send email with PDF attachment
      await this.sendEmailWithAttachment({
        to: user.email,
        subject: `Weekly Forex Report - ${moment(weekStart).format('MMM DD, YYYY')}`,
        template: 'weekly-report',
        data: {
          userName: user.first_name,
          weekStart: moment(weekStart).format('MMMM DD, YYYY'),
          weekEnd: moment(weekStart).add(6, 'days').format('MMMM DD, YYYY'),
          reportData: reportData.data
        },
        attachment: {
          filename: fileName,
          path: filePath
        }
      });

      return { success: true, fileName };
    } catch (error) {
      logger.error(`Error generating weekly report for user ${user.id}:`, error);
      throw error;
    }
  }

  async generateAndSendMonthlyReport(user, monthStart) {
    try {
      // Generate report data
      const reportData = await ReportModel.getMonthlyReport(user.id, monthStart);
      
      // Generate PDF
      const { fileName, filePath } = await ReportService.generatePDFReport(
        user.id, 
        'monthly', 
        reportData,
        { 
          startDate: monthStart, 
          endDate: moment(monthStart).add(1, 'month').toDate() 
        }
      );

      // Send email with PDF attachment
      await this.sendEmailWithAttachment({
        to: user.email,
        subject: `Monthly Forex Report - ${moment(monthStart).format('MMMM YYYY')}`,
        template: 'monthly-report',
        data: {
          userName: user.first_name,
          monthName: moment(monthStart).format('MMMM YYYY'),
          reportData: reportData.data
        },
        attachment: {
          filename: fileName,
          path: filePath
        }
      });

      return { success: true, fileName };
    } catch (error) {
      logger.error(`Error generating monthly report for user ${user.id}:`, error);
      throw error;
    }
  }

  async sendEmailWithAttachment({ to, subject, template, data, attachment }) {
    try {
      const htmlContent = this.generateEmailTemplate(template, data);
      
      const mailOptions = {
        from: `"Forex CMS Reports" <${process.env.SMTP_USER}>`,
        to: to,
        subject: subject,
        html: htmlContent,
        attachments: attachment ? [attachment] : []
      };

      const info = await this.transporter.sendMail(mailOptions);
      logger.info(`Email sent to ${to}: ${info.messageId}`);
      
      return { success: true, messageId: info.messageId };
    } catch (error) {
      logger.error(`Failed to send email to ${to}:`, error);
      throw error;
    }
  }

  generateEmailTemplate(template, data) {
    switch (template) {
      case 'weekly-report':
        return this.getWeeklyReportEmailTemplate(data);
      case 'monthly-report':
        return this.getMonthlyReportEmailTemplate(data);
      default:
        return this.getGenericEmailTemplate(data);
    }
  }

  getWeeklyReportEmailTemplate(data) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Weekly Forex Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f4f4f4; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 10px; padding: 30px; }
          .header { text-align: center; margin-bottom: 30px; }
          .logo { font-size: 24px; font-weight: bold; color: #2C3E50; margin-bottom: 10px; }
          .subtitle { color: #7F8C8D; font-size: 16px; }
          .greeting { margin-bottom: 20px; font-size: 16px; }
          .summary { background: #ECF0F1; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .summary-item { display: flex; justify-content: space-between; margin-bottom: 10px; }
          .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #ECF0F1; text-align: center; color: #7F8C8D; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">Forex CMS</div>
            <div class="subtitle">Weekly Transaction Report</div>
          </div>
          
          <div class="greeting">
            Hello ${data.userName},
          </div>
          
          <p>Your weekly forex transaction report for ${data.weekStart} - ${data.weekEnd} is ready.</p>
          
          <div class="summary">
            <h3>Weekly Summary</h3>
            <div class="summary-item">
              <span>Total Transactions:</span>
              <strong>${data.reportData.total_transactions}</strong>
            </div>
            <div class="summary-item">
              <span>Total Deposits:</span>
              <strong>$${parseFloat(data.reportData.total_deposits || 0).toFixed(2)}</strong>
            </div>
            <div class="summary-item">
              <span>Total Withdrawals:</span>
              <strong>$${parseFloat(data.reportData.total_withdrawals || 0).toFixed(2)}</strong>
            </div>
            <div class="summary-item">
              <span>Total Exchanges:</span>
              <strong>$${parseFloat(data.reportData.total_exchanges || 0).toFixed(2)}</strong>
            </div>
          </div>
          
          <p>Please find the detailed PDF report attached to this email.</p>
          
          <div class="footer">
            <p>This is an automated report from Forex CMS</p>
            <p>If you no longer wish to receive these reports, please contact support.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  getMonthlyReportEmailTemplate(data) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Monthly Forex Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f4f4f4; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 10px; padding: 30px; }
          .header { text-align: center; margin-bottom: 30px; }
          .logo { font-size: 24px; font-weight: bold; color: #2C3E50; margin-bottom: 10px; }
          .subtitle { color: #7F8C8D; font-size: 16px; }
          .greeting { margin-bottom: 20px; font-size: 16px; }
          .summary { background: #ECF0F1; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .summary-item { display: flex; justify-content: space-between; margin-bottom: 10px; }
          .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #ECF0F1; text-align: center; color: #7F8C8D; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">Forex CMS</div>
            <div class="subtitle">Monthly Transaction Report</div>
          </div>
          
          <div class="greeting">
            Hello ${data.userName},
          </div>
          
          <p>Your monthly forex transaction report for ${data.monthName} is ready.</p>
          
          <div class="summary">
            <h3>Monthly Summary</h3>
            <div class="summary-item">
              <span>Total Transactions:</span>
              <strong>${data.reportData.total_transactions}</strong>
            </div>
            <div class="summary-item">
              <span>Total Deposits:</span>
              <strong>$${parseFloat(data.reportData.total_deposits || 0).toFixed(2)}</strong>
            </div>
            <div class="summary-item">
              <span>Total Withdrawals:</span>
              <strong>$${parseFloat(data.reportData.total_withdrawals || 0).toFixed(2)}</strong>
            </div>
            <div class="summary-item">
              <span>Total Exchanges:</span>
              <strong>$${parseFloat(data.reportData.total_exchanges || 0).toFixed(2)}</strong>
            </div>
          </div>
          
          <p>Please find the detailed PDF report attached to this email with currency breakdown and analytics.</p>
          
          <div class="footer">
            <p>This is an automated report from Forex CMS</p>
            <p>If you no longer wish to receive these reports, please contact support.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  getGenericEmailTemplate(data) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Forex CMS Report</title>
      </head>
      <body>
        <h1>Forex CMS Report</h1>
        <p>Hello ${data.userName},</p>
        <p>Your requested report is attached to this email.</p>
        <p>Thank you for using Forex CMS.</p>
      </body>
      </html>
    `;
  }

  // Manual report sending
  async sendCustomReport(userId, email, reportType, period) {
    try {
      let reportData;
      let pdfOptions;

      switch (reportType) {
        case 'weekly':
          const weekStart = moment().subtract(1, 'week').startOf('week').toDate();
          reportData = await ReportModel.getWeeklyReport(userId, weekStart);
          pdfOptions = { 
            startDate: weekStart, 
            endDate: moment(weekStart).add(1, 'week').toDate() 
          };
          break;
        
        case 'monthly':
          const monthStart = moment().subtract(1, 'month').startOf('month').toDate();
          reportData = await ReportModel.getMonthlyReport(userId, monthStart);
          pdfOptions = { 
            startDate: monthStart, 
            endDate: moment(monthStart).add(1, 'month').toDate() 
          };
          break;
        
        default:
          throw new Error('Invalid report type');
      }

      // Generate PDF
      const { fileName, filePath } = await ReportService.generatePDFReport(
        userId, 
        reportType, 
        reportData,
        pdfOptions
      );

      // Send email
      await this.sendEmailWithAttachment({
        to: email,
        subject: `Custom ${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report`,
        template: `${reportType}-report`,
        data: {
          userName: 'User',
          reportData: reportData.data
        },
        attachment: {
          filename: fileName,
          path: filePath
        }
      });

      return { success: true, fileName };
    } catch (error) {
      logger.error('Error sending custom report:', error);
      throw error;
    }
  }

  // Stop all scheduled jobs
  stopAllJobs() {
    this.scheduledJobs.forEach((job, name) => {
      job.stop();
      logger.info(`Stopped scheduled job: ${name}`);
    });
    this.scheduledJobs.clear();
  }
}

module.exports = new EmailSchedulerService();