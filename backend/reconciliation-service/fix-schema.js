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
    console.log('Connected to database');

    // Add missing attempts column
    await client.query(`
      ALTER TABLE transaction_verifications 
      ADD COLUMN IF NOT EXISTS attempts INTEGER DEFAULT 0;
    `);
    console.log('Added attempts column');

    // Add missing max_attempts column
    await client.query(`
      ALTER TABLE transaction_verifications 
      ADD COLUMN IF NOT EXISTS max_attempts INTEGER DEFAULT 3;
    `);
    console.log('Added max_attempts column');

    console.log('Schema updated successfully');
  } catch (error) {
    console.error('Error updating schema:', error.message);
  } finally {
    await client.end();
    process.exit(0);
  }
}

fixSchema();