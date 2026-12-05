import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, snapshot } from '../src/database.js';
import { submitBooking } from '../src/booking.js';
import { makeServer } from '../src/server.js';

const sample = {userId:'U-101',classId:'YOGA-01',channel:'web'};
test('a successful booking creates every expected downstream record', () => {
  const db = openDatabase(':memory:');
  try {
    assert.equal(submitBooking(db,sample).status,201);
    const rows = snapshot(db);
    assert.equal(rows.bookings.length,1);
    assert.equal(rows.request_logs.length,1);
    assert.equal(rows.analytics_events.length,1);
    assert.equal(rows.fraud_records.length,1);
    assert.equal(rows.users.length,3);
  } finally {db.close();}
});
test('duplicate detection works across booking channels, but not across classes or users', () => {
  const db = openDatabase(':memory:');
  try {
    assert.equal(submitBooking(db,sample).status,201);
    assert.equal(submitBooking(db,{classId:sample.classId,email:'alice@example.test',channel:'guest'}).status,409);
    assert.equal(submitBooking(db,{...sample,classId:'DANCE-01'}).status,201);
    assert.equal(submitBooking(db,{classId:sample.classId,email:'ben@example.test',channel:'guest'}).status,201);
    const r=snapshot(db);
    assert.equal(r.bookings.length,3);
    assert.ok(r.bookings.some(b=>b.user_id===null));
    assert.equal(r.request_logs.length,4);
    assert.equal(r.analytics_events.length,3);
  } finally {db.close();}
});
test('only synthetic fixtures are accepted', () => {
  const db=openDatabase(':memory:');
  try {
    assert.equal(submitBooking(db,{...sample,userId:'invalid'}).status,400);
    assert.equal(snapshot(db).bookings.length,0);
  } finally {db.close();}
});
test('real HTTP endpoint handles booking, duplicate, inspection and CSV export', async () => {
  const db=openDatabase(':memory:');
  const server=makeServer(db);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port;
  try {
    assert.equal((await fetch(url+'/')).status,200);
    const post=input=>fetch(url+'/api/bookings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
    assert.equal((await post(sample)).status,201);
    assert.equal((await post({classId:sample.classId,email:'alice@example.test',channel:'guest'})).status,409);
    const rows=await (await fetch(url+'/api/inspection')).json();
    assert.equal(rows.bookings.length,1);
    const csv=await (await fetch(url+'/api/analytics.csv')).text();
    assert.match(csv,/category/);
    assert.match(csv,/350/);
  } finally {await new Promise(resolve=>server.close(resolve));db.close();}
});
