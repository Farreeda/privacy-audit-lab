# MoveAura — Privacy Audit Lab

A standalone, fictional booking service inspired by a booking platform. This
is a working audit exercise, **not the original MoveAura repository**. Confirm
with the assignment owner that a synthetic inherited-service lab is acceptable
if they specifically require a pre-existing repository of your own.

**Intentional privacy defects. Local synthetic data only. Do not deploy,
connect to real databases, or enter real customer information.** The token and
source IPs are deliberately fake. The guest channel submits a contact email rather than an account ID; it is
not a real authentication implementation.

## Start on macOS

1. Install Node.js 22.13+ (Node 24 LTS recommended), and WebStorm or another
   familiar IDE. Node's bundled SQLite and test runner are used; no npm
   installation, MongoDB, Docker, or paid services are needed.
2. Unzip the folder and open `privacy-audit-lab` in the IDE.
   Disable AI assistance if required for your recorded session.
3. In the integrated terminal at the project root, run:

   ```sh
   node -v
   npm run seed
   npm test
   npm run start
   ```

4. Open http://127.0.0.1:3000 in your browser.
   If that port is busy, use `PORT=3001 npm start` instead, and update requests.http.
   Stop the server with Ctrl+C before restarting after edits.
5. Seed is safe to rerun without overwriting existing bookings. To start again,
   stop the server and extract a fresh copy into a different directory.

If Node prints a warning that SQLite is experimental, it can be ignored for
this lab. Keep the server bound to loopback. The generated database is stored
in data/moveaura.sqlite and is deliberately excluded from source control.

## Where to work

| File | Responsibility |
|---|---|
| src/server.js | HTTP server and routes |
| src/booking.js | Booking transaction and fan-out to other consumers |
| src/requestLogger.js | Operational request telemetry |
| src/analytics.js | Analytics storage and CSV serialization |
| src/fraud.js | Identity matching and duplicate-check persistence |
| src/retention.js | Existing maintenance entry point |
| src/database.js | SQLite tables, seeds and snapshot helper |
| docs/PRIVACY_STANDARD.md | Internal policy / acceptance criteria |
| docs/AUDIT_WORKSHEET.md | Fill in discoveries as you trace fields |
| docs/queries.sql | Read-only SQLite evidence queries |
| requests.http | Requests for JetBrains HTTP Client or use browser UI |
| tests/functional.test.js | Existing business functionality |
| tests/privacy.test.js | Target policy tests (initially fail) |

## Recording workflow

**Before recording:** set up the app, confirm the current business tests pass,
review the policy, and ensure screen recording and IDE are ready. Do not
implement the repairs in advance. If created as a training sandbox, disclose
that fact; do not represent these bugs as discoveries in your original product.

**Intro:** explain the task and the new hypothetical internal privacy policy.
Open the IDE and show the booking route and initial schema.

**Reproduce:** in the browser choose Alice Demo / Contemporary Flow / Signed-in
web, then submit. Repeat with Guest checkout. First should return 201 on a
fresh seeded copy, and second 409. Explore all five Data inspector tabs;
download analytics CSV and inspect its columns. Alternatively submit the
included requests.http in your IDE.

**Trace:** follow submitBooking into each consumer using the IDE search and
navigation. For CLI evidence in a separate terminal:
```sh
npm run inspect -- request_logs
npm run inspect -- analytics_events
npm run inspect -- fraud_records
```
You may instead attach SQLite to the IDE database console and use docs/queries.sql.

**Decide:** explain why different consumers need different treatment.
Compare deleting the fraud key, a plain digest or truncation, and a keyed
digest or token. Experiment in a separate branch or with temporary edits.
A policy test cannot prove cryptographic quality; explain your choice.

**Repair in the IDE:** modify the relevant files. Do not just hide columns
in the browser or alter tests. Decide how to remediate existing rows and
preserve matching across the migration. If using a secret, generate a
demo-only value and pass it through the environment; don't record or commit
real secrets. Restart the server after code edits.

**Validate:** run both test suites, retest the HTTP requests, inspect both old
and freshly generated rows and CSV output; invoke retention maintenance
from the UI or via npm run purge. Confirm account/booking history survives.
Remember downloaded CSV copies are not automatically remediated.

```sh
npm test
npm run test:privacy
npm run purge
```

Initially 4 functional tests pass and 5 target privacy tests fail deliberately.
The privacy suite covers new writes, duplicate behavior, and expired rows.
Use separate SQL/inspection evidence to verify remediation of unexpired
historical rows. The functional suite checks the actual HTTP interface too.

**Epilogue:** show a real before/after comparison and completed audit worksheet.
Explain residual work: historical exported copies, recurring maintenance,
key lifecycle, access restrictions and failure monitoring. Don't claim
production readiness or regulatory compliance solely from passing these tests.
