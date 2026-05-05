const db = require('../config/database');
const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

const findByEmail = async (email) => {
  const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] || null;
};

const findById = async (id) => {
  const { rows } = await db.query(
    'SELECT id, email, name, role, created_at FROM users WHERE id = $1',
    [id]
  );
  return rows[0] || null;
};

const create = async ({ email, password, name, role = 'technician' }) => {
  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const { rows } = await db.query(
    'INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role, created_at',
    [email, hash, name, role]
  );
  return rows[0];
};

const verifyPassword = async (plaintext, hash) => bcrypt.compare(plaintext, hash);

module.exports = { findByEmail, findById, create, verifyPassword };
