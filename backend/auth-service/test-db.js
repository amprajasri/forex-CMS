require('dotenv').config();
const { Pool } = require('pg');

console.log('Testing database connection...');
console.log('DATABASE_URL:', process.env.DATABASE_URL);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.log('ERROR:', err.message);
  } else {
    console.log('SUCCESS: Connected to database');
    console.log('Current time:', res.rows[0]);
  }
  pool.end();
});
