import { openDatabase, daysAgo } from '../src/database.js';
import { submitBooking } from '../src/booking.js';
const db = openDatabase();
const existing = db.prepare('SELECT COUNT(*) AS n FROM bookings').get().n;
if (existing) {
  console.log('Existing bookings found. Seed skipped to preserve your evidence. Use a fresh extracted copy to reset.');
} else {
  const samples = [
    ['U-101','YOGA-01', 100], ['U-102','PILATES-01', 12],
    ['U-103','DANCE-01', 2], ['U-101','PILATES-01', 0],
  ];
  for (const [userId,classId,age] of samples) {
    const result = submitBooking(db,{userId,classId,channel:'web'},new Date(daysAgo(age)));
    if (result.status !== 201) throw Error('Seed booking failed');
  }
  console.log('Created 4 synthetic bookings and matching logs, analytics, fraud records.');
}
db.close();
