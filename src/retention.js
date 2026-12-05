// Maintenance hook exists, but no expiry rules have been implemented.
export function purgeExpired(db, now = new Date()) {
  return { request_logs: 0, analytics_events: 0, fraud_records: 0 };
}
