const Joi = require('joi');

// User validation schemas
const userRegistrationSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required'
  }),
  password: Joi.string().min(8).pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\$%\^&\*])'))
    .required().messages({
      'string.min': 'Password must be at least 8 characters long',
      'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number and one special character',
      'any.required': 'Password is required'
    }),
  firstName: Joi.string().min(2).max(50).required().messages({
    'string.min': 'First name must be at least 2 characters long',
    'string.max': 'First name must not exceed 50 characters',
    'any.required': 'First name is required'
  }),
  lastName: Joi.string().min(2).max(50).required().messages({
    'string.min': 'Last name must be at least 2 characters long',
    'string.max': 'Last name must not exceed 50 characters',
    'any.required': 'Last name is required'
  }),
  phone: Joi.string().pattern(/^[2-9]\d{9}$/).optional().messages({
    'string.pattern.base': 'Mobile number must be exactly 10 digits and cannot start with 0 or 1'
  })
});

const userLoginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({
    'any.required': 'Current password is required'
  }),
  newPassword: Joi.string().min(6).required().messages({
    'string.min': 'New password must be at least 6 characters long',
    'any.required': 'New password is required'
  })
});

const userProfileUpdateSchema = Joi.object({
  firstName: Joi.string().min(2).max(50).required().messages({
    'string.min': 'First name must be at least 2 characters long',
    'string.max': 'First name must not exceed 50 characters',
    'any.required': 'First name is required'
  }),
  lastName: Joi.string().min(2).max(50).required().messages({
    'string.min': 'Last name must be at least 2 characters long',
    'string.max': 'Last name must not exceed 50 characters',
    'any.required': 'Last name is required'
  }),
  phone: Joi.string().pattern(/^[2-9]\d{9}$/).optional().allow('').messages({
    'string.pattern.base': 'Mobile number must be exactly 10 digits and cannot start with 0 or 1'
  })
});

// Transaction validation schemas
const transactionSchema = Joi.object({
  cardId: Joi.string().uuid().required(),
  transactionType: Joi.string().valid('DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'EXCHANGE', 'FEE').required(),
  amount: Joi.number().positive().precision(2).required(),
  currencyId: Joi.string().uuid().required(),
  exchangeRate: Joi.number().positive().precision(6).optional(),
  convertedAmount: Joi.number().positive().precision(2).optional(),
  convertedCurrencyId: Joi.string().uuid().optional(),
  merchantName: Joi.string().max(255).optional(),
  merchantCategory: Joi.string().max(100).optional(),
  transactionDate: Joi.date().iso().required(),
  settlementDate: Joi.date().iso().optional(),
  referenceNumber: Joi.string().max(100).optional(),
  bankReference: Joi.string().max(100).optional(),
  description: Joi.string().max(1000).optional(),
  location: Joi.string().max(255).optional()
});

// Forex card validation schema
const forexCardSchema = Joi.object({
  cardNumber: Joi.string().pattern(/^[0-9\s]{16,25}$/).required().messages({
    'string.pattern.base': 'Card number must be 16-20 digits (spaces allowed)'
  }),
  cardType: Joi.string().max(50).required(),
  bankName: Joi.string().max(100).required(),
  expiryDate: Joi.date().iso().required(),
  currency: Joi.string().length(3).optional(), // Optional default currency
  dailyLimit: Joi.number().positive().optional(),
  monthlyLimit: Joi.number().positive().optional()
});

// Exchange rate validation schema
const exchangeRateSchema = Joi.object({
  fromCurrencyId: Joi.string().uuid().required(),
  toCurrencyId: Joi.string().uuid().required(),
  rate: Joi.number().positive().precision(6).required(),
  rateDate: Joi.date().iso().required(),
  source: Joi.string().max(50).required()
});

// Report generation schema
const reportSchema = Joi.object({
  reportType: Joi.string().valid('TRANSACTION_SUMMARY', 'MONTHLY_STATEMENT', 'YEARLY_SUMMARY', 'RECONCILIATION_REPORT').required(),
  reportName: Joi.string().max(255).required(),
  fileType: Joi.string().valid('PDF', 'CSV', 'XLSX').required(),
  parameters: Joi.object({
    startDate: Joi.date().iso().optional(),
    endDate: Joi.date().iso().min(Joi.ref('startDate')).optional(),
    cardId: Joi.string().uuid().optional(),
    currencyId: Joi.string().uuid().optional()
  }).optional()
});

// Generic validation middleware
const validateRequest = (schema, property = 'body') => {
  return (req, res, next) => {
    console.log('Validating request data:', req[property]);
    
    const { error, value } = schema.validate(req[property], { 
      abortEarly: false,
      stripUnknown: true 
    });

    if (error) {
      console.log('Validation failed:', error.details);
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      console.log('Formatted validation errors:', errors);

      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors
      });
    }

    req[property] = value;
    next();
  };
};

module.exports = {
  userRegistrationSchema,
  userLoginSchema,
  changePasswordSchema,
  userProfileUpdateSchema,
  transactionSchema,
  forexCardSchema,
  exchangeRateSchema,
  reportSchema,
  validateRequest
};
