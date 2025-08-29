const { database } = require('../../shared');

class ReconciliationBatch {
  static async create(batchData) {
    const query = `
      INSERT INTO reconciliation_batches (
        id, batch_name, batch_date, status, created_by, 
        total_transactions, total_amount, processed_count,
        matched_count, unmatched_count, tolerance_amount,
        created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW(), NOW()
      ) RETURNING *
    `;

    const values = [
      batchData.id,
      batchData.batchName,
      batchData.batchDate,
      batchData.status || 'PENDING',
      batchData.createdBy,
      batchData.totalTransactions || 0,
      batchData.totalAmount || 0,
      batchData.processedCount || 0,
      batchData.matchedCount || 0,
      batchData.unmatchedCount || 0,
      batchData.toleranceAmount || 0.01
    ];

    const result = await database.query(query, values);
    return result.rows[0];
  }

  static async findById(id) {
    const query = `
      SELECT * FROM reconciliation_batches 
      WHERE id = $1
    `;
    const result = await database.query(query, [id]);
    return result.rows[0];
  }

  static async findAll(filters = {}) {
    let query = `
      SELECT rb.*, u.first_name, u.last_name
      FROM reconciliation_batches rb
      LEFT JOIN users u ON rb.created_by = u.id
      WHERE 1=1
    `;
    const values = [];
    let paramCount = 0;

    if (filters.status) {
      paramCount++;
      query += ` AND rb.status = $${paramCount}`;
      values.push(filters.status);
    }

    if (filters.dateFrom) {
      paramCount++;
      query += ` AND rb.batch_date >= $${paramCount}`;
      values.push(filters.dateFrom);
    }

    if (filters.dateTo) {
      paramCount++;
      query += ` AND rb.batch_date <= $${paramCount}`;
      values.push(filters.dateTo);
    }

    if (filters.createdBy) {
      paramCount++;
      query += ` AND rb.created_by = $${paramCount}`;
      values.push(filters.createdBy);
    }

    query += ` ORDER BY rb.created_at DESC`;

    if (filters.limit) {
      paramCount++;
      query += ` LIMIT $${paramCount}`;
      values.push(filters.limit);
    }

    if (filters.offset) {
      paramCount++;
      query += ` OFFSET $${paramCount}`;
      values.push(filters.offset);
    }

    const result = await database.query(query, values);
    return result.rows;
  }

  static async update(id, updateData) {
    const fields = [];
    const values = [];
    let paramCount = 0;

    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        paramCount++;
        fields.push(`${key} = $${paramCount}`);
        values.push(updateData[key]);
      }
    });

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    paramCount++;
    values.push(new Date());
    fields.push(`updated_at = $${paramCount}`);

    paramCount++;
    values.push(id);

    const query = `
      UPDATE reconciliation_batches 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await database.query(query, values);
    return result.rows[0];
  }

  static async delete(id) {
    const query = `
      DELETE FROM reconciliation_batches 
      WHERE id = $1
      RETURNING *
    `;
    const result = await database.query(query, [id]);
    return result.rows[0];
  }

  static async getStatistics() {
    const query = `
      SELECT 
        COUNT(*) as total_batches,
        COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END) as completed_batches,
        COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as pending_batches,
        COUNT(CASE WHEN status = 'PROCESSING' THEN 1 END) as processing_batches,
        COUNT(CASE WHEN status = 'FAILED' THEN 1 END) as failed_batches,
        SUM(total_amount) as total_amount,
        SUM(matched_count) as total_matched,
        SUM(unmatched_count) as total_unmatched
      FROM reconciliation_batches
      WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
    `;

    const result = await database.query(query);
    return result.rows[0];
  }
}

module.exports = ReconciliationBatch;
