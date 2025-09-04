require('dotenv').config({ path: '../.env' });
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

async function executeSchema() {
  // Use the working database URL from auth service
  const client = new Client({
    connectionString: 'postgresql://neondb_owner:npg_pIX5nUyB8OFZ@ep-solitary-cell-a1ayd4m8-pooler.ap-southeast-1.aws.neon.tech/ForexCard?sslmode=require&channel_binding=require',
    ssl: {
      rejectUnauthorized: false
    }
  });

  try {
    await client.connect();
    console.log('Connected to Neon PostgreSQL');

    // Read schema file
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    // Execute schema
    console.log('Executing schema...');
    
    try {
      await client.query(schema);
      console.log('Schema executed successfully!');
    } catch (error) {
      if (error.message.includes('already exists')) {
        console.log('Some objects already exist - this is normal');
      } else {
        throw error;
      }
    }

    // Verify tables created
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);
    
    console.log('Tables created:');
    result.rows.forEach(row => console.log(`- ${row.table_name}`));

    // Verify admin user
    const userResult = await client.query('SELECT email, role FROM users WHERE role = $1', ['ADMIN']);
    console.log('Admin users:', userResult.rows);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await client.end();
  }
}

executeSchema();
