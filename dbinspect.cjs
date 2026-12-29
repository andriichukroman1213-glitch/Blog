require('dotenv').config();
const mysql = require('mysql2/promise');
(async () => {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST, port: Number(process.env.DB_PORT),
      user: process.env.DB_USER, password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
    });
    const [cols] = await pool.query('SELECT table_name, column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema = ? ORDER BY table_name, ordinal_position', [process.env.DB_NAME]);
    for (const c of cols) console.log(c.table_name, c.column_name, c.data_type, c.is_nullable);
    const [counts] = await pool.query('SELECT (SELECT COUNT(*) FROM posts) posts, (SELECT COUNT(*) FROM comments) comments, (SELECT COUNT(*) FROM users) users');
    console.log('COUNTS:', counts);
  } catch (e) { console.error('FATAL:', e); }
  process.exit(0);
})().catch(e => { console.error('FATAL2:', e); process.exit(1); });
