const path = require('path');

// Tests supply their own configuration and must not consume local secrets.
if (process.env.NODE_ENV !== 'test') {
  require('dotenv').config({ path: path.join(__dirname, '../../.env') });
}

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || Buffer.byteLength(jwtSecret.trim(), 'utf8') < 32) {
  throw new Error('Set JWT_SECRET to a private random value of at least 32 bytes.');
}

const host = process.env.HOST || '127.0.0.1';

module.exports = { jwtSecret, host };
