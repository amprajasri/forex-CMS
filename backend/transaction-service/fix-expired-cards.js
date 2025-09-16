#!/usr/bin/env node

require('dotenv').config();
const { Pool } = require('pg');

async function fixExpiredCardsAndConstraint() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL
  });

  try {
    console.log('🔧 Fixing expired cards and updating constraint...');
    
    // First, find expired cards
    const expiredCards = await pool.query(`
      SELECT id, card_number, expiry_date 
      FROM cards 
      WHERE expiry_date < CURRENT_DATE
    `);
    
    console.log(`Found ${expiredCards.rows.length} expired cards to fix:`);
    
    // Update expired cards to have expiry dates 2 years from now
    for (const card of expiredCards.rows) {
      const newExpiryDate = new Date();
      newExpiryDate.setFullYear(newExpiryDate.getFullYear() + 2);
      
      await pool.query(
        'UPDATE cards SET expiry_date = $1 WHERE id = $2',
        [newExpiryDate.toISOString().split('T')[0], card.id]
      );
      
      console.log(`✅ Updated card ****${card.card_number.slice(-4)} from ${card.expiry_date.toDateString()} to ${newExpiryDate.toDateString()}`);
    }
    
    // Now drop the old constraint
    await pool.query('ALTER TABLE cards DROP CONSTRAINT IF EXISTS chk_expiry_future');
    console.log('✅ Dropped old constraint');
    
    // Add the updated constraint (allow current date or future dates)
    await pool.query('ALTER TABLE cards ADD CONSTRAINT chk_expiry_future CHECK (expiry_date >= CURRENT_DATE)');
    console.log('✅ Added new constraint (allows current date or future)');
    
    // Verify the constraint
    const result = await pool.query(`
      SELECT 
        tc.constraint_name,
        cc.check_clause
      FROM information_schema.table_constraints tc
      JOIN information_schema.check_constraints cc ON tc.constraint_name = cc.constraint_name
      WHERE tc.table_name = 'cards' AND tc.constraint_name = 'chk_expiry_future'
    `);
    
    if (result.rows.length > 0) {
      console.log('✅ Constraint updated successfully:');
      console.log(`   Rule: ${result.rows[0].check_clause}`);
    }
    
    console.log('\n🎉 Database fixed!');
    console.log('📅 Cards can now have expiry dates on today or future dates.');
    console.log('💳 All expired cards have been updated with future expiry dates.');
    
    // Test the new constraint by checking all cards again
    const allCards = await pool.query(`
      SELECT card_number, expiry_date, (expiry_date >= CURRENT_DATE) as is_valid 
      FROM cards 
      ORDER BY expiry_date
    `);
    
    console.log('\n📊 Final card status:');
    allCards.rows.forEach((card, index) => {
      const status = card.is_valid ? '✅' : '❌';
      console.log(`${index + 1}. Card ****${card.card_number.slice(-4)}: ${card.expiry_date.toDateString()} ${status}`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

fixExpiredCardsAndConstraint();