import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createPlanCatalog,
  resolvePlanEntitlements,
  assertUsageWithinLimit,
  createInMemoryBillingRepositories,
  recordUsage,
  reconcileBillingWebhook
} from '../prototype/billing-domain.mjs';

const catalog = () => createPlanCatalog([
  { id: 'free', name: 'Free', entitlements: { projects: 2, export_minutes: 10, captions: true, voice: false } },
  { id: 'creator', name: 'Creator', entitlements: { projects: 20, export_minutes: 300, captions: true, voice: true } }
]);

test('plan catalog validates unique ids, free fallback and typed entitlements', () => {
  assert.equal(catalog().get('creator').entitlements.voice, true);
  assert.throws(() => createPlanCatalog([{ id: 'free', entitlements: {} }, { id: 'free', entitlements: {} }]), /unique/i);
  assert.throws(() => createPlanCatalog([{ id: 'paid', entitlements: {} }]), /free plan/i);
  assert.throws(() => createPlanCatalog([{ id: 'free', entitlements: { projects: -1 } }]), /non-negative/i);
});

test('entitlements resolve to free plan unless subscription is active or trialing', () => {
  const plans = catalog();
  assert.equal(resolvePlanEntitlements({ catalog: plans, planId: 'creator', subscriptionStatus: 'active' }).planId, 'creator');
  assert.equal(resolvePlanEntitlements({ catalog: plans, planId: 'creator', subscriptionStatus: 'trialing' }).planId, 'creator');
  for (const status of ['past_due', 'paused', 'canceled', 'incomplete']) {
    assert.equal(resolvePlanEntitlements({ catalog: plans, planId: 'creator', subscriptionStatus: status }).planId, 'free');
  }
  assert.throws(() => resolvePlanEntitlements({ catalog: plans, planId: 'missing', subscriptionStatus: 'active' }), /unknown plan/i);
});

test('usage limit checks reject invalid arithmetic and enforce exact boundary', () => {
  assert.equal(assertUsageWithinLimit({ limit: 10, current: 8, requested: 2 }), 10);
  assert.throws(() => assertUsageWithinLimit({ limit: 10, current: 9, requested: 2 }), error => error.code === 'USAGE_LIMIT_EXCEEDED');
  assert.throws(() => assertUsageWithinLimit({ limit: 10, current: -1 }), /non-negative/i);
  assert.throws(() => assertUsageWithinLimit({ limit: Number.MAX_SAFE_INTEGER, current: Number.MAX_SAFE_INTEGER, requested: 1 }), /safe integer range/i);
});

test('usage ledger is tenant-scoped, period-scoped and idempotent', async () => {
  const repository = createInMemoryBillingRepositories();
  const base = { repository, tenantId: 'tenant-a', metric: 'export_minutes', quantity: 5, periodStart: '2026-12-01T00:00:00.000Z', idempotencyKey: 'render-1' };
  const first = await recordUsage(base);
  const duplicate = await recordUsage(base);
  assert.equal(first.applied, true);
  assert.equal(duplicate.applied, false);
  assert.equal(duplicate.total, 5);
  await recordUsage({ ...base, idempotencyKey: 'render-2', tenantId: 'tenant-b' });
  assert.equal(await repository.sumUsage({ tenantId: 'tenant-a', metric: 'export_minutes', periodStart: '2026-12-01T00:00:00.000Z' }), 5);
  assert.equal(await repository.sumUsage({ tenantId: 'tenant-b', metric: 'export_minutes', periodStart: '2026-12-01T00:00:00.000Z' }), 5);
  await assert.rejects(recordUsage({ ...base, quantity: 0 }), /positive safe integer/i);
});

test('webhook reconciliation verifies raw-body signature before parsing or mutation', async () => {
  const repository = createInMemoryBillingRepositories();
  const plans = catalog();
  const resolveBillingIdentity = async ({ customerId, priceId }) => ({ tenantId: 'tenant-1', planId: priceId === 'price-creator' && customerId === 'cust-1' ? 'creator' : 'free' });
  const rawBody = JSON.stringify({ id: 'evt-1', type: 'subscription.updated', createdAt: '2026-12-03T10:00:00.000Z',
    subscription: { id: 'sub-1', customerId: 'cust-1', priceId: 'price-creator', status: 'active' } });
  await assert.rejects(reconcileBillingWebhook({
    rawBody, signature: 'bad', verifySignature: async () => false, resolveBillingIdentity, catalog: plans, repository
  }), error => error.code === 'INVALID_WEBHOOK_SIGNATURE');
  assert.equal(await repository.getSubscription('sub-1'), null);
  const result = await reconcileBillingWebhook({
    rawBody, signature: 'valid', verifySignature: async ({ rawBody: body, signature }) => body === rawBody && signature === 'valid', resolveBillingIdentity, catalog: plans, repository
  });
  assert.equal(result.status, 'applied');
  assert.equal(result.subscription.tenantId, 'tenant-1');
});

test('webhook events are idempotent and older events cannot overwrite newer state', async () => {
  const repository = createInMemoryBillingRepositories();
  const plans = catalog();
  const resolveBillingIdentity = async () => ({ tenantId: 'tenant-2', planId: 'creator' });
  const makeBody = (id, createdAt, status) => JSON.stringify({
    id, type: 'subscription.updated', createdAt,
    subscription: { id: 'sub-2', customerId: 'cust-2', priceId: 'price-creator', status }
  });
  const verifySignature = async () => true;
  const apply = (rawBody) => reconcileBillingWebhook({ rawBody, signature: 'ok', verifySignature, resolveBillingIdentity, catalog: plans, repository });
  assert.equal((await apply(makeBody('evt-new', '2026-12-03T12:00:00.000Z', 'active'))).status, 'applied');
  assert.equal((await apply(makeBody('evt-new', '2026-12-03T12:00:00.000Z', 'active'))).status, 'duplicate');
  assert.equal((await apply(makeBody('evt-old', '2026-12-03T11:00:00.000Z', 'past_due'))).status, 'stale');
  assert.equal((await repository.getSubscription('sub-2')).status, 'active');
});

test('deleted subscription events map to canceled without trusting a payload status', async () => {
  const repository = createInMemoryBillingRepositories();
  const rawBody = JSON.stringify({ id: 'evt-del', type: 'subscription.deleted', createdAt: '2026-12-03T13:00:00.000Z',
    subscription: { id: 'sub-3', customerId: 'cust-3', priceId: 'price-creator', status: 'active' } });
  const result = await reconcileBillingWebhook({ rawBody, signature: 'ok', verifySignature: async () => true, resolveBillingIdentity: async () => ({ tenantId: 'tenant-3', planId: 'creator' }), catalog: catalog(), repository });
  assert.equal(result.subscription.status, 'canceled');
});

test('webhook schema rejects unsupported event types and malformed subscription data', async () => {
  const repository = createInMemoryBillingRepositories();
  const run = rawBody => reconcileBillingWebhook({ rawBody, signature: 'ok', verifySignature: async () => true, resolveBillingIdentity: async () => ({ tenantId: 'tenant-4', planId: 'creator' }), catalog: catalog(), repository });
  await assert.rejects(run(JSON.stringify({ id: 'evt-x', type: 'invoice.paid', createdAt: '2026-12-03T00:00:00.000Z', subscription: {} })), /unsupported/i);
  await assert.rejects(run(JSON.stringify({ id: 'evt-y', type: 'subscription.updated', createdAt: 'bad', subscription: {} })), /valid ISO/i);
});

test('webhook identity is mapped from provider customer and price instead of trusting payload tenant or plan', async () => {
  const repository = createInMemoryBillingRepositories();
  const rawBody = JSON.stringify({ id: 'evt-map', type: 'subscription.updated', createdAt: '2026-12-03T14:00:00.000Z',
    subscription: { id: 'sub-map', customerId: 'cust-map', priceId: 'price-map', tenantId: 'attacker-tenant', planId: 'attacker-plan', status: 'active' } });
  const result = await reconcileBillingWebhook({
    rawBody, signature: 'ok', verifySignature: async () => true, catalog: catalog(),
    resolveBillingIdentity: async ({ customerId, priceId }) => {
      assert.equal(customerId, 'cust-map');
      assert.equal(priceId, 'price-map');
      return { tenantId: 'trusted-tenant', planId: 'creator' };
    },
    repository
  });
  assert.equal(result.subscription.tenantId, 'trusted-tenant');
  assert.equal(result.subscription.planId, 'creator');
});

test('webhook rejects an unknown internally mapped plan before repository mutation', async () => {
  const repository = createInMemoryBillingRepositories();
  const rawBody = JSON.stringify({ id: 'evt-plan', type: 'subscription.updated', createdAt: '2026-12-03T15:00:00.000Z',
    subscription: { id: 'sub-plan', customerId: 'cust-plan', priceId: 'price-unknown', status: 'active' } });
  await assert.rejects(reconcileBillingWebhook({
    rawBody, signature: 'ok', verifySignature: async () => true, catalog: catalog(),
    resolveBillingIdentity: async () => ({ tenantId: 'tenant-plan', planId: 'missing' }), repository
  }), /mapped billing plan does not exist/i);
  assert.equal(await repository.getSubscription('sub-plan'), null);
});
