#!/usr/bin/env node

require('dotenv').config();
const { Pool } = require('pg');

async function checkCards() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL
  });

  try {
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
    
        result.rows.forEach((card, index) => {
      const cardNum = `****${card.card_number.slice(-4)}`;
      const status = card.is_expired ? 'EXPIRED ❌' : 'VALID ✅';
      console.log(`${index + 1}. Card ${cardNum}: ${card.expiry_date.toDateString()} (${status})`);
    });
    
    const expiredCards = result.rows.filter(card => card.is_expired);
    
    if (expiredCards.length > 0) {
                              console.log('3. Delete expired cards (if appropriate)');
    } else {
          }
    
  } catch (error) {
    console.error('❌ Error checking cards:', error.message);
  } finally {
    await pool.end();
  }
}

checkCards();