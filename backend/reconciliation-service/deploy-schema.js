const { database } = require('../shared');
const fs = require('fs');
const path = require('path');

async function deploySchema() {
  try {
    database.initializeDatabase();
        const schemaPath = path.join(__dirname, 'schema', 'transaction-verification.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    // Split by semicolon and execute each statement
    const statements = schema.split(';').filter(stmt => stmt.trim().length > 0);
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i].trim();
      if (statement) {
                await database.query(statement);
      }
    }
    
        // Verify tables were created
        const tables = await database.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('transaction_verifications', 'verification_attempts')
      ORDER BY table_name
    `);
    
    console.log('Tables created:', tables.rows.map(r => r.table_name));
    
    process.exit(0);
  } catch (error) {
    console.error('Error deploying schema:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

deploySchema();