// Duplicate detection uses an email-based identity, even when the same
// person submits from a different channel. Do not change matching casually.
export function identityFor(email) {
  return email.trim().toLowerCase();
}
export function findDuplicate(db, email, classId, now = new Date()) {
  return Boolean(db.prepare(
    'SELECT id FROM fraud_records WHERE identity_key = ? AND class_id = ? LIMIT 1'
  ).get(identityFor(email), classId));
}
export function recordFraudCheck(db, email, classId, now = new Date()) {
  db.prepare('INSERT INTO fraud_records (identity_key, class_id, created_at) VALUES (?, ?, ?)')
    .run(identityFor(email), classId, now.toISOString());
}
