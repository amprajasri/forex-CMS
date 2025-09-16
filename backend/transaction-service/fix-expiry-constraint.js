#!/usr/bin/env node

require('dotenv').config();
const { Pool } = require('pg');

async function fixCardExpiryConstraint() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL
  });

  try {
    console.log('🔧 Fixing card expiry date constraint...');
    
    // Drop the existing constraint
    await pool.query('ALTER TABLE cards DROP CONSTRAINT IF EXISTS chk_expiry_future');
    console.log('✅ Dropped old constraint');
    
    // Add the updated constraint (allow current date or future dates)
    await pool.query('ALTER TABLE cards ADD CONSTRAINT chk_expiry_future CHECK (expiry_date >= CURRENT_DATE)');
    console.log('✅ Added new constraint (allows current date or future)');
    
    // Verify the constraint
    const result = await pool.query(`
      SELECT 
        tc.constraint_name,
        tc.constraint_type,
        cc.check_clause
      FROM information_schema.table_constraints tc
      JOIN information_schema.check_constraints cc ON tc.constraint_name = cc.constraint_name
      WHERE tc.table_name = 'cards' AND tc.constraint_name = 'chk_expiry_future'
    `);
    
    if (result.rows.length > 0) {
      console.log('✅ Constraint updated successfully:');
      console.log(`   Name: ${result.rows[0].constraint_name}`);
      console.log(`   Type: ${result.rows[0].constraint_type}`);
      console.log(`   Rule: ${result.rows[0].check_clause}`);
    }
    
    console.log('\n🎉 Database constraint fixed!');
    console.log('📅 Cards can now have expiry dates on today or future dates.');
    
  } catch (error) {
    console.error('❌ Error fixing constraint:', error.message);
  } finally {
    await pool.end();
  }
}

fixCardExpiryConstraint();