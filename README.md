# Blog

![Blog Screenshot](screenshot.png)

Personal blog platform with posts, comments, and admin panel.

## ✨ Features

- 📝 Create and edit posts
- 💬 Comment system (only for logged-in users)
- 👤 User authentication (register/login)
- 🔒 Admin panel for managing posts and users
- 🖼️ Image upload for posts
- ✏️ Edit and delete posts

## 🛠️ Tech Stack

**Backend:**
- Node.js
- Express
- MySQL (TiDB Cloud)
- bcryptjs

**Frontend:**
- EJS templates
- HTML/CSS/JavaScript

**Other:**
- express-session
- multer (file uploads)
- dotenv

## 🚀 Installation

1. Clone the repository:
```bash
git clone https://github.com/your-username/blog.git
cd blog
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```env
DB_HOST=your_tidb_host
DB_PORT=4000
DB_USER=your_user
DB_PASSWORD=your_password
DB_NAME=your_database
SESSION_SECRET=your_secret_key
ADMIN_EMAIL=admin@example.com
PORT=3004
```

4. Create database tables:
```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  username VARCHAR(30) UNIQUE
);

CREATE TABLE posts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  image VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  user_id INT NOT NULL,
  comment_text TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

5. Run the project:
```bash
node index.js
```

6. Open: `http://localhost:3004`

## 🌐 Live Demo

**Coming soon:** [https://your-blog.onrender.com](https://your-blog.onrender.com](https://blog-o1xh.onrender.com)

## 📝 License

MIT
