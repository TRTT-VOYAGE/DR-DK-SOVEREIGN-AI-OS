import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequestContext, createStructuredLogger, createMetricsRegistry, runHealthChecks } from '../prototype/observability.mjs';
test('request context validates and normalizes correlation metadata', () => {
  const context = createRequestContext({ requestId: 'req-1', traceId: 'trace-1', service: 'video-api', startedAt: '2026-12-03T10:00:00Z' });
  assert.equal(context.startedAt, '2026-12-03T10:00:00.000Z');
  assert.throws(() => createRequestContext({ requestId: 'bad/id', traceId: 'trace-1', service: 'video-api' }));
  assert.throws(() => createRequestContext({ requestId: 'req-1', traceId: 'trace-1', service: 'Video API' }));
});
test('structured logger redacts sensitive fields and bounds nested payloads', () => {
  const records = [];
  const logger = createStructuredLogger({ sink: record => records.push(record), service: 'video-api', clock: () => '2026-12-03T10:00:00Z' });
  const context = createRequestContext({ requestId: 'req-1', traceId: 'trace-1', service: 'video-api' });
  assert.equal(logger.info('render accepted', { tenantId: 'tenant-a', token: 'secret', safeCount: 2, nested: { email: 'a@b.test' }, safeContact: 'contact a@b.test' }, context), true);
  assert.equal(records[0].fields.tenantId, '[REDACTED]');
  assert.equal(records[0].fields.token, '[REDACTED]');
  assert.equal(records[0].fields.nested.email, '[REDACTED]');
  assert.equal(records[0].fields.safeContact, 'contact [REDACTED_EMAIL]');
  assert.equal(records[0].requestId, 'req-1');
  assert.equal(logger.debug('filtered'), false);
  assert.throws(() => logger.info('wrong context', {}, { requestId: 'req-2', traceId: 'trace-2', service: 'other-api' }), /does not match/i);
});
test('logger sink failure cannot break the request path', () => {
  const logger = createStructuredLogger({ sink: () => { throw new Error('sink down'); }, service: 'video-api' });
  assert.equal(logger.error('request failed', { reason: 'storage unavailable' }), true);
});
test('metrics enforce allowlisted bounded labels and stable metric types', () => {
  const metrics = createMetricsRegistry({ maxMetrics: 2, maxSeries: 3 });
  assert.equal(metrics.increment('render.jobs', 2, { outcome: 'accepted' }), 2);
  assert.equal(metrics.gauge('render.queue_depth', 4, { service: 'worker' }), 4);
  assert.throws(() => metrics.increment('render.jobs', 1, { tenantId: 'tenant-a' }), /not allowlisted/i);
  assert.throws(() => metrics.increment('render.jobs', 0.5), /safe integers/i);
  assert.throws(() => metrics.gauge('render.jobs', 1), /already registered/i);
  assert.throws(() => metrics.increment('render.jobs', 1, { route: 'user@example.test' }), /unsafe/i);
  assert.equal(metrics.snapshot().length, 2);
});
test('metrics cap cardinality and validate histogram buckets', () => {
  const metrics = createMetricsRegistry({ maxMetrics: 2, maxSeries: 1 });
  metrics.increment('http.requests', 1, { outcome: 'ok' });
  assert.throws(() => metrics.increment('http.requests', 1, { outcome: 'failed' }), /series cardinality/i);
  assert.throws(() => metrics.observe('render.duration', 1, [1, 1]), /strictly increasing/i);
});
test('histograms aggregate count and sum with stable buckets', () => {
  const metrics = createMetricsRegistry();
  metrics.observe('render.duration', 0.5); metrics.observe('render.duration', 1.5);
  const item = metrics.snapshot()[0];
  assert.equal(item.count, 2); assert.equal(item.sum, 2);
  assert.deepEqual(item.buckets, [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5]);
  assert.deepEqual(item.bucketCounts, [0, 0, 0, 0, 1, 1, 2, 2]);
  assert.throws(() => metrics.observe('render.duration', 2, [1, 3]), /bucket definitions/i);
});
test('health checks distinguish required and optional dependency failures', async () => {
  const result = await runHealthChecks({ checks: [
    { name: 'database', run: async () => true },
    { name: 'telemetry', required: false, run: async () => { throw new Error('offline'); } }
  ] });
  assert.equal(result.status, 'ok'); assert.equal(result.checks[1].status, 'failed');
  const failed = await runHealthChecks({ checks: [{ name: 'database', run: async () => false }] });
  assert.equal(failed.status, 'not_ready');
});
test('health check names must be unique and result payloads never expose thrown errors', async () => {
  const result = await runHealthChecks({ checks: [{ name: 'queue', run: async () => { throw new Error('private connection string'); } }] });
  assert.equal(JSON.stringify(result).includes('private connection string'), false);
  await assert.rejects(runHealthChecks({ checks: [{ name: 'db', run: async () => true }, { name: 'db', run: async () => true }] }), /duplicate/i);
});
