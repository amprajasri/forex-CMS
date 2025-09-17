const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

// Database configuration (using same config as other services)
const pool = new Pool({
  user: process.env.DB_USER || 'forexcms_user',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'forexcms_db',
  password: process.env.DB_PASSWORD || 'forexcms_pass',
  port: process.env.DB_PORT || 5432,
});

async function importKnowledge() {
  try {
        // Read the SQL file
    const sqlContent = fs.readFileSync(path.join(__dirname, 'enhanced_knowledge.sql'), 'utf8');
    
    // Execute the SQL
    const client = await pool.connect();
        await client.query(sqlContent);
        // Check the count of knowledge base entries
    const result = await client.query('SELECT COUNT(*) FROM knowledge_base');
        client.release();
      } catch (error) {
    console.error('❌ Error importing knowledge:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run the import
importKnowledge();