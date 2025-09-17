#!/usr/bin/env node

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

/**
 * Database Performance Monitor
 * Monitors database health, performance, and optimization status
 */

class DatabaseMonitor {
  constructor() {
    this.pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: process.env.DB_NAME || 'forexcms_db',
      user: process.env.DB_USER || 'forexcms_user',
      password: process.env.DB_PASSWORD,
      max: 5, // Small pool for monitoring
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
  }

  /**
   * Check database connection and basic health
   */
  async checkConnection() {
    try {
      const start = Date.now();
      const result = await this.pool.query('SELECT NOW() as server_time, version()');
      const duration = Date.now() - start;
      
      return {
        status: 'healthy',
        connection_time: duration,
        server_time: result.rows[0].server_time,
        version: result.rows[0].version,
        pool_stats: {
          total_connections: this.pool.totalCount,
          idle_connections: this.pool.idleCount,
          waiting_clients: this.pool.waitingCount
        }
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message,
        connection_time: null
      };
    }
  }

  /**
   * Monitor query performance
   */
  async checkQueryPerformance() {
    try {
      // Check for slow queries (requires pg_stat_statements extension)
      const slowQueries = await this.pool.query(`
        SELECT 
          query,
          calls,
          total_time,
          mean_time,
          rows,
          100.0 * shared_blks_hit / nullif(shared_blks_hit + shared_blks_read, 0) AS hit_percent
        FROM pg_stat_statements 
        WHERE mean_time > 100  -- Queries taking more than 100ms on average
        ORDER BY mean_time DESC 
        LIMIT 10
      `).catch(() => ({ rows: [] })); // Ignore if extension not available

      // Check index usage
      const indexUsage = await this.pool.query(`
        SELECT 
          schemaname,
          tablename,
          indexname,
          idx_tup_read,
          idx_tup_fetch,
          idx_scan
        FROM pg_stat_user_indexes 
        WHERE idx_scan = 0  -- Unused indexes
        ORDER BY schemaname, tablename
      `);

      // Check table sizes
      const tableSizes = await this.pool.query(`
        SELECT 
          schemaname,
          tablename,
          pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size,
          pg_total_relation_size(schemaname||'.'||tablename) as size_bytes
        FROM pg_tables 
        WHERE schemaname = 'public'
        ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
      `);

      // Check for table bloat
      const bloatInfo = await this.pool.query(`
        SELECT 
          tablename,
          n_dead_tup,
          n_live_tup,
          CASE WHEN n_live_tup > 0 
            THEN round(100 * n_dead_tup / n_live_tup, 2) 
            ELSE 0 
          END as bloat_percent
        FROM pg_stat_user_tables 
        WHERE n_dead_tup > 1000  -- Tables with significant dead tuples
        ORDER BY bloat_percent DESC
      `);

      return {
        slow_queries: slowQueries.rows,
        unused_indexes: indexUsage.rows,
        table_sizes: tableSizes.rows,
        table_bloat: bloatInfo.rows
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Check index effectiveness
   */
  async checkIndexHealth() {
    try {
      // Index usage statistics
      const indexStats = await this.pool.query(`
        SELECT 
          i.schemaname,
          i.tablename,
          i.indexname,
          i.idx_scan,
          i.idx_tup_read,
          i.idx_tup_fetch,
          pg_size_pretty(pg_relation_size(i.indexrelid)) as index_size,
          pg_relation_size(i.indexrelid) as index_size_bytes
        FROM pg_stat_user_indexes i
        JOIN pg_index idx ON idx.indexrelid = i.indexrelid
        WHERE NOT idx.indisunique  -- Exclude unique indexes (always needed)
        ORDER BY i.idx_scan ASC, pg_relation_size(i.indexrelid) DESC
      `);

      // Missing indexes (tables with sequential scans)
      const seqScans = await this.pool.query(`
        SELECT 
          schemaname,
          tablename,
          seq_scan,
          seq_tup_read,
          idx_scan,
          idx_tup_fetch,
          CASE WHEN seq_scan + idx_scan > 0 
            THEN round(100 * idx_scan / (seq_scan + idx_scan), 2) 
            ELSE 0 
          END as index_usage_percent
        FROM pg_stat_user_tables 
        WHERE seq_scan > 1000  -- Tables with many sequential scans
        ORDER BY seq_scan DESC
      `);

      return {
        index_statistics: indexStats.rows,
        sequential_scans: seqScans.rows
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Monitor transaction and connection stats
   */
  async checkConnectionStats() {
    try {
      // Current connections
      const connections = await this.pool.query(`
        SELECT 
          count(*) as total_connections,
          count(*) FILTER (WHERE state = 'active') as active_connections,
          count(*) FILTER (WHERE state = 'idle') as idle_connections,
          count(*) FILTER (WHERE state = 'idle in transaction') as idle_in_transaction
        FROM pg_stat_activity 
        WHERE datname = current_database()
      `);

      // Database statistics
      const dbStats = await this.pool.query(`
        SELECT 
          numbackends,
          xact_commit,
          xact_rollback,
          blks_read,
          blks_hit,
          tup_returned,
          tup_fetched,
          tup_inserted,
          tup_updated,
          tup_deleted,
          conflicts,
          temp_files,
          temp_bytes,
          deadlocks
        FROM pg_stat_database 
        WHERE datname = current_database()
      `);

      // Cache hit ratio
      const cacheHitRatio = await this.pool.query(`
        SELECT 
          round(100.0 * sum(blks_hit) / (sum(blks_hit) + sum(blks_read)), 2) as cache_hit_ratio
        FROM pg_stat_database 
        WHERE datname = current_database()
      `);

      return {
        connections: connections.rows[0],
        database_stats: dbStats.rows[0],
        cache_hit_ratio: cacheHitRatio.rows[0]?.cache_hit_ratio || 0
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Check materialized view freshness
   */
  async checkMaterializedViews() {
    try {
      const mvInfo = await this.pool.query(`
        SELECT 
          schemaname,
          matviewname,
          pg_size_pretty(pg_total_relation_size(schemaname||'.'||matviewname)) as size
        FROM pg_matviews 
        WHERE schemaname = 'public'
      `);

      // Check if views need refresh (this would require custom tracking)
      // For now, just return basic info
      return {
        materialized_views: mvInfo.rows,
        last_refresh: null // Would need custom tracking table
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Generate performance recommendations
   */
  generateRecommendations(monitoringData) {
    const recommendations = [];

    // Connection recommendations
    if (monitoringData.connection_stats?.connections?.total_connections > 50) {
      recommendations.push({
        type: 'warning',
        category: 'connections',
        message: 'High number of database connections. Consider connection pooling.',
        action: 'Implement PgBouncer or increase connection pool efficiency.'
      });
    }

    // Cache hit ratio recommendations
    if (monitoringData.connection_stats?.cache_hit_ratio < 95) {
      recommendations.push({
        type: 'critical',
        category: 'performance',
        message: `Low cache hit ratio: ${monitoringData.connection_stats.cache_hit_ratio}%`,
        action: 'Increase shared_buffers or investigate query patterns.'
      });
    }

    // Unused indexes
    if (monitoringData.query_performance?.unused_indexes?.length > 0) {
      recommendations.push({
        type: 'info',
        category: 'maintenance',
        message: `Found ${monitoringData.query_performance.unused_indexes.length} unused indexes`,
        action: 'Consider dropping unused indexes to save space and maintenance overhead.'
      });
    }

    // Table bloat
    const highBloat = monitoringData.query_performance?.table_bloat?.filter(t => t.bloat_percent > 20);
    if (highBloat?.length > 0) {
      recommendations.push({
        type: 'warning',
        category: 'maintenance',
        message: `Tables with high bloat detected: ${highBloat.map(t => t.tablename).join(', ')}`,
        action: 'Run VACUUM ANALYZE on affected tables.'
      });
    }

    // Slow queries
    if (monitoringData.query_performance?.slow_queries?.length > 0) {
      recommendations.push({
        type: 'warning',
        category: 'performance',
        message: `${monitoringData.query_performance.slow_queries.length} slow queries detected`,
        action: 'Review and optimize slow queries. Consider adding indexes.'
      });
    }

    return recommendations;
  }

  /**
   * Run comprehensive health check
   */
  async runHealthCheck() {
    console.log('🔍 Running database health check...\n');
    
    const results = {
      timestamp: new Date().toISOString(),
      connection_health: null,
      query_performance: null,
      index_health: null,
      connection_stats: null,
      materialized_views: null,
      recommendations: []
    };

    try {
      // Check basic connection
      console.log('Checking database connection...');
      results.connection_health = await this.checkConnection();
      
      if (results.connection_health.status !== 'healthy') {
        console.error('❌ Database connection failed!');
        return results;
      }
      
      console.log('✅ Database connection healthy');

      // Check query performance
      console.log('Analyzing query performance...');
      results.query_performance = await this.checkQueryPerformance();
      console.log('✅ Query performance analysis complete');

      // Check index health
      console.log('Checking index effectiveness...');
      results.index_health = await this.checkIndexHealth();
      console.log('✅ Index health check complete');

      // Check connection stats
      console.log('Gathering connection statistics...');
      results.connection_stats = await this.checkConnectionStats();
      console.log('✅ Connection statistics gathered');

      // Check materialized views
      console.log('Checking materialized views...');
      results.materialized_views = await this.checkMaterializedViews();
      console.log('✅ Materialized views checked');

      // Generate recommendations
      results.recommendations = this.generateRecommendations(results);

      return results;

    } catch (error) {
      console.error('❌ Health check failed:', error.message);
      results.error = error.message;
      return results;
    }
  }

  /**
   * Print formatted health report
   */
  printHealthReport(results) {
    console.log('\n📊 DATABASE HEALTH REPORT');
    console.log('='.repeat(50));
    
    // Connection Health
    if (results.connection_health?.status === 'healthy') {
      console.log(`✅ Connection: ${results.connection_health.status} (${results.connection_health.connection_time}ms)`);
      console.log(`   Pool: ${results.connection_health.pool_stats.total_connections} total, ${results.connection_health.pool_stats.idle_connections} idle`);
    } else {
      console.log(`❌ Connection: ${results.connection_health?.status || 'failed'}`);
    }

    // Performance Stats
    if (results.connection_stats) {
      console.log(`\n📈 Performance Stats:`);
      console.log(`   Cache Hit Ratio: ${results.connection_stats.cache_hit_ratio}%`);
      console.log(`   Active Connections: ${results.connection_stats.connections.active_connections}`);
      console.log(`   Total Connections: ${results.connection_stats.connections.total_connections}`);
    }

    // Query Performance
    if (results.query_performance?.slow_queries?.length > 0) {
      console.log(`\n⚠️  Slow Queries: ${results.query_performance.slow_queries.length} found`);
    }

    if (results.query_performance?.unused_indexes?.length > 0) {
      console.log(`\n🗑️  Unused Indexes: ${results.query_performance.unused_indexes.length} found`);
    }

    // Table Sizes
    if (results.query_performance?.table_sizes) {
      console.log(`\n📦 Largest Tables:`);
      results.query_performance.table_sizes.slice(0, 5).forEach(table => {
        console.log(`   ${table.tablename}: ${table.size}`);
      });
    }

    // Recommendations
    if (results.recommendations?.length > 0) {
      console.log(`\n💡 Recommendations:`);
      results.recommendations.forEach(rec => {
        const icon = rec.type === 'critical' ? '🚨' : rec.type === 'warning' ? '⚠️' : 'ℹ️';
        console.log(`   ${icon} ${rec.message}`);
        console.log(`      Action: ${rec.action}`);
      });
    }

    console.log('\n✅ Health check completed!');
  }

  /**
   * Save results to file
   */
  saveResults(results) {
    const fileName = `db-health-${new Date().toISOString().split('T')[0]}.json`;
    const filePath = path.join(__dirname, '..', 'logs', fileName);
    
    // Create logs directory if it doesn't exist
    const logsDir = path.dirname(filePath);
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }
    
    fs.writeFileSync(filePath, JSON.stringify(results, null, 2));
    console.log(`📄 Results saved to: ${filePath}`);
  }

  /**
   * Close database connection
   */
  async close() {
    await this.pool.end();
  }
}

// CLI interface
async function main() {
  const monitor = new DatabaseMonitor();
  
  try {
    const results = await monitor.runHealthCheck();
    monitor.printHealthReport(results);
    monitor.saveResults(results);
    
    // Exit with error code if critical issues found
    const criticalIssues = results.recommendations?.filter(r => r.type === 'critical').length || 0;
    if (criticalIssues > 0) {
      console.log(`\n🚨 ${criticalIssues} critical issues found!`);
      process.exit(1);
    }
    
  } catch (error) {
    console.error('❌ Monitor failed:', error.message);
    process.exit(1);
  } finally {
    await monitor.close();
  }
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = DatabaseMonitor;