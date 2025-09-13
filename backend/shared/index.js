// Shared utilities index
const database = require('./database');
const auth = require('./auth');
const validation = require('./validation');
const logger = require('./logger');
const middleware = require('./middleware');
const email = require('./email');

module.exports = {
  database,
  auth,
  validation,
  logger,
  middleware,
  email
};
