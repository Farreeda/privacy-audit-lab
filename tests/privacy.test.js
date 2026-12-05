// These acceptance tests encode the target internal policy.
// They are expected to fail on the inherited baseline.
// Never weaken assertions to manufacture a pass.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, snapshot, daysAgo } from '../src/database.js';
import { submitBooking } from '../src/booking.js';
import { exportAnalytics } from '../src/analytics.js';
import { identityFor } from '../src/fraud.js';
import { purgeExpired } from '../src/retention.js';

const sample={userId:'U-101',classId:'YOGA-01',channel:'web'};
const policy = (name, fn) => test(name, () => {
  const db=openDatabase(':memory:');
  try {fn(db);} finally {db.close();}
});
policy('LOG-01: only approved telemetry fields in both successful and duplicate requests', db=>{
  submitBooking(db,sample);
  submitBooking(db,{classId:sample.classId,email:'alice@example.test',channel:'guest'});
  const approved=['durationMs','method','route','status'];
  const rows=snapshot(db).request_logs;
  assert.equal(rows.length,2);
  for(const row of rows) assert.deepEqual(Object.keys(row.payload).sort(),approved);
});
policy('ANA-01: analytics storage and CSV expose only approved reporting fields',db=>{
  submitBooking(db,sample);
  const row=snapshot(db).analytics_events[0];
  assert.deepEqual(Object.keys(row.payload).sort(),['amount','category','eventType']);
  const csv=exportAnalytics(db);
  assert.doesNotMatch(csv,/alice@example\.test|Alice Demo|555-0101|192\.0\.2\.10|userId|bookingId/);
  assert.match(csv,/Yoga/);
  assert.match(csv,/350/);
});
policy('FRD-01: stored identity is not the original email; repeat matching stays intact',db=>{
  assert.equal(submitBooking(db,sample).status,201);
  const key=snapshot(db).fraud_records[0].identity_key;
  assert.ok(typeof key==='string' && key.length>0);
  assert.notEqual(key,'alice@example.test');
  assert.doesNotMatch(key,/@example\.test/);
  assert.equal(key,identityFor('alice@example.test'));
  assert.notEqual(identityFor('ben@example.test'),key);
  assert.equal(submitBooking(db,{classId:sample.classId,email:'alice@example.test',channel:'guest'}).status,409);
  assert.equal(submitBooking(db,{...sample,userId:'U-102'}).status,201);
});
policy('FRD-02: records outside the 30-day fraud window do not block a booking',db=>{
  const now=new Date('2025-06-01T12:00:00Z');
  assert.equal(submitBooking(db,sample,new Date(daysAgo(31,now))).status,201);
  assert.equal(submitBooking(db,sample,now).status,201);
});
policy('RET-01: maintenance removes expired logs, analytics and fraud records without deleting account or booking history',db=>{
  const now=new Date('2025-06-01T12:00:00Z');
  const seeds=[
    [sample,91],
    [{...sample,classId:'DANCE-01'},31],
    [{...sample,userId:'U-102'},8],
    [{...sample,userId:'U-103'},0],
  ];
  for(const [input,age] of seeds) assert.equal(submitBooking(db,input,new Date(daysAgo(age,now))).status,201);
  purgeExpired(db,now);
  const rows=snapshot(db);
  assert.equal(rows.request_logs.length,1,'7-day request log retention');
  assert.equal(rows.analytics_events.length,3,'90-day analytics retention');
  assert.equal(rows.fraud_records.length,2,'30-day fraud retention');
  assert.equal(rows.users.length,3);
  assert.equal(rows.bookings.length,4);
});
