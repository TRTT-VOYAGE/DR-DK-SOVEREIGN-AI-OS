export const BILLING_SUBSCRIPTION_STATUSES = Object.freeze([
  'trialing', 'active', 'past_due', 'paused', 'canceled', 'incomplete'
]);

const ACTIVE_STATUSES = new Set(['trialing', 'active']);
const ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/;
const ENTITLEMENT_PATTERN = /^[a-z][a-z0-9_.-]{0,63}$/;

function requiredString(value, label, max = 128) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    throw new TypeError(label + ' must be a non-empty string of at most ' + max + ' characters.');
  }
  return value.trim();
}

function validIsoDate(value, label) {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) {
    throw new TypeError(label + ' must be a valid ISO date string.');
  }
  return new Date(value).toISOString();
}

function clone(value) {
  return structuredClone(value);
}

export function createPlanCatalog(plans, { freePlanId = 'free' } = {}) {
  if (!Array.isArray(plans) || plans.length < 1 || plans.length > 100) {
    throw new RangeError('Plan catalog must contain between 1 and 100 plans.');
  }
  const normalized = new Map();
  for (const plan of plans) {
    const id = requiredString(plan?.id, 'Plan id');
    if (!ID_PATTERN.test(id) || normalized.has(id)) throw new TypeError('Plan ids must be valid and unique.');
    if (!plan.entitlements || typeof plan.entitlements !== 'object' || Array.isArray(plan.entitlements)) {
      throw new TypeError('Plan ' + id + ' must define an entitlement object.');
    }
    const entitlements = {};
    for (const [key, value] of Object.entries(plan.entitlements)) {
      if (!ENTITLEMENT_PATTERN.test(key)) throw new TypeError('Invalid entitlement key: ' + key);
      if (typeof value !== 'boolean' && (!Number.isSafeInteger(value) || value < 0)) {
        throw new TypeError('Entitlement values must be booleans or non-negative safe integers.');
      }
      entitlements[key] = value;
    }
    normalized.set(id, Object.freeze({ id, name: requiredString(plan.name ?? id, 'Plan name', 80), entitlements: Object.freeze(entitlements) }));
  }
  if (!normalized.has(freePlanId)) throw new RangeError('The configured free plan does not exist.');
  return Object.freeze({
    freePlanId,
    get(planId) { return normalized.get(planId) ?? null; },
    list() { return [...normalized.values()].map(clone); }
  });
}

export function resolvePlanEntitlements({ catalog, planId, subscriptionStatus }) {
  if (!catalog || typeof catalog.get !== 'function') throw new TypeError('A validated plan catalog is required.');
  if (!BILLING_SUBSCRIPTION_STATUSES.includes(subscriptionStatus)) {
    throw new RangeError('Unsupported subscription status.');
  }
  const effectivePlanId = ACTIVE_STATUSES.has(subscriptionStatus) ? planId : catalog.freePlanId;
  const plan = catalog.get(effectivePlanId);
  if (!plan) throw new RangeError('Unknown plan: ' + effectivePlanId);
  return Object.freeze({ planId: plan.id, entitlements: clone(plan.entitlements) });
}

export function assertUsageWithinLimit({ limit, current, requested = 1 }) {
  for (const [value, label] of [[limit, 'limit'], [current, 'current usage'], [requested, 'requested usage']]) {
    if (!Number.isSafeInteger(value) || value < 0) throw new RangeError(label + ' must be a non-negative safe integer.');
  }
  if (current + requested > Number.MAX_SAFE_INTEGER) throw new RangeError('Usage arithmetic exceeds the safe integer range.');
  if (current + requested > limit) {
    const error = new Error('Usage limit exceeded.');
    error.code = 'USAGE_LIMIT_EXCEEDED';
    error.details = { limit, current, requested };
    throw error;
  }
  return current + requested;
}

export function createInMemoryBillingRepositories() {
  const usage = new Map();
  const subscriptions = new Map();
  const processedEvents = new Set();

  return Object.freeze({
    async recordUsageOnce(record) {
      const key = record.tenantId + '|' + record.periodStart + '|' + record.metric + '|' + record.idempotencyKey;
      if (usage.has(key)) return { applied: false, record: clone(usage.get(key)) };
      usage.set(key, clone(record));
      return { applied: true, record: clone(record) };
    },
    async sumUsage({ tenantId, periodStart, metric }) {
      let total = 0;
      for (const record of usage.values()) {
        if (record.tenantId === tenantId && record.periodStart === periodStart && record.metric === metric) {
          total += record.quantity;
        }
      }
      return total;
    },
    async getSubscription(subscriptionId) {
      const value = subscriptions.get(subscriptionId);
      return value ? clone(value) : null;
    },
    async applyBillingEventOnce(event) {
      if (processedEvents.has(event.id)) return { status: 'duplicate' };
      const previous = subscriptions.get(event.subscription.id);
      if (previous && Date.parse(previous.updatedAt) >= Date.parse(event.createdAt)) {
        processedEvents.add(event.id);
        return { status: 'stale' };
      }
      subscriptions.set(event.subscription.id, clone({
        ...event.subscription,
        updatedAt: event.createdAt,
        lastEventId: event.id
      }));
      processedEvents.add(event.id);
      return { status: 'applied', subscription: clone(subscriptions.get(event.subscription.id)) };
    }
  });
}

export async function recordUsage({ repository, tenantId, metric, quantity = 1, periodStart, idempotencyKey }) {
  if (!repository || typeof repository.recordUsageOnce !== 'function' || typeof repository.sumUsage !== 'function') {
    throw new TypeError('A usage repository is required.');
  }
  requiredString(tenantId, 'Tenant id');
  requiredString(metric, 'Usage metric', 64);
  requiredString(idempotencyKey, 'Idempotency key');
  const normalizedPeriod = validIsoDate(periodStart, 'Usage period start');
  if (!Number.isSafeInteger(quantity) || quantity < 1) throw new RangeError('Usage quantity must be a positive safe integer.');
  const result = await repository.recordUsageOnce({
    tenantId, metric, quantity, periodStart: normalizedPeriod, idempotencyKey
  });
  const total = await repository.sumUsage({ tenantId, metric, periodStart: normalizedPeriod });
  return Object.freeze({ ...result, total });
}

async function normalizeWebhookEvent(event, { resolveBillingIdentity, catalog }) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) throw new TypeError('Webhook payload must be an object.');
  const id = requiredString(event.id, 'Webhook event id');
  if (!ID_PATTERN.test(id)) throw new TypeError('Webhook event id is invalid.');
  const type = requiredString(event.type, 'Webhook event type', 64);
  if (!['subscription.created', 'subscription.updated', 'subscription.deleted'].includes(type)) {
    throw new RangeError('Unsupported billing webhook event type.');
  }
  const createdAt = validIsoDate(event.createdAt, 'Webhook event createdAt');
  const input = event.subscription;
  if (!input || typeof input !== 'object') throw new TypeError('Webhook subscription data is required.');
  const status = type === 'subscription.deleted' ? 'canceled' : input.status;
  if (!BILLING_SUBSCRIPTION_STATUSES.includes(status)) throw new RangeError('Webhook subscription status is invalid.');
  const subscriptionId = requiredString(input.id, 'Subscription id');
  const customerId = requiredString(input.customerId, 'Provider customer id');
  const priceId = requiredString(input.priceId, 'Provider price id');
  const identity = await resolveBillingIdentity({ customerId, priceId, subscriptionId });
  if (!identity || typeof identity !== 'object') throw new TypeError('Billing identity mapping did not return a tenant and plan.');
  const tenantId = requiredString(identity.tenantId, 'Mapped tenant id');
  const planId = requiredString(identity.planId, 'Mapped internal plan id');
  if (!catalog.get(planId)) throw new RangeError('Mapped billing plan does not exist: ' + planId);
  const subscription = { id: subscriptionId, tenantId, planId, status };
  return Object.freeze({ id: requiredString(event.id, 'Webhook event id'), type, createdAt, subscription: Object.freeze(subscription) });
}

export async function reconcileBillingWebhook({ rawBody, signature, verifySignature, resolveBillingIdentity, catalog, repository }) {
  if (!(typeof rawBody === 'string' || rawBody instanceof Uint8Array)) throw new TypeError('Raw webhook body is required.');
  requiredString(signature, 'Webhook signature', 2048);
  if (typeof verifySignature !== 'function') throw new TypeError('A provider-specific signature verifier is required.');
  if (typeof resolveBillingIdentity !== 'function') throw new TypeError('A trusted provider-customer and price mapping is required.');
  if (!catalog || typeof catalog.get !== 'function') throw new TypeError('A validated plan catalog is required.');
  if (!repository || typeof repository.applyBillingEventOnce !== 'function') {
    throw new TypeError('An atomic billing-event repository is required.');
  }
  const verified = await verifySignature({ rawBody, signature });
  if (verified !== true) {
    const error = new Error('Billing webhook signature verification failed.');
    error.code = 'INVALID_WEBHOOK_SIGNATURE';
    throw error;
  }
  let parsed;
  try {
    parsed = JSON.parse(typeof rawBody === 'string' ? rawBody : new TextDecoder().decode(rawBody));
  } catch {
    throw new TypeError('Billing webhook body must contain valid JSON.');
  }
  const event = await normalizeWebhookEvent(parsed, { resolveBillingIdentity, catalog });
  return repository.applyBillingEventOnce(event);
}
