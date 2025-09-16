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

    console.log('Connecting to database...');
    
    // Test connection
    await pool.query('SELECT NOW()');
    console.log('Database connected successfully!');

    // Read and execute schema
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('Executing chatbot schema...');
    await pool.query(schema);
    
    console.log('✅ Chatbot database schema created successfully!');
    console.log('🤖 Knowledge base populated with sample data');
    
  } catch (error) {
    console.error('❌ Error setting up chatbot schema:', error.message);
    
    if (error.message.includes('already exists')) {
      console.log('ℹ️  Chatbot tables already exist. This is normal if you\'ve run this before.');
    }
    
    process.exit(1);
  } finally {
    if (pool) {
      await pool.end();
    }
  }
};

setupChatbotSchema();