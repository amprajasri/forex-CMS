const { database } = require('../../shared');

class User {
  static async findByEmail(email) {
    const query = `
      SELECT id, email, password_hash, first_name, last_name, phone, role, is_active, created_at, updated_at, verification_token, email_verified
      FROM users 
      WHERE email = $1 AND is_active = true
    `;

    const result = await database.query(query, [email]);
    return result.rows[0] || null;
  }

  static async findById(id) {
    const query = `
      SELECT id, email, password_hash, first_name, last_name, phone, role, is_active, created_at, updated_at, verification_token, email_verified, reset_token, reset_token_expiry
      FROM users 
      WHERE id = $1 AND is_active = true
    `;

    const result = await database.query(query, [id]);
    console.log('User findById result:', {
      hasUser: !!result.rows[0],
      fields: result.rows[0] ? Object.keys(result.rows[0]) : 'no user found',
      passwordHashField: result.rows[0] ? ('password_hash' in result.rows[0]) : 'no user',
      passwordHashValue: result.rows[0] ? result.rows[0].password_hash : 'no user'
    });
    return result.rows[0] || null;
  }

  static async create(userData) {
    const {
      email,
      passwordHash,
      firstName,
      lastName,
      phone,
      role = 'USER',
      verification_token,
      email_verified = false
    } = userData;

    const query = `
      INSERT INTO users (email, password_hash, first_name, last_name, phone, role, verification_token, email_verified)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, email, first_name, last_name, phone, role, verification_token, email_verified, is_active, created_at
    `;

    const values = [
      email,
      passwordHash,
      firstName,
      lastName,
      phone,
      role,
      verification_token,
      email_verified
    ];
    const result = await database.query(query, values);

    return result.rows[0];
  }

  static async update(id, userData) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    // Build dynamic update query
    Object.keys(userData).forEach(key => {
      if (['firstName', 'lastName', 'phone'].includes(key)) {
        const dbField = key === 'firstName' ? 'first_name' :
          key === 'lastName' ? 'last_name' : key;
        fields.push(`${dbField} = $${paramCount}`);
        values.push(userData[key]);
        paramCount++;
      }
    });

    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `
      UPDATE users 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING id, email, first_name, last_name, phone, role, is_active, updated_at
    `;

    const result = await database.query(query, values);
    return result.rows[0];
  }

  static async updatePassword(id, newPasswordHash) {
    const query = `
      UPDATE users 
      SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING id, email
    `;

    const result = await database.query(query, [newPasswordHash, id]);
    return result.rows[0];
  }

  static async deactivate(id) {
    const query = `
      UPDATE users 
      SET is_active = false, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, email, is_active
    `;

    const result = await database.query(query, [id]);
    return result.rows[0];
  }

  // Find user by verification token
  static async findByVerificationToken(token) {
    const query = `
      SELECT * FROM users 
      WHERE verification_token = $1 
      AND is_active = true
    `;

    const result = await database.query(query, [token]);
    return result.rows[0] || null;
  }

  // Update verification status
  static async updateVerificationStatus(userId, data) {
    const { email_verified, verification_token } = data;
    const updates = [];
    const values = [];
    let paramCount = 1;

    if (email_verified !== undefined) {
      updates.push(`email_verified = $${paramCount++}`);
      values.push(email_verified);
    }

    if (verification_token !== undefined) {
      updates.push(`verification_token = $${paramCount++}`);
      values.push(verification_token);
    }

    if (updates.length === 0) {
      throw new Error('No valid fields to update');
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(userId);

    const query = `
      UPDATE users 
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING id, email, email_verified
    `;

    const result = await database.query(query, values);
    return result.rows[0];
  }

  static async getAllUsers(page = 1, limit = 10, role = null) {
    let query = `
      SELECT id, email, first_name, last_name, phone, role, is_active, created_at
      FROM users 
      WHERE is_active = true
    `;
    const values = [];
    let paramCount = 1;

    if (role) {
      query += ` AND role = $${paramCount}`;
      values.push(role);
      paramCount++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, (page - 1) * limit);

    const result = await database.query(query, values);

    // Get total count
    let countQuery = `SELECT COUNT(*) FROM users WHERE is_active = true`;
    const countValues = [];

    if (role) {
      countQuery += ` AND role = $1`;
      countValues.push(role);
    }

    const countResult = await database.query(countQuery, countValues);
    const total = parseInt(countResult.rows[0].count);

    return {
      users: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  static async findByResetToken(token) {
    const query = 'SELECT * FROM users WHERE reset_token = $1';
    const result = await database.query(query, [token]);
    return result.rows[0] || null;
  }

  static async update(userId, fields) {
    const updates = [];
    const values = [];
    let i = 1;

    for (let key in fields) {
      updates.push(`${key} = $${i}`);
      values.push(fields[key]);
      i++;
    }

    values.push(userId);
    const query = `UPDATE users SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $${i}`;
    await database.query(query, values);
  }
}

module.exports = User;
