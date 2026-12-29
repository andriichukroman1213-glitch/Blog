require('dotenv').config();
const mysql = require('mysql2/promise');
(async () => {
  const pool = mysql.createPool({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT),
    user: process.env.DB_USER, password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
  });
  const [rows] = await pool.query('SELECT id, email, username FROM users');
  console.log('USERS:', JSON.stringify(rows));
  const [posts] = await pool.query('SELECT id, title, content, image FROM posts');
  console.log('POSTS:', JSON.stringify(posts));
  try {
    const [r] = await pool.execute("INSERT INTO posts (title, content, image) VALUES ('t','c',NULL)");
    console.log('INSERT OK', r);
  } catch (e) { console.error('INSERT FAIL', e.message); }
  process.exit(0);
})();
