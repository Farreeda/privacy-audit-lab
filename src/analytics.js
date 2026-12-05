// Analytics consumes booking revenue and category trends.
export function recordAnalytics(db, booking, user, product, now = new Date()) {
  const event = {
    eventType: 'booking_completed',
    bookingId: booking.id,
    userId: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    ip: user.sourceIp,
    category: product.category,
    amount: booking.amount,
  };
  db.prepare('INSERT INTO analytics_events (created_at, payload) VALUES (?, ?)')
    .run(now.toISOString(), JSON.stringify(event));
}
function csvCell(value) {
  const v = value == null ? '' : String(value);
  return '"' + v.replaceAll('"', '""') + '"';
}
export function exportAnalytics(db) {
  const rows = db.prepare('SELECT created_at, payload FROM analytics_events ORDER BY id').all()
    .map(row => ({ date: row.created_at.slice(0,10), ...JSON.parse(row.payload) }));
  const keys = [...new Set(['date', ...rows.flatMap(row => Object.keys(row))])];
  return [keys.map(csvCell).join(','), ...rows.map(row => keys.map(key => csvCell(row[key])).join(','))].join('\n') + '\n';
}
