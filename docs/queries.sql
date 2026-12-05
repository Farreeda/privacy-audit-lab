-- Run these against data/moveaura.sqlite in an IDE database console.
-- Synthetic data only. These queries are read-only.
SELECT id, name, email, phone FROM users;
SELECT id, created_at, json_extract(payload, '$.body.email') AS logged_email,
       json_extract(payload, '$.headers.authorization') AS logged_demo_token,
       json_extract(payload, '$.status') AS status
FROM request_logs;
SELECT id, created_at, json_extract(payload, '$.email') AS exported_email,
       json_extract(payload, '$.category') AS category,
       json_extract(payload, '$.amount') AS amount
FROM analytics_events;
SELECT identity_key, class_id, created_at FROM fraud_records;
SELECT 'expired logs' AS metric, count(*) AS n FROM request_logs
 WHERE created_at <= strftime('%Y-%m-%dT%H:%M:%fZ','now','-7 days')
UNION ALL SELECT 'expired analytics', count(*) FROM analytics_events
 WHERE created_at <= strftime('%Y-%m-%dT%H:%M:%fZ','now','-90 days')
UNION ALL SELECT 'expired fraud records', count(*) FROM fraud_records
 WHERE created_at <= strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days');
