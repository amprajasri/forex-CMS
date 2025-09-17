const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const setupChatbotSchema = async () => {
  let pool;
  
  try {
    // Initialize database connection
    if (process.env.DATABASE_URL) {
      pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: {
          rejectUnauthorized: false
        }
      });
    } else {
      pool = new Pool({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        database: process.env.DB_NAME || 'forex_cms',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '',
      });
    }

        // Test connection
    await pool.query('SELECT NOW()');
        // Read and execute schema
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
        await pool.query(schema);
    
          } catch (error) {
    console.error('❌ Error setting up chatbot schema:', error.message);
    
    if (error.message.includes('already exists')) {
          }
    
    process.exit(1);
  } finally {
    if (pool) {
      await pool.end();
    }
  }
};

setupChatbotSchema();