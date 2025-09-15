const { Pool } = require('pg');

const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_pQuJvk3jUl1q@ep-proud-rice-adakm7aa-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require'
});

async function showUserIds() {
  try {
    const result = await pool.query('SELECT id, email FROM users ORDER BY id');
    console.log('User IDs in new database:');
    result.rows.forEach(user => {
      console.log(`ID: ${user.id}, Email: ${user.email}`);
    });
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

showUserIds();