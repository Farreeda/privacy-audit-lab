// Legacy request telemetry. Inspect which fields are actually necessary.
export function writeRequestLog(db, request, status, now = new Date()) {
  const payload = {
    method: request.method,
    route: request.route,
    status,
    durationMs: request.durationMs,
    headers: { authorization: request.demoToken },
    body: request.body,
    ip: request.sourceIp,
  };
  db.prepare('INSERT INTO request_logs (created_at, payload) VALUES (?, ?)')
    .run(now.toISOString(), JSON.stringify(payload));
}
