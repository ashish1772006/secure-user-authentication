const fs = require("node:fs");
const path = require("node:path");
const Database = require("better-sqlite3");

const databaseFile = process.env.DATABASE_FILE || "./data/app.db";
const resolvedFile = path.resolve(databaseFile);
fs.mkdirSync(path.dirname(resolvedFile), { recursive: true });

const db = new Database(resolvedFile);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

const findUserByEmail = db.prepare(
  "SELECT id, name, email, password_hash, created_at FROM users WHERE email = ?"
);
const findUserById = db.prepare(
  "SELECT id, name, email, created_at FROM users WHERE id = ?"
);
const createUser = db.prepare(
  "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)"
);

module.exports = { db, findUserByEmail, findUserById, createUser };