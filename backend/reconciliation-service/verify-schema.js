const { database } = require('../shared');

async function verifyTables() {
  try {
    database.initializeDatabase();
    console.log('Database connected');
    
    // Check if tables exist
    const tables = await database.query(`
      SELECT table_name, column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name IN ('transaction_verifications', 'verification_attempts')
      ORDER BY table_name, ordinal_position
    `);
    
    console.log('\nTables and columns:');
    tables.rows.forEach(row => {
      console.log(`${row.table_name}.${row.column_name} (${row.data_type})`);
    });
    
    // Check indexes
    const indexes = await database.query(`
      SELECT indexname, tablename 
      FROM pg_indexes 
      WHERE schemaname = 'public' 
      AND tablename IN ('transaction_verifications', 'verification_attempts')
      ORDER BY tablename, indexname
    `);
    
    console.log('\nIndexes:');
    indexes.rows.forEach(row => {
      console.log(`${row.tablename}: ${row.indexname}`);
    });
    
    // Check constraints
    const constraints = await database.query(`
      SELECT 
        tc.table_name,
        tc.constraint_name,
        tc.constraint_type,
        kcu.column_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu 
        ON tc.constraint_name = kcu.constraint_name
      WHERE tc.table_schema = 'public'
      AND tc.table_name IN ('transaction_verifications', 'verification_attempts')
      ORDER BY tc.table_name, tc.constraint_type, tc.constraint_name
    `);
    
    console.log('\nConstraints:');
    constraints.rows.forEach(row => {
      console.log(`${row.table_name}: ${row.constraint_type} - ${row.constraint_name} (${row.column_name})`);
    });
    
    console.log('\n✅ Schema verification completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

verifyTables();