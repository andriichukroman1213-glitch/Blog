require('dotenv').config();
const session = require('express-session');
const pool = require('./db');
const express = require('express')
const bcrypt = require('bcryptjs')
const app = express();
const multer = require('multer');
const cloudinary = require('cloudinary').v2;

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Use memory storage for multer (temporary)
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public'));
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
}));

function requireAdmin(req, res, next) {
  if (!req.session.user) {
    return res.redirect('/login');
  }
  if (req.session.user.email !== process.env.ADMIN_EMAIL) {
    return res.status(403).send('Access denied');
  }
  next();
}

app.get('/admin', requireAdmin, async (req, res) => {
    const [posts] = await pool.query('SELECT id, title, content FROM posts');
    const [users] = await pool.query('SELECT id, email, username FROM users');
    res.render('admin', { users , posts });
});

app.get('/', async (req, res) => {
    const [posts] = await pool.query('SELECT id, title, content, image FROM posts ORDER BY created_at DESC');
    res.render('index', { posts });
})

app.get('/post/:id', async (req, res) => {
    const id = req.params.id;

    try {
        const [rows] = await pool.execute(
            'SELECT * FROM posts WHERE id = ?',
            [id]
        );

        const post = rows[0];

        const [comments] = await pool.execute(
            'SELECT comments.*, users.username FROM comments JOIN users ON comments.user_id = users.id WHERE comments.post_id = ? ORDER BY comments.created_at ASC',
            [id]
        );

        res.render('post', { post, comments, user: req.session.user });
    }
    catch (err) {
        console.error(err);
        res.status(500).send('Error');
    }
});

app.post('/post/:id/comment', async (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }

    const id = req.params.id;
    const comment_text = req.body.comment_text;
    const user_id = req.session.user.id

        try {
        const [rows] = await pool.execute(
            'INSERT INTO comments (post_id, user_id, comment_text) VALUES (?, ?, ?)',
            [id, user_id, comment_text]
        );

        res.redirect('/post/' + id)
    }
    catch (err) {
        console.error(err);
        res.status(500).send('Error');
    }
});

app.get('/register', (req, res) => {
if (req.session.user) {
    return res.redirect('/');
  }
  res.render('register')
});

app.get('/login', (req, res) => {
  if (req.session.user) {
    return res.redirect('/');
  }
  res.render('login');
});

app.post('/register', async (req, res) => {
    if (req.session.user) {
        return res.redirect('/');
    }
  const email = req.body.email;
  const password = req.body.password;
  const username = req.body.username;

  if (password.length < 8) {
    return res.status(400).send('Password must be at least 8 characters');
  }

  if (!username || username.trim().length < 3) {
    return res.status(400).send('Username must be at least 3 characters');
  }

  const hash = await bcrypt.hash(password, 12);

  try {
  await pool.execute(
    'INSERT INTO users (email, password_hash, username) VALUES (?, ?, ?)',
    [email, hash, username]
  );

  res.send('You are registered!');
    } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).send('This email or username is already taken');
    }
     console.error(err);
     res.status(500).send('Something went wrong');
    }

});

app.post('/login', async (req, res) => {
      if (req.session.user) {
    return res.redirect('/');
  }
  const email = req.body.email;
  const password = req.body.password;

  const [rows] = await pool.execute(
    'SELECT * FROM users WHERE email = ?',
    [email]
  );
  const user = rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).send('Invalid email or password');
  }

  req.session.user = { id: user.id, username: user.username, email: user.email };
  res.redirect('/');
});

app.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

app.post('/admin/posts/create', requireAdmin, upload.single('image'), async (req, res) => {
    const content = req.body.content;
    const title = req.body.title;
    let image = null;

    try {
        // Upload to Cloudinary if image exists
        if (req.file) {
            const result = await new Promise((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(
                    { folder: 'blog' },
                    (error, result) => {
                        if (error) reject(error);
                        else resolve(result);
                    }
                );
                uploadStream.end(req.file.buffer);
            });
            image = result.secure_url;
        }

        await pool.execute(
            'INSERT INTO posts (title, content, image) VALUES (?, ?, ?)',
            [title, content, image]
        );

        res.redirect('/admin');
    }
    catch (err) {
        console.error(err);
        res.status(500).send('Error');
    }
});

app.post('/admin/posts/delete/:id', requireAdmin, async (req, res) => {
    const id = req.params.id;

        try {
        await pool.execute(
            'DELETE FROM posts WHERE id = ?',
            [id]
        );

        res.redirect('/admin');
    }
    catch (err) {

    }
});

app.get('/admin/posts/edit/:id', requireAdmin, async (req, res) => {
    const id = req.params.id;

    try {
        const [rows] = await pool.execute(
            'SELECT * FROM posts WHERE id = ?',
            [id]
        );

        const post = rows[0];

        res.render('edit', { post });
    }
    catch (err) {
        console.error(err);
        res.status(500).send('Error');
    }
});

app.post('/admin/posts/edit/:id', requireAdmin, upload.fields([{ name: 'image', maxCount: 1 }]), async (req, res) => {
    const id = req.params.id;
    const title = req.body.title;
    const content = req.body.content;

    try {
        // If new image uploaded - upload to Cloudinary
        if (req.files && req.files.image) {
            const result = await new Promise((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(
                    { folder: 'blog' },
                    (error, result) => {
                        if (error) reject(error);
                        else resolve(result);
                    }
                );
                uploadStream.end(req.files.image[0].buffer);
            });
            const image = result.secure_url;

            await pool.execute(
                'UPDATE posts SET title = ?, content = ?, image = ? WHERE id = ?',
                [title, content, image, id]
            );
        } else {
            // No new image - update only text
            await pool.execute(
                'UPDATE posts SET title = ?, content = ? WHERE id = ?',
                [title, content, id]
            );
        }

        res.redirect('/admin');
    }
    catch (err) {
        console.error(err);
        res.status(500).send('Error');
    }
});

const PORT = process.env.PORT || 3004;

app.listen(PORT, () => {
    console.log(`Сервер запущено на порту ${PORT}`);
});