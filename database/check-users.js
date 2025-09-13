const { Pool } = require('pg');

const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_pQuJvk3jUl1q@ep-proud-rice-adakm7aa-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require'
});

async function checkUsers() {
  try {
    console.log('Connecting to database...');
    
    // Check all users
    const result = await pool.query('SELECT id, email, first_name, last_name, role, is_active, created_at FROM users ORDER BY created_at');
    console.log('\nAll users in database:');
    result.rows.forEach((user, index) => {
      console.log(`${index + 1}. Email: ${user.email}`);
      console.log(`   Name: ${user.first_name} ${user.last_name}`);
      console.log(`   Role: ${user.role}`);
      console.log(`   Active: ${user.is_active}`);
      console.log(`   Created: ${user.created_at}`);
      console.log('');
    });
    
    console.log(`Total users: ${result.rows.length}`);
    
    await pool.end();
  } catch (error) {
    console.error('Error:', error.message);
  }
}

checkUsers();
