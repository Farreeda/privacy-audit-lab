import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { users } from './catalog.js';

export const defaultDb = resolve('data/moveaura.sqlite');
export function openDatabase(path = defaultDb) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id),
      class_id TEXT NOT NULL, amount INTEGER NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS request_logs (
      id INTEGER PRIMARY KEY, created_at TEXT NOT NULL, payload TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY, created_at TEXT NOT NULL, payload TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS fraud_records (
      id INTEGER PRIMARY KEY, identity_key TEXT NOT NULL,
      class_id TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS fraud_lookup ON fraud_records(identity_key, class_id);
  `);
  for (const u of users) db.prepare('INSERT OR IGNORE INTO users VALUES (?, ?, ?, ?)').run(u.id,u.name,u.email,u.phone);
  return db;
}
export const daysAgo = (days, now = new Date()) =>
  new Date(now.getTime() - days * 86400_000).toISOString();

export function snapshot(db) {
  const tables = ['users', 'bookings', 'request_logs', 'analytics_events', 'fraud_records'];
  return Object.fromEntries(tables.map(table => [table, db.prepare(
    'SELECT * FROM ' + table + ' ORDER BY rowid DESC'
  ).all().map(row => row.payload ? { ...row, payload: JSON.parse(row.payload) } : row)]));
}
