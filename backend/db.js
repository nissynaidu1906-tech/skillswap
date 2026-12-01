


const Database = require("better-sqlite3");

const db = new Database("skillswap.db");

// ===============================
// USERS TABLE
// ===============================
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
  )
`);

// Check existing user columns
const userColumns = db.prepare(
  "PRAGMA table_info(users)"
).all();

// Add profile_picture column
if (!userColumns.some((column) => column.name === "profile_picture")) {
  db.exec("ALTER TABLE users ADD COLUMN profile_picture TEXT");
}

// Add role column
if (!userColumns.some((column) => column.name === "role")) {
  db.exec(`
    ALTER TABLE users
    ADD COLUMN role TEXT DEFAULT 'user'
  `);
}

// ===============================
// SKILLS TABLE
// ===============================
db.exec(`
  CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teach TEXT NOT NULL,
    learn TEXT NOT NULL,
    user_id INTEGER,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
`);

// Check existing skill columns ONCE
const skillColumns = db.prepare(
  "PRAGMA table_info(skills)"
).all();

// Add user_id column
if (!skillColumns.some((column) => column.name === "user_id")) {
  db.exec("ALTER TABLE skills ADD COLUMN user_id INTEGER");
}

// Add category column
if (!skillColumns.some((column) => column.name === "category")) {
  db.exec(`
    ALTER TABLE skills
    ADD COLUMN category TEXT DEFAULT 'Other'
  `);
}

// ===============================
// REQUESTS TABLE
// ===============================
db.exec(`
  CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    skill_id INTEGER NOT NULL,
    user_id INTEGER,
    message TEXT DEFAULT 'I want to exchange skills!',
    status TEXT DEFAULT 'Pending',
    FOREIGN KEY (skill_id) REFERENCES skills(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
`);

const requestColumns = db.prepare(
  "PRAGMA table_info(requests)"
).all();

if (!requestColumns.some((column) => column.name === "user_id")) {
  db.exec("ALTER TABLE requests ADD COLUMN user_id INTEGER");
}

// ===============================
// NOTIFICATIONS TABLE
// ===============================
db.exec(`
  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    message TEXT NOT NULL,
    is_read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
`);

// ===============================
// REVIEWS TABLE
// ===============================
db.exec(`
  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL,
    reviewer_id INTEGER NOT NULL,
    reviewee_id INTEGER NOT NULL,
    rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(request_id, reviewer_id),
    FOREIGN KEY (request_id) REFERENCES requests(id),
    FOREIGN KEY (reviewer_id) REFERENCES users(id),
    FOREIGN KEY (reviewee_id) REFERENCES users(id)
  )
`);

// ===============================
// CHAT MESSAGES TABLE
// ===============================
db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    message TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (request_id) REFERENCES requests(id),
    FOREIGN KEY (sender_id) REFERENCES users(id),
    FOREIGN KEY (receiver_id) REFERENCES users(id)
  )
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_messages_request
  ON messages(request_id, created_at)
`);

// ===============================
// LEARNING PROGRESS TABLE
// ===============================
db.exec(`
  CREATE TABLE IF NOT EXISTS learning_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    skill_name TEXT NOT NULL,
    progress INTEGER DEFAULT 0 CHECK(progress BETWEEN 0 AND 100),
    status TEXT DEFAULT 'In Progress',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    UNIQUE(user_id, skill_name)
  )
`);

module.exports = db;
