/**
 * Fail-closed authorization primitives for a future server-side Video Studio API.
 * This module does not authenticate users or provide a production identity provider.
 */
export const TENANT_ROLES = Object.freeze(['owner', 'admin', 'editor', 'viewer']);

export const TENANT_PERMISSIONS = Object.freeze({
  'project:read': Object.freeze(['owner', 'admin', 'editor', 'viewer']),
  'project:create': Object.freeze(['owner', 'admin', 'editor']),
  'project:update': Object.freeze(['owner', 'admin', 'editor']),
  'project:delete': Object.freeze(['owner', 'admin']),
  'media:read': Object.freeze(['owner', 'admin', 'editor', 'viewer']),
  'media:write': Object.freeze(['owner', 'admin', 'editor']),
  'media:delete': Object.freeze(['owner', 'admin']),
  'render:create': Object.freeze(['owner', 'admin', 'editor']),
  'render:cancel': Object.freeze(['owner', 'admin', 'editor']),
  'billing:read': Object.freeze(['owner', 'admin']),
  'billing:manage': Object.freeze(['owner']),
  'members:read': Object.freeze(['owner', 'admin']),
  'members:manage': Object.freeze(['owner', 'admin']),
  'tenant:settings': Object.freeze(['owner'])
});

const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;
const ROLE_SET = new Set(TENANT_ROLES);

function requiredId(value, label) {
  if (typeof value !== 'string' || !ID.test(value)) throw new TypeError(label + ' must be a valid opaque identifier.');
  return value;
}

function deny(message, code = 'ACCESS_DENIED') {
  const error = new Error(message);
  error.name = 'AuthorizationError';
  error.code = code;
  return error;
}

export async function resolveVerifiedTenantPrincipal({ verifiedIdentity, tenantId, membershipRepository }) {
  if (!verifiedIdentity || verifiedIdentity.verified !== true) {
    throw deny('A verified identity from the configured authentication adapter is required.', 'UNAUTHENTICATED');
  }
  const issuer = verifiedIdentity.issuer;
  if (typeof issuer !== 'string' || issuer.length > 512) {
    throw deny('Verified identity issuer is invalid.', 'INVALID_IDENTITY_ISSUER');
  }
  let issuerUrl;
  try {
    issuerUrl = new URL(issuer);
  } catch {
    throw deny('Verified identity issuer must be an HTTPS URL.', 'INVALID_IDENTITY_ISSUER');
  }
  if (issuerUrl.protocol !== 'https:' || issuerUrl.username || issuerUrl.password) {
    throw deny('Verified identity issuer must be an HTTPS URL.', 'INVALID_IDENTITY_ISSUER');
  }
  const subject = requiredId(verifiedIdentity.subject, 'Identity subject');
  const tenant = requiredId(tenantId, 'Tenant id');
  if (!membershipRepository || typeof membershipRepository.getMembership !== 'function') {
    throw new TypeError('A trusted membership repository is required.');
  }
  const membership = await membershipRepository.getMembership({ issuer, subject, tenantId: tenant });
  if (!membership || membership.status !== 'active') {
    throw deny('No active membership exists for this tenant.', 'TENANT_MEMBERSHIP_REQUIRED');
  }
  if (!ROLE_SET.has(membership.role)) throw deny('Membership role is invalid.', 'INVALID_MEMBERSHIP_ROLE');
  if (membership.tenantId !== tenant || membership.subject !== subject || membership.issuer !== issuer) {
    throw deny('Membership identity does not match the verified principal.', 'MEMBERSHIP_IDENTITY_MISMATCH');
  }
  return Object.freeze({ verified: true, issuer, subject, tenantId: tenant, role: membership.role });
}

export function authorizeTenantAction({ principal, resource, action }) {
  if (!principal || typeof principal !== 'object') throw deny('Authenticated tenant principal required.', 'UNAUTHENTICATED');
  const subject = requiredId(principal.subject, 'Principal subject');
  const tenantId = requiredId(principal.tenantId, 'Principal tenant id');
  if (!ROLE_SET.has(principal.role)) throw deny('Unknown or missing tenant role.', 'INVALID_MEMBERSHIP_ROLE');
  if (!resource || typeof resource !== 'object') throw deny('Tenant-owned resource context required.', 'RESOURCE_CONTEXT_REQUIRED');
  const resourceTenantId = requiredId(resource.tenantId, 'Resource tenant id');
  requiredId(resource.id, 'Resource id');
  if (resourceTenantId !== tenantId) throw deny('Cross-tenant resource access is forbidden.', 'TENANT_ISOLATION_VIOLATION');
  const allowedRoles = TENANT_PERMISSIONS[action];
  if (!allowedRoles) throw deny('Unknown action is denied by default.', 'UNKNOWN_ACTION');
  if (!allowedRoles.includes(principal.role)) throw deny('Role is not permitted to perform this action.', 'ROLE_FORBIDDEN');
  return Object.freeze({ allowed: true, subject, tenantId, resourceId: resource.id, action });
}

export function assertTenantAction(context) {
  authorizeTenantAction(context);
  return true;
}

export function createTenantScopedObjectKey({ tenantId, projectId, objectId }) {
  const tenant = requiredId(tenantId, 'Tenant id');
  const project = requiredId(projectId, 'Project id');
  const object = requiredId(objectId, 'Object id');
  return tenant + '/' + project + '/' + object;
}

export function assertTenantQuota({ limit, current, requested = 1 }) {
  for (const [value, label] of [[limit, 'limit'], [current, 'current'], [requested, 'requested']]) {
    if (!Number.isSafeInteger(value) || value < 0) throw new RangeError(label + ' quota value must be a non-negative safe integer.');
  }
  if (current + requested > Number.MAX_SAFE_INTEGER) throw new RangeError('Quota arithmetic exceeds the safe integer range.');
  if (current + requested > limit) {
    const error = new Error('Tenant quota exceeded.');
    error.name = 'TenantQuotaError';
    error.code = 'TENANT_QUOTA_EXCEEDED';
    error.details = Object.freeze({ limit, current, requested });
    throw error;
  }
  return current + requested;
}
