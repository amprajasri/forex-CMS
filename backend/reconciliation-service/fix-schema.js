const { Client } = require('pg');

async function fixSchema() {
  const client = new Client({
    user: 'postgres',
    host: 'localhost',
    database: 'forex_cms',
    password: 'postgres',
    port: 5432,
  });

  try {
    await client.connect();
        // Add missing attempts column
    await client.query(`
      ALTER TABLE transaction_verifications 
      ADD COLUMN IF NOT EXISTS attempts INTEGER DEFAULT 0;
    `);
        // Add missing max_attempts column
    await client.query(`
      ALTER TABLE transaction_verifications 
      ADD COLUMN IF NOT EXISTS max_attempts INTEGER DEFAULT 3;
    `);
          } catch (error) {
    console.error('Error updating schema:', error.message);
  } finally {
    await client.end();
    process.exit(0);
  }
}

fixSchema();