const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function setupChatbotSchema() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false
    }
  });

  try {
        // Read and execute schema
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    await pool.query(schema);
    
                                  } catch (error) {
    console.error('❌ Error setting up chatbot schema:', error.message);
    if (error.message.includes('already exists')) {
          }
  } finally {
    await pool.end();
  }
}

setupChatbotSchema();