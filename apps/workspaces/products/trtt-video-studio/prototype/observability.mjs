const LEVELS = Object.freeze(['debug', 'info', 'warn', 'error']);
const SENSITIVE_KEY = /(authorization|cookie|password|secret|token|api.?key|email|phone|subject|user.?id|tenant.?id|prompt|caption|content|media|filename|signed.?url|raw.?body|^body$|url|uri|ip|address)/i;
const SAFE_LABEL_KEYS = new Set(['service', 'operation', 'outcome', 'status', 'method', 'route']);
const NAME = /^[a-z][a-z0-9_.-]{0,79}$/;
const IDENTIFIER = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/;
function boundedString(value, max = 512) { return String(value).slice(0, max); }
function sanitize(value, depth = 0, seen = new WeakSet()) {
  if (value == null || typeof value === 'boolean' || typeof value === 'number') return typeof value === 'number' && !Number.isFinite(value) ? null : value;
  if (typeof value === 'string') return boundedString(value, 1024).replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]').replace(/\bBearer\s+[^\s]+/gi, 'Bearer [REDACTED]');
  if (typeof value !== 'object') return '[' + typeof value + ']';
  if (depth >= 4) return '[depth-limited]';
  if (seen.has(value)) return '[circular]';
  seen.add(value);
  if (Array.isArray(value)) return value.slice(0, 20).map(item => sanitize(item, depth + 1, seen));
  const output = {};
  for (const [key, item] of Object.entries(value).slice(0, 40)) output[key] = SENSITIVE_KEY.test(key) ? '[REDACTED]' : sanitize(item, depth + 1, seen);
  return output;
}
function validName(value, label) { if (typeof value !== 'string' || !NAME.test(value)) throw new TypeError(label + ' must be a normalized metric or service name.'); return value; }
function normalizeLabels(labels = {}) {
  if (!labels || typeof labels !== 'object' || Array.isArray(labels)) throw new TypeError('Metric labels must be an object.');
  const entries = Object.entries(labels);
  if (entries.length > SAFE_LABEL_KEYS.size) throw new RangeError('Too many metric labels.');
  const normalized = {};
  for (const [key, value] of entries.sort(([a], [b]) => a.localeCompare(b))) {
    if (!SAFE_LABEL_KEYS.has(key)) throw new TypeError('Metric label is not allowlisted: ' + key);
    if (typeof value !== 'string' || !IDENTIFIER.test(value) || value.includes('@') || /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(value)) throw new TypeError('Metric label value is unsafe: ' + key);
    normalized[key] = value;
  }
  return Object.freeze(normalized);
}
export function createRequestContext({ requestId, traceId, service, startedAt = new Date().toISOString() } = {}) {
  for (const [value, label] of [[requestId, 'requestId'], [traceId, 'traceId']]) if (typeof value !== 'string' || !IDENTIFIER.test(value)) throw new TypeError(label + ' is invalid.');
  const normalizedService = validName(service, 'Service');
  const timestamp = new Date(startedAt);
  if (!Number.isFinite(timestamp.getTime())) throw new TypeError('Request start time is invalid.');
  return Object.freeze({ requestId, traceId, service: normalizedService, startedAt: timestamp.toISOString() });
}
export function createStructuredLogger({ sink, service, clock = () => new Date().toISOString(), minimumLevel = 'info' } = {}) {
  if (typeof sink !== 'function') throw new TypeError('A structured log sink is required.');
  const serviceName = validName(service, 'Service');
  const threshold = LEVELS.indexOf(minimumLevel);
  if (threshold < 0) throw new TypeError('Unknown minimum log level.');
  function write(level, message, fields = {}, context = null) {
    if (!LEVELS.includes(level)) throw new TypeError('Unknown log level.');
    if (LEVELS.indexOf(level) < threshold) return false;
    if (typeof message !== 'string' || !message.trim()) throw new TypeError('Log message is required.');
    const timestamp = new Date(clock());
    if (!Number.isFinite(timestamp.getTime())) throw new TypeError('Log clock returned an invalid timestamp.');
    let normalizedContext = null;
    if (context != null) {
      normalizedContext = createRequestContext(context);
      if (normalizedContext.service !== serviceName) throw new TypeError('Request context service does not match logger service.');
    }
    const record = { timestamp: timestamp.toISOString(), level, service: serviceName, message: boundedString(message.trim(), 240),
      ...(normalizedContext ? { requestId: normalizedContext.requestId, traceId: normalizedContext.traceId } : {}), fields: sanitize(fields) };
    try { const result = sink(Object.freeze(record)); if (result && typeof result.then === 'function') result.catch(() => {}); } catch { /* telemetry must not break the product request path */ }
    return true;
  }
  return Object.freeze(Object.fromEntries(LEVELS.map(level => [level, (message, fields, context) => write(level, message, fields, context)])));
}
export function createMetricsRegistry({ maxMetrics = 100, maxSeries = 1000 } = {}) {
  if (!Number.isSafeInteger(maxMetrics) || maxMetrics < 1 || maxMetrics > 1000) throw new RangeError('Invalid metric limit.');
  if (!Number.isSafeInteger(maxSeries) || maxSeries < 1 || maxSeries > 10000) throw new RangeError('Invalid metric-series limit.');
  const definitions = new Map(), series = new Map();
  function getSeries(name, type, labels) {
    validName(name, 'Metric name');
    const currentType = definitions.get(name);
    if (currentType && currentType !== type) throw new TypeError('Metric ' + name + ' is already registered as ' + currentType + '.');
    if (!currentType) { if (definitions.size >= maxMetrics) throw new RangeError('Metric cardinality limit reached.'); definitions.set(name, type); }
    const normalized = normalizeLabels(labels), key = name + '|' + JSON.stringify(normalized);
    let item = series.get(key);
    if (!item) {
      if (series.size >= maxSeries) throw new RangeError('Metric series cardinality limit reached.');
      item = { name, type, labels: normalized, value: type === 'counter' ? 0 : null, count: 0, sum: 0, buckets: null, bucketCounts: null };
      series.set(key, item);
    }
    return item;
  }
  return Object.freeze({
    increment(name, amount = 1, labels = {}) {
      if (!Number.isSafeInteger(amount) || amount <= 0) throw new RangeError('Counter increments must be positive safe integers.');
      const item = getSeries(name, 'counter', labels); item.value += amount;
      if (!Number.isSafeInteger(item.value)) throw new RangeError('Counter value overflow.');
      return item.value;
    },
    gauge(name, value, labels = {}) {
      if (!Number.isFinite(value)) throw new TypeError('Gauge value must be finite.');
      const item = getSeries(name, 'gauge', labels); item.value = value; return item.value;
    },
    observe(name, value, buckets = [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5], labels = {}) {
      if (!Number.isFinite(value) || value < 0) throw new RangeError('Observation must be a non-negative finite number.');
      if (!Array.isArray(buckets) || !buckets.length || buckets.length > 20 || buckets.some((v, i) => !Number.isFinite(v) || v < 0 || (i > 0 && v <= buckets[i - 1]))) throw new TypeError('Histogram buckets must be strictly increasing finite values.');
      const item = getSeries(name, 'histogram', labels);
      if (item.buckets && JSON.stringify(item.buckets) !== JSON.stringify(buckets)) throw new TypeError('Histogram bucket definitions must remain stable.');
      item.buckets ??= [...buckets]; item.bucketCounts ??= buckets.map(() => 0);
      item.bucketCounts = item.bucketCounts.map((count, index) => count + (value <= buckets[index] ? 1 : 0));
      item.count += 1; item.sum += value;
      if (!Number.isSafeInteger(item.count) || !Number.isFinite(item.sum)) throw new RangeError('Histogram aggregate overflow.');
      item.value = value; return Object.freeze({ count: item.count, sum: item.sum });
    },
    snapshot() {
      return Object.freeze([...series.values()].map(item => Object.freeze({ name: item.name, type: item.type, labels: item.labels,
        ...(item.type === 'histogram' ? { count: item.count, sum: item.sum, buckets: Object.freeze([...item.buckets]), bucketCounts: Object.freeze([...item.bucketCounts]) } : { value: item.value }) })));
    }
  });
}
export async function runHealthChecks({ checks, mode = 'readiness' } = {}) {
  if (!['liveness', 'readiness'].includes(mode)) throw new TypeError('Health mode must be liveness or readiness.');
  if (!Array.isArray(checks) || checks.length === 0 || checks.length > 50) throw new RangeError('One to fifty health checks are required.');
  const names = new Set();
  const results = await Promise.all(checks.map(async check => {
    const name = validName(check?.name, 'Health check');
    if (names.has(name)) throw new TypeError('Duplicate health check: ' + name);
    names.add(name);
    if (typeof check.run !== 'function') throw new TypeError('Health check ' + name + ' has no runner.');
    try { const result = await check.run(); return Object.freeze({ name, required: check.required !== false, status: result === true ? 'ok' : 'failed' }); }
    catch { return Object.freeze({ name, required: check.required !== false, status: 'failed' }); }
  }));
  const ready = results.every(result => !result.required || result.status === 'ok');
  return Object.freeze({ mode, status: ready ? 'ok' : 'not_ready', checks: Object.freeze(results) });
}
