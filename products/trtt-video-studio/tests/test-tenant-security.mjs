import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveVerifiedTenantPrincipal,
  authorizeTenantAction,
  assertTenantAction,
  createTenantScopedObjectKey,
  assertTenantQuota
} from '../prototype/tenant-security.mjs';

const identity = { verified: true, issuer: 'https://identity.example.test', subject: 'user-1' };
const membership = (role = 'editor', status = 'active') => ({
  issuer: 'https://identity.example.test', subject: 'user-1', tenantId: 'tenant-a', role, status
});
const repoFor = value => ({ async getMembership() { return value; } });
const resource = { id: 'project-1', tenantId: 'tenant-a' };
const principal = (role = 'editor', tenantId = 'tenant-a') => ({
  issuer: 'https://identity.example.test', subject: 'user-1', tenantId, role
});

test('principal resolution requires verified identity and active server-side membership', async () => {
  await assert.rejects(resolveVerifiedTenantPrincipal({ verifiedIdentity: { ...identity, verified: false }, tenantId: 'tenant-a', membershipRepository: repoFor(membership()) }), error => error.code === 'UNAUTHENTICATED');
  await assert.rejects(resolveVerifiedTenantPrincipal({ verifiedIdentity: identity, tenantId: 'tenant-a', membershipRepository: repoFor(null) }), error => error.code === 'TENANT_MEMBERSHIP_REQUIRED');
  await assert.rejects(resolveVerifiedTenantPrincipal({ verifiedIdentity: identity, tenantId: 'tenant-a', membershipRepository: repoFor(membership('editor', 'suspended')) }), error => error.code === 'TENANT_MEMBERSHIP_REQUIRED');
  const resolved = await resolveVerifiedTenantPrincipal({ verifiedIdentity: identity, tenantId: 'tenant-a', membershipRepository: repoFor(membership('editor')) });
  assert.deepEqual(resolved, { verified: true, issuer: 'https://identity.example.test', subject: 'user-1', tenantId: 'tenant-a', role: 'editor' });
});

test('principal resolution rejects mismatched or invalid membership identity', async () => {
  await assert.rejects(resolveVerifiedTenantPrincipal({ verifiedIdentity: identity, tenantId: 'tenant-a', membershipRepository: repoFor({ ...membership(), subject: 'other-user' }) }), error => error.code === 'MEMBERSHIP_IDENTITY_MISMATCH');
  await assert.rejects(resolveVerifiedTenantPrincipal({ verifiedIdentity: identity, tenantId: 'tenant-a', membershipRepository: repoFor(membership('superuser')) }), error => error.code === 'INVALID_MEMBERSHIP_ROLE');
});

test('cross-tenant access is denied before role authorization', () => {
  assert.throws(() => authorizeTenantAction({ principal: principal('owner'), resource: { id: 'project-x', tenantId: 'tenant-b' }, action: 'project:read' }), error => error.code === 'TENANT_ISOLATION_VIOLATION');
});

test('authorization denies missing principal, missing resource and malformed tenant identity', () => {
  assert.throws(() => authorizeTenantAction({ principal: null, resource, action: 'project:read' }), error => error.code === 'UNAUTHENTICATED');
  assert.throws(() => authorizeTenantAction({ principal: principal(), resource: null, action: 'project:read' }), error => error.code === 'RESOURCE_CONTEXT_REQUIRED');
  assert.throws(() => authorizeTenantAction({ principal: principal('owner', 'tenant/a'), resource, action: 'project:read' }), /opaque identifier/i);
});

test('role matrix grants editor project editing but denies destructive and billing actions', () => {
  assert.equal(assertTenantAction({ principal: principal('editor'), resource, action: 'project:update' }), true);
  for (const action of ['project:delete', 'media:delete', 'billing:read', 'billing:manage', 'members:manage', 'tenant:settings']) {
    assert.throws(() => authorizeTenantAction({ principal: principal('editor'), resource, action }), error => error.code === 'ROLE_FORBIDDEN');
  }
});

test('viewer is read-only and owner has explicitly defined billing management access', () => {
  assert.equal(authorizeTenantAction({ principal: principal('viewer'), resource, action: 'project:read' }).allowed, true);
  assert.throws(() => authorizeTenantAction({ principal: principal('viewer'), resource, action: 'project:update' }), error => error.code === 'ROLE_FORBIDDEN');
  assert.equal(authorizeTenantAction({ principal: principal('owner'), resource, action: 'billing:manage' }).allowed, true);
});

test('unknown permissions fail closed', () => {
  assert.throws(() => authorizeTenantAction({ principal: principal('owner'), resource, action: 'root:everything' }), error => error.code === 'UNKNOWN_ACTION');
});

test('tenant-scoped object keys require opaque path-safe identifiers', () => {
  assert.equal(createTenantScopedObjectKey({ tenantId: 'tenant-a', projectId: 'project-1', objectId: 'asset-1' }), 'tenant-a/project-1/asset-1');
  for (const bad of ['../tenant', 'tenant/a', '/tenant', 'tenant\\x', '']) {
    assert.throws(() => createTenantScopedObjectKey({ tenantId: bad, projectId: 'project-1', objectId: 'asset-1' }));
  }
});

test('tenant quota checks enforce boundaries and reject overflow', () => {
  assert.equal(assertTenantQuota({ limit: 10, current: 8, requested: 2 }), 10);
  assert.throws(() => assertTenantQuota({ limit: 10, current: 10, requested: 1 }), error => error.code === 'TENANT_QUOTA_EXCEEDED');
  assert.throws(() => assertTenantQuota({ limit: Number.MAX_SAFE_INTEGER, current: Number.MAX_SAFE_INTEGER, requested: 1 }), /safe integer range/i);
});

test('tenant quota rejects negative, fractional and non-numeric inputs', () => {
  for (const current of [-1, 1.5, '2', NaN]) assert.throws(() => assertTenantQuota({ limit: 10, current }));
});

test('identity issuer must be an HTTPS URL before tenant membership lookup', async () => {
  let lookups = 0;
  const membershipRepository = { async getMembership() { lookups += 1; return membership(); } };
  await assert.rejects(resolveVerifiedTenantPrincipal({
    verifiedIdentity: { ...identity, issuer: 'http://identity.example.test' },
    tenantId: 'tenant-a', membershipRepository
  }), error => error.code === 'INVALID_IDENTITY_ISSUER');
  assert.equal(lookups, 0);
});
