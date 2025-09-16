#!/usr/bin/env node

require('dotenv').config();
const { Pool } = require('pg');

async function checkCards() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL
  });

  try {
    console.log('🔍 Checking existing cards and their expiry dates...');
    
    const result = await pool.query(`
      SELECT 
        id, 
        card_number, 
        expiry_date, 
        CURRENT_DATE as today,
        (expiry_date < CURRENT_DATE) as is_expired 
      FROM cards 
      ORDER BY expiry_date
    `);
    
    console.log(`Found ${result.rows.length} cards:`);
    
    result.rows.forEach((card, index) => {
      const cardNum = `****${card.card_number.slice(-4)}`;
      const status = card.is_expired ? 'EXPIRED ❌' : 'VALID ✅';
      console.log(`${index + 1}. Card ${cardNum}: ${card.expiry_date.toDateString()} (${status})`);
    });
    
    const expiredCards = result.rows.filter(card => card.is_expired);
    
    if (expiredCards.length > 0) {
      console.log(`\n⚠️  Found ${expiredCards.length} expired cards that need to be fixed before updating the constraint.`);
      console.log('Options:');
      console.log('1. Update expired cards to have future expiry dates');
      console.log('2. Deactivate expired cards');
      console.log('3. Delete expired cards (if appropriate)');
    } else {
      console.log('\n✅ All cards have valid expiry dates!');
    }
    
  } catch (error) {
    console.error('❌ Error checking cards:', error.message);
  } finally {
    await pool.end();
  }
}

checkCards();