const { database } = require('../../shared');

class ReconciliationRecord {
  static async create(recordData) {
    const query = `
      INSERT INTO reconciliation_records (
        id, batch_id, transaction_id, external_reference,
        our_amount, external_amount, currency, status,
        discrepancy_amount, discrepancy_type, notes,
        matched_at, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW()
      ) RETURNING *
    `;

    const values = [
      recordData.id,
      recordData.batchId,
      recordData.transactionId,
      recordData.externalReference,
      recordData.ourAmount,
      recordData.externalAmount,
      recordData.currency,
      recordData.status || 'PENDING',
      recordData.discrepancyAmount || 0,
      recordData.discrepancyType,
      recordData.notes,
      recordData.matchedAt
    ];

    const result = await database.query(query, values);
    return result.rows[0];
  }

  static async findById(id) {
    const query = `
      SELECT rr.*, t.merchant_name, t.transaction_date, t.transaction_type
      FROM reconciliation_records rr
      LEFT JOIN transactions t ON rr.transaction_id = t.id
      WHERE rr.id = $1
    `;
    const result = await database.query(query, [id]);
    return result.rows[0];
  }

  static async findByBatchId(batchId, filters = {}) {
    let query = `
      SELECT rr.*, t.merchant_name, t.transaction_date, t.transaction_type
      FROM reconciliation_records rr
      LEFT JOIN transactions t ON rr.transaction_id = t.id
      WHERE rr.batch_id = $1
    `;
    const values = [batchId];
    let paramCount = 1;

    if (filters.status) {
      paramCount++;
      query += ` AND rr.status = $${paramCount}`;
      values.push(filters.status);
    }

    if (filters.discrepancyType) {
      paramCount++;
      query += ` AND rr.discrepancy_type = $${paramCount}`;
      values.push(filters.discrepancyType);
    }

    query += ` ORDER BY rr.created_at DESC`;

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

  static async findUnmatched(filters = {}) {
    let query = `
      SELECT rr.*, t.merchant_name, t.transaction_date, t.transaction_type,
             rb.batch_name, rb.batch_date
      FROM reconciliation_records rr
      LEFT JOIN transactions t ON rr.transaction_id = t.id
      LEFT JOIN reconciliation_batches rb ON rr.batch_id = rb.id
      WHERE rr.status IN ('UNMATCHED', 'DISCREPANCY')
    `;
    const values = [];
    let paramCount = 0;

    if (filters.currency) {
      paramCount++;
      query += ` AND rr.currency = $${paramCount}`;
      values.push(filters.currency);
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

    if (filters.minAmount) {
      paramCount++;
      query += ` AND ABS(rr.discrepancy_amount) >= $${paramCount}`;
      values.push(filters.minAmount);
    }

    query += ` ORDER BY ABS(rr.discrepancy_amount) DESC, rr.created_at DESC`;

    if (filters.limit) {
      paramCount++;
      query += ` LIMIT $${paramCount}`;
      values.push(filters.limit);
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
      UPDATE reconciliation_records 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await database.query(query, values);
    return result.rows[0];
  }

  static async bulkCreate(records) {
    if (!records || records.length === 0) {
      return [];
    }

    const placeholders = records.map((_, index) => {
      const start = index * 12 + 1;
      return `($${start}, $${start + 1}, $${start + 2}, $${start + 3}, $${start + 4}, $${start + 5}, $${start + 6}, $${start + 7}, $${start + 8}, $${start + 9}, $${start + 10}, $${start + 11})`;
    }).join(', ');

    const query = `
      INSERT INTO reconciliation_records (
        id, batch_id, transaction_id, external_reference,
        our_amount, external_amount, currency, status,
        discrepancy_amount, discrepancy_type, notes, matched_at
      ) VALUES ${placeholders} RETURNING *
    `;

    const values = records.flatMap(record => [
      record.id,
      record.batchId,
      record.transactionId,
      record.externalReference,
      record.ourAmount,
      record.externalAmount,
      record.currency,
      record.status || 'PENDING',
      record.discrepancyAmount || 0,
      record.discrepancyType,
      record.notes,
      record.matchedAt
    ]);

    const result = await database.query(query, values);
    return result.rows;
  }

  static async getStatsByBatch(batchId) {
    const query = `
      SELECT 
        COUNT(*) as total_records,
        COUNT(CASE WHEN status = 'MATCHED' THEN 1 END) as matched_count,
        COUNT(CASE WHEN status = 'UNMATCHED' THEN 1 END) as unmatched_count,
        COUNT(CASE WHEN status = 'DISCREPANCY' THEN 1 END) as discrepancy_count,
        SUM(ABS(discrepancy_amount)) as total_discrepancy,
        AVG(ABS(discrepancy_amount)) as avg_discrepancy
      FROM reconciliation_records
      WHERE batch_id = $1
    `;

    const result = await database.query(query, [batchId]);
    return result.rows[0];
  }
}

module.exports = ReconciliationRecord;
