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
    console.log('Setting up chatbot database schema...');
    
    // Read and execute schema
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    await pool.query(schema);
    
    console.log('✅ Chatbot database schema setup completed successfully!');
    console.log('📊 Created tables:');
    console.log('   - knowledge_base');
    console.log('   - chat_sessions');
    console.log('   - chat_messages');
    console.log('   - chat_analytics');
    console.log('   - quick_replies');
    console.log('💾 Sample data inserted into knowledge_base and quick_replies');
    
  } catch (error) {
    console.error('❌ Error setting up chatbot schema:', error.message);
    if (error.message.includes('already exists')) {
      console.log('ℹ️  Tables already exist - schema setup skipped');
    }
  } finally {
    await pool.end();
  }
}

setupChatbotSchema();