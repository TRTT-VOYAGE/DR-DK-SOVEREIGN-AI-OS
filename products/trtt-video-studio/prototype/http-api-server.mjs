import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { resolveVerifiedTenantPrincipal, authorizeTenantAction } from './tenant-security.mjs';

const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;
const REQUEST_ID = /^[A-Za-z0-9._:-]{1,128}$/;
const BEARER = /^Bearer [A-Za-z0-9._~+/-]+=*$/i;
const DEFAULT_BODY_LIMIT = 1024 * 1024;
const JSON_TYPE = /^application\/json(?:\s*;|$)/i;

function httpError(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

function safeId(value, label) {
  if (typeof value !== 'string' || !ID.test(value)) throw httpError(400, 'INVALID_IDENTIFIER', label + ' is invalid.');
  return value;
}

function json(res, status, value, headers = {}) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'cross-origin-resource-policy': 'same-site',
    'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
    ...headers
  });
  res.end(body);
}

function requestId(req) {
  const candidate = req.headers['x-request-id'];
  return typeof candidate === 'string' && REQUEST_ID.test(candidate) ? candidate : randomUUID();
}

async function readJson(req, limit) {
  const type = req.headers['content-type'] ?? '';
  if (!JSON_TYPE.test(type)) throw httpError(415, 'JSON_REQUIRED', 'Content-Type application/json is required.');
  const declared = req.headers['content-length'];
  if (declared !== undefined && (!/^\d+$/.test(declared) || Number(declared) > limit)) {
    throw httpError(413, 'BODY_TOO_LARGE', 'Request body exceeds the configured limit.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw httpError(413, 'BODY_TOO_LARGE', 'Request body exceeds the configured limit.');
    chunks.push(chunk);
  }
  if (size === 0) throw httpError(400, 'EMPTY_BODY', 'A JSON request body is required.');
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Object required.');
    return value;
  } catch {
    throw httpError(400, 'INVALID_JSON', 'Request body must be a valid JSON object.');
  }
}

function normalizeOrigin(value) {
  let url;
  try { url = new URL(value); } catch { throw new TypeError('CORS origins must be absolute HTTP(S) origins.'); }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new TypeError('CORS entries must be bare HTTP(S) origins.');
  }
  if (url.protocol === 'http:' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
    throw new TypeError('Non-local CORS origins must use HTTPS.');
  }
  return url.origin;
}

function statusFor(error) {
  if (Number.isInteger(error?.status)) return error.status;
  if (error?.code === 'UNAUTHENTICATED') return 401;
  if (error?.name === 'AuthorizationError' || error?.code === 'UPLOAD_OWNER_REQUIRED') return 403;
  if (error?.name === 'ProjectConflictError' || error?.code === 'UPLOAD_NOT_ACTIVE' ||
      error?.code === 'UPLOAD_EXPIRED' || error?.code === 'MEDIA_INTEGRITY_MISMATCH' ||
      error?.code === 'ASSET_DELETE_PENDING') return 409;
  if (error?.code === 'UPLOAD_NOT_FOUND' || error?.code === 'ASSET_NOT_FOUND') return 404;
  if (error?.name === 'TypeError' || error?.name === 'RangeError') return 400;
  if (error?.name === 'ProjectConflictError') return 409;
  return 500;
}

function publicError(error, status) {
  return {
    error: {
      code: status < 500 ? (error.code ?? error.name ?? 'REQUEST_ERROR') : 'INTERNAL_ERROR',
      message: status < 500 ? error.message : 'An internal error occurred.'
    }
  };
}

function requireProjectService(service) {
  const methods = ['listForTenant', 'getForTenant', 'createForTenant', 'updateForTenant', 'deleteForTenant'];
  if (!service || methods.some(method => typeof service[method] !== 'function')) {
    throw new TypeError('A tenant-scoped project service implementing all project methods is required.');
  }
}

function requireMediaService(service) {
  const methods = ['beginUpload', 'createPartUrls', 'completeUpload', 'abortUpload',
    'listAssets', 'createDownloadUrl', 'deleteAsset'];
  if (!service || methods.some(method => typeof service[method] !== 'function')) {
    throw new TypeError('A tenant-scoped media-ingest service implementing all media methods is required.');
  }
}

export function createVideoStudioApiServer({
  authenticate,
  membershipRepository,
  projects,
  media,
  readiness = async () => ({ ready: true }),
  logger = { info() {}, error() {} },
  allowedOrigins = [],
  maxBodyBytes = DEFAULT_BODY_LIMIT,
  serverFactory = createServer
} = {}) {
  if (typeof authenticate !== 'function') throw new TypeError('A cryptographic authentication adapter is required.');
  if (!membershipRepository || typeof membershipRepository.getMembership !== 'function') throw new TypeError('A trusted membership repository is required.');
  requireProjectService(projects);
  if (media !== undefined) requireMediaService(media);
  if (typeof readiness !== 'function') throw new TypeError('Readiness must be a function.');
  if (!logger || typeof logger.info !== 'function' || typeof logger.error !== 'function') throw new TypeError('A structured logger is required.');
  if (!Number.isSafeInteger(maxBodyBytes) || maxBodyBytes < 1024 || maxBodyBytes > 10 * 1024 * 1024) throw new RangeError('maxBodyBytes must be between 1 KiB and 10 MiB.');
  const origins = new Set(allowedOrigins.map(normalizeOrigin));

  async function principalFor(req, tenantId) {
    if (typeof req.headers.authorization !== 'string' || !BEARER.test(req.headers.authorization)) {
      throw httpError(401, 'UNAUTHENTICATED', 'A bearer access token is required.');
    }
    let identity;
    try { identity = await authenticate(req); }
    catch { throw httpError(401, 'UNAUTHENTICATED', 'Authentication is required.'); }
    if (!identity || identity.verified !== true) throw httpError(401, 'UNAUTHENTICATED', 'Authentication is required.');
    return resolveVerifiedTenantPrincipal({ verifiedIdentity: identity, tenantId, membershipRepository });
  }

  async function route(req, res, rid) {
    const url = new URL(req.url ?? '/', 'http://api.invalid');
    if (url.pathname === '/health/live' && req.method === 'GET') return json(res, 200, { status: 'ok', requestId: rid });
    if (url.pathname === '/health/ready' && req.method === 'GET') {
      let result;
      try { result = await readiness(); } catch { result = { ready: false }; }
      const ready = result?.ready === true;
      return json(res, ready ? 200 : 503, { status: ready ? 'ready' : 'not_ready', requestId: rid });
    }
    const collection = url.pathname.match(/^\/v1\/tenants\/([^/]+)\/projects$/);
    const item = url.pathname.match(/^\/v1\/tenants\/([^/]+)\/projects\/([^/]+)$/);
    const mediaCollection = url.pathname.match(/^\/v1\/tenants\/([^/]+)\/projects\/([^/]+)\/media\/(uploads|assets)$/);
    const mediaParts = url.pathname.match(/^\/v1\/tenants\/([^/]+)\/projects\/([^/]+)\/media\/uploads\/([^/]+)\/parts$/);
    const mediaComplete = url.pathname.match(/^\/v1\/tenants\/([^/]+)\/projects\/([^/]+)\/media\/uploads\/([^/]+)\/complete$/);
    const mediaUpload = url.pathname.match(/^\/v1\/tenants\/([^/]+)\/projects\/([^/]+)\/media\/uploads\/([^/]+)$/);
    const mediaDownload = url.pathname.match(/^\/v1\/tenants\/([^/]+)\/projects\/([^/]+)\/media\/assets\/([^/]+)\/download$/);
    const mediaAsset = url.pathname.match(/^\/v1\/tenants\/([^/]+)\/projects\/([^/]+)\/media\/assets\/([^/]+)$/);
    const mediaMatch = mediaCollection ?? mediaParts ?? mediaComplete ?? mediaUpload ?? mediaDownload ?? mediaAsset;
    if (!collection && !item && !mediaMatch) throw httpError(404, 'NOT_FOUND', 'Route not found.');
    let tenantId;
    try { tenantId = safeId(decodeURIComponent((collection ?? item ?? mediaMatch)[1]), 'Tenant id'); }
    catch (error) { if (error.status) throw error; throw httpError(400, 'INVALID_IDENTIFIER', 'Tenant id is invalid.'); }
    const principal = await principalFor(req, tenantId);

    if (mediaMatch) {
      if (!media) throw httpError(503, 'MEDIA_UNAVAILABLE', 'Media service is not configured.');
      let projectId;
      try { projectId = safeId(decodeURIComponent(mediaMatch[2]), 'Project id'); }
      catch (error) { if (error.status) throw error; throw httpError(400, 'INVALID_IDENTIFIER', 'Project id is invalid.'); }
      const project = await projects.getForTenant({ tenantId, projectId, principal });
      if (!project) throw httpError(404, 'NOT_FOUND', 'Project not found.');
      if (project.tenantId !== tenantId || project.id !== projectId) throw new Error('Project service violated tenant-scoped lookup contract.');

      if (mediaCollection && mediaCollection[3] === 'uploads' && req.method === 'POST') {
        authorizeTenantAction({ principal, resource: project, action: 'media:write' });
        const body = await readJson(req, maxBodyBytes);
        if (!Object.keys(body).every(key => ['fileName','contentType','size','checksum'].includes(key))) throw httpError(400, 'INVALID_MEDIA_UPLOAD', 'Only fileName, contentType, size and checksum are accepted.');
        const created = await media.beginUpload({ principal, projectId, ...body });
        if (!created || created.tenantId !== tenantId || created.projectId !== projectId || typeof created.id !== 'string') throw new Error('Media service returned an invalid upload session.');
        return json(res, 201, { data: created, requestId: rid }, { location: '/v1/tenants/' + tenantId + '/projects/' + projectId + '/media/uploads/' + created.id });
      }
      if (mediaCollection && mediaCollection[3] === 'assets' && req.method === 'GET') {
        authorizeTenantAction({ principal, resource: project, action: 'media:read' });
        const limitValue = url.searchParams.get('limit');
        const limit = limitValue === null ? 50 : (/^\d+$/.test(limitValue) ? Number(limitValue) : NaN);
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw httpError(400, 'INVALID_MEDIA_PAGE', 'Media page limit must be between 1 and 100.');
        const records = await media.listAssets({ principal, projectId, limit, before: url.searchParams.get('before') ?? undefined });
        if (!Array.isArray(records) || records.some(record => record?.tenantId !== tenantId || record?.projectId !== projectId)) throw new Error('Media service returned an invalid tenant-scoped asset list.');
        return json(res, 200, { data: records, requestId: rid });
      }
      if (mediaParts && req.method === 'POST') {
        authorizeTenantAction({ principal, resource: project, action: 'media:write' });
        const body = await readJson(req, maxBodyBytes);
        if (Object.keys(body).length !== 1 || !Array.isArray(body.partNumbers)) throw httpError(400, 'INVALID_MEDIA_PARTS', 'partNumbers is required.');
        const uploadId = safeId(decodeURIComponent(mediaParts[3]), 'Upload id');
        const urls = await media.createPartUrls({ principal, uploadId, partNumbers: body.partNumbers });
        return json(res, 200, { data: urls, requestId: rid });
      }
      if (mediaComplete && req.method === 'POST') {
        authorizeTenantAction({ principal, resource: project, action: 'media:write' });
        const body = await readJson(req, maxBodyBytes);
        if (Object.keys(body).length !== 1 || !Array.isArray(body.parts)) throw httpError(400, 'INVALID_MEDIA_PARTS', 'parts is required.');
        const uploadId = safeId(decodeURIComponent(mediaComplete[3]), 'Upload id');
        const asset = await media.completeUpload({ principal, uploadId, parts: body.parts });
        return json(res, 200, { data: asset, requestId: rid });
      }
      if (mediaUpload && req.method === 'DELETE') {
        authorizeTenantAction({ principal, resource: project, action: 'media:write' });
        const uploadId = safeId(decodeURIComponent(mediaUpload[3]), 'Upload id');
        const aborted = await media.abortUpload({ principal, uploadId });
        return json(res, 200, { data: { id: uploadId, aborted: aborted === true }, requestId: rid });
      }
      if (mediaDownload && req.method === 'GET') {
        authorizeTenantAction({ principal, resource: project, action: 'media:read' });
        const assetId = safeId(decodeURIComponent(mediaDownload[3]), 'Asset id');
        const ttlValue = url.searchParams.get('expiresInSeconds');
        const expiresInSeconds = ttlValue === null ? 300 : (/^\d+$/.test(ttlValue) ? Number(ttlValue) : NaN);
        if (!Number.isSafeInteger(expiresInSeconds)) throw httpError(400, 'INVALID_MEDIA_URL_TTL', 'expiresInSeconds must be an integer.');
        const downloadUrl = await media.createDownloadUrl({ principal, assetId, expiresInSeconds });
        return json(res, 200, { data: { url: downloadUrl }, requestId: rid });
      }
      if (mediaAsset && req.method === 'DELETE') {
        authorizeTenantAction({ principal, resource: project, action: 'media:delete' });
        const assetId = safeId(decodeURIComponent(mediaAsset[3]), 'Asset id');
        const deleted = await media.deleteAsset({ principal, assetId });
        return json(res, 200, { data: { id: assetId, deleted: deleted === true }, requestId: rid });
      }
      throw httpError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed.');
    }

    if (collection && req.method === 'GET') {
      authorizeTenantAction({ principal, resource: { id: tenantId, tenantId }, action: 'project:read' });
      const records = await projects.listForTenant({ tenantId, principal });
      if (!Array.isArray(records)) throw new Error('Project service must return an array.');
      if (records.some(record => record?.tenantId !== tenantId)) throw new Error('Project service returned a cross-tenant record.');
      return json(res, 200, { data: records, requestId: rid });
    }
    if (collection && req.method === 'POST') {
      authorizeTenantAction({ principal, resource: { id: tenantId, tenantId }, action: 'project:create' });
      const body = await readJson(req, maxBodyBytes);
      const projectId = safeId(body.id, 'Project id');
      if (typeof body.name !== 'string' || !body.name.trim() || body.name.length > 160) throw httpError(400, 'INVALID_PROJECT_NAME', 'Project name must contain 1–160 characters.');
      if (!body.document || typeof body.document !== 'object' || Array.isArray(body.document)) throw httpError(400, 'INVALID_PROJECT_DOCUMENT', 'Project document must be a JSON object.');
      const created = await projects.createForTenant({ tenantId, projectId, name: body.name.trim(), document: body.document, principal });
      if (!created || created.tenantId !== tenantId || created.id !== projectId) throw new Error('Project service returned an invalid tenant-scoped record.');
      return json(res, 201, { data: created, requestId: rid }, { location: '/v1/tenants/' + tenantId + '/projects/' + projectId });
    }
    if (!item) throw httpError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed.');
    let projectId;
    try { projectId = safeId(decodeURIComponent(item[2]), 'Project id'); }
    catch (error) { if (error.status) throw error; throw httpError(400, 'INVALID_IDENTIFIER', 'Project id is invalid.'); }
    const project = await projects.getForTenant({ tenantId, projectId, principal });
    if (!project) throw httpError(404, 'NOT_FOUND', 'Project not found.');
    if (project.tenantId !== tenantId || project.id !== projectId) throw new Error('Project service violated tenant-scoped lookup contract.');

    if (req.method === 'GET') {
      authorizeTenantAction({ principal, resource: project, action: 'project:read' });
      return json(res, 200, { data: project, requestId: rid });
    }
    if (req.method === 'PATCH') {
      authorizeTenantAction({ principal, resource: project, action: 'project:update' });
      const body = await readJson(req, maxBodyBytes);
      if (!Object.keys(body).every(key => ['name', 'document', 'expectedRevision'].includes(key))) throw httpError(400, 'INVALID_PROJECT_PATCH', 'Only name, document and expectedRevision may be updated.');
      if (body.name !== undefined && (typeof body.name !== 'string' || !body.name.trim() || body.name.length > 160)) throw httpError(400, 'INVALID_PROJECT_NAME', 'Project name must contain 1–160 characters.');
      if (body.document !== undefined && (!body.document || typeof body.document !== 'object' || Array.isArray(body.document))) throw httpError(400, 'INVALID_PROJECT_DOCUMENT', 'Project document must be a JSON object.');
      if (body.expectedRevision !== undefined && (!Number.isSafeInteger(body.expectedRevision) || body.expectedRevision < 0)) throw httpError(400, 'INVALID_REVISION', 'expectedRevision must be a non-negative safe integer.');
      const updated = await projects.updateForTenant({ tenantId, projectId, patch: body, principal });
      if (!updated || updated.tenantId !== tenantId || updated.id !== projectId) throw new Error('Project service returned an invalid tenant-scoped record.');
      return json(res, 200, { data: updated, requestId: rid });
    }
    if (req.method === 'DELETE') {
      authorizeTenantAction({ principal, resource: project, action: 'project:delete' });
      const removed = await projects.deleteForTenant({ tenantId, projectId, principal });
      if (!removed) throw httpError(409, 'PROJECT_DELETE_CONFLICT', 'Project could not be deleted because it changed.');
      return json(res, 200, { data: { id: projectId, deleted: true }, requestId: rid });
    }
    throw httpError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed.');
  }

  const server = serverFactory(async (req, res) => {
    const rid = requestId(req);
    const origin = req.headers.origin;
    const cors = {};
    if (typeof origin === 'string' && origins.has(origin)) {
      cors['access-control-allow-origin'] = origin;
      cors.vary = 'Origin';
      res.setHeader('access-control-allow-origin', origin);
      res.setHeader('vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
      if (typeof origin !== 'string' || !origins.has(origin)) return json(res, 403, { error: { code: 'ORIGIN_FORBIDDEN', message: 'Origin is not allowed.' }, requestId: rid });
      res.writeHead(204, { ...cors, 'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS', 'access-control-allow-headers': 'authorization, content-type, x-request-id', 'access-control-max-age': '600', 'cache-control': 'no-store' });
      return res.end();
    }
    try {
      await route(req, res, rid);
      try { logger.info({ event: 'http.request.completed', requestId: rid, method: req.method, path: new URL(req.url ?? '/', 'http://api.invalid').pathname, statusCode: res.statusCode }); } catch {}
    } catch (error) {
      const status = statusFor(error);
      try { logger.error({ event: 'http.request.failed', requestId: rid, method: req.method, statusCode: status, errorCode: status >= 500 ? 'INTERNAL_ERROR' : (error.code ?? error.name ?? 'REQUEST_ERROR') }); } catch {}
      if (!res.headersSent) json(res, status, { ...publicError(error, status), requestId: rid }, cors);
      else res.destroy();
    }
  });
  server.requestTimeout = 30_000;
  server.headersTimeout = 10_000;
  server.keepAliveTimeout = 5_000;
  return server;
}
