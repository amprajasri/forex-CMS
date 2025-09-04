const { Pool } = require('pg');

const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_pIX5nUyB8OFZ@ep-solitary-cell-a1ayd4m8-pooler.ap-southeast-1.aws.neon.tech/ForexCard?sslmode=require&channel_binding=require'
});

async function checkExchangeRatesTable() {
  try {
    console.log('Checking exchange_rates table structure...');
    
    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns 
      WHERE table_name = 'exchange_rates' 
      ORDER BY ordinal_position
    `);
    
    console.log('\nexchange_rates table columns:');
    result.rows.forEach(col => {
      console.log(`- ${col.column_name} (${col.data_type}) ${col.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'} ${col.column_default ? 'DEFAULT ' + col.column_default : ''}`);
    });
    
    await pool.end();
  } catch (error) {
    console.error('Error:', error.message);
  }
}

checkExchangeRatesTable();
