require('dotenv').config();
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
(async () => {
  const pool = mysql.createPool({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT),
    user: process.env.DB_USER, password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
  });
  const [rows] = await pool.query('SELECT id, email, password_hash FROM users');
  const cands = ['admin','password','admin123','12345678','qwerty','test','admin@admin','CVG','123456789','letmein','password123','admin12345','Blog123','blog123','admin2024','student','user'];
  for (const r of rows) {
    for (const c of cands) {
      if (await bcrypt.compare(c, r.password_hash)) console.log('MATCH', r.email, c);
    }
  }
  process.exit(0);
})();
