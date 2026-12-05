# Internal privacy standard — hypothetical exercise

This is a fictional team policy for the lab, not a claim about statutory retention periods.

| ID | Processing purpose | Requirement |
|---|---|---|
| LOG-01 | Diagnose service performance and status | Request payload may contain method, route template, status and durationMs only. Timestamp is stored separately. Never copy full request bodies, tokens, IP addresses or contact details. |
| ANA-01 | Booking revenue and class category reporting | Stored analytics event contains only eventType, category and amount. CSV also contains the event date. Do not use raw or persistent individual identifiers. |
| FRD-01 | Detect repeat booking attempts across web and guest channels | Preserve exact same-email / same-class matching. Store no raw email in the duplicate-check table. Evaluate transformations and document the choice, including risks and secret management if applicable. |
| FRD-02 | Limit duplicate checks to a defined window | Records more than 30 days old must not block a booking, even before the next maintenance run. |
| RET-01 | Limit storage | Logs: 7 days; analytics events: 90 days; fraud records: 30 days. Implement deletion of expired records and demonstrate it using the seeded data. Account and confirmed booking records are outside the deletion scope of this exercise. |

Legacy rows matter: existing unexpired log and analytics payloads must also
be remediated, and unexpired fraud keys must be transformed without breaking
matching. Decide how to handle old CSV copies separately; the lab export is
generated on demand. Document remaining work for scheduling, monitoring, access,
key rotation, and any exported copies. Do not delete account or booking rows as
a shortcut.

The test suite covers new records and retention; use actual seeded historical
rows and SQL to verify the migration as well.
