const { Pool } = require('pg');
const winston = require('winston');

// Database connection pool
let pool = null;

const initializeDatabase = () => {
  if (!pool) {
    // Check if DATABASE_URL is provided (for cloud databases like Neon)
    if (process.env.DATABASE_URL) {
      pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: {
          rejectUnauthorized: false // For cloud databases
        },
        max: 20,
        idleTimeoutMillis: 60000, // Increased to 60 seconds
        connectionTimeoutMillis: 10000, // Increased to 10 seconds
        acquireTimeoutMillis: 60000, // Added acquire timeout
        createTimeoutMillis: 30000, // Added create timeout
      });
    } else {
      // Fallback to individual environment variables
      pool = new Pool({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        database: process.env.DB_NAME || 'forex_cms',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '',
        max: 20,
        idleTimeoutMillis: 60000, // Increased to 60 seconds
        connectionTimeoutMillis: 10000, // Increased to 10 seconds
        acquireTimeoutMillis: 60000, // Added acquire timeout
        createTimeoutMillis: 30000, // Added create timeout
      });
    }

    pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
      process.exit(-1);
    });
  }
  return pool;
};

const getDatabase = () => {
  if (!pool) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return pool;
};

const closeDatabase = async () => {
  if (pool) {
    await pool.end();
    pool = null;
  }
};

// Database helper functions
const query = async (text, params = []) => {
  const client = await pool.connect();
  try {
    const start = Date.now();
    const res = await client.query(text, params);
    const duration = Date.now() - start;
    
    winston.info('Database query executed', {
      query: text,
      duration: `${duration}ms`,
      rows: res.rowCount
    });
    
    return res;
  } catch (error) {
    winston.error('Database query error', {
      query: text,
      error: error.message,
      stack: error.stack
    });
    throw error;
  } finally {
    client.release();
  }
};

const transaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  initializeDatabase,
  getDatabase,
  closeDatabase,
  query,
  transaction,
  get pool() {
    return getDatabase();
  }
};
