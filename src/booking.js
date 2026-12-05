import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { users, classes, demoToken } from './catalog.js';
import { writeRequestLog } from './requestLogger.js';
import { recordAnalytics } from './analytics.js';
import { findDuplicate, recordFraudCheck } from './fraud.js';

export function submitBooking(db, input, now = new Date()) {
  const start = performance.now();
  const guest = input?.channel === 'guest';
  const fixture = users.find(u => guest ? u.email === input?.email : u.id === input?.userId);
  const product = classes.find(c => c.id === input?.classId);
  // Don't persist arbitrary request input in this intentionally flawed lab.
  if (!fixture || !product || !['web', 'guest'].includes(input.channel)) {
    return { status: 400, body: { message: 'Choose a demo customer, class and channel.' } };
  }
  // Guest flow has no account ID. It only knows the synthetic contact identity.
  const user = guest
    ? { id: null, email: fixture.email, name: fixture.name, phone: fixture.phone, sourceIp: fixture.sourceIp }
    : { ...db.prepare('SELECT * FROM users WHERE id = ?').get(fixture.id), sourceIp: fixture.sourceIp };
  const body = { userId: input.channel === 'guest' ? null : user.id, email: user.email,
    name: user.name, phone: user.phone, classId: product.id, channel: input.channel };
  let result;
  db.exec('BEGIN IMMEDIATE');
  try {
    if (findDuplicate(db, user.email, product.id, now)) {
      result = { status: 409, body: { message: 'Duplicate booking detected.' } };
    } else {
      const booking = { id: randomUUID(), userId: user.id, classId: product.id, amount: product.amount };
      db.prepare('INSERT INTO bookings VALUES (?, ?, ?, ?, ?)')
        .run(booking.id, user.id, product.id, product.amount, now.toISOString());
      recordAnalytics(db, booking, user, product, now);
      recordFraudCheck(db, user.email, product.id, now);
      result = { status: 201, body: { message: 'Booking confirmed.', bookingId: booking.id } };
    }
    writeRequestLog(db, { method: 'POST', route: '/api/bookings', body,
      demoToken, sourceIp: user.sourceIp, durationMs: Math.round(performance.now()-start) }, result.status, now);
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
