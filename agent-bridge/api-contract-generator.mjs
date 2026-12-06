const METHODS = new Set(["get", "post", "put", "patch", "delete"]);
const PARAM_LOCATIONS = new Set(["path", "query", "header"]);
const PRIMITIVES = new Set(["string", "integer", "number", "boolean"]);
const AUTH_TYPES = new Set(["none", "bearer", "apiKey"]);
const ID = /^[A-Z][A-Z0-9_-]{1,19}$/;
const OPERATION_ID = /^[a-z][A-Za-z0-9]{1,59}$/;
const HTTP_STATUS = /^[1-5][0-9][0-9]$/;
const MEDIA_TYPE = /^[A-Za-z0-9!#const HTTP_STATUS = /^[1-5][0-9][0-9]$/;
^_.+*-]+\/[A-Za-z0-9!#const HTTP_STATUS = /^[1-5][0-9][0-9]$/;
^_.+*-]+(?:\s*;\s*[A-Za-z0-9!#const HTTP_STATUS = /^[1-5][0-9][0-9]$/;
^_.+-]+=[A-Za-z0-9!#const HTTP_STATUS = /^[1-5][0-9][0-9]$/;
^_.+-]+)*$/;

function failed(message) {
  return { status: "NOT TESTED", openapi: null, json: null, markdown: null, reasons: [message], contractInvented: false, apiVerified: false };
}
function text(value, field, min = 2, max = 300) {
  if (typeof value !== "string") return { error: field + " must be a string" };
  const clean = value.trim().replace(/\s+/g, " ");
  if (clean.length < min || clean.length > max) return { error: field + " must contain " + min + " to " + max + " characters" };
  return { value: clean };
}
function id(value, field) {
  return typeof value === "string" && ID.test(value) ? { value } : { error: field + " must be an uppercase identifier" };
}
function mediaType(value, field) {
  const parsed = text(value, field, 3, 100);
  if (parsed.error) return parsed;
  return MEDIA_TYPE.test(parsed.value) ? parsed : { error: field + " must be a valid media type" };
}
function stringList(value, field, min, max) {
  if (!Array.isArray(value) || value.length < min || value.length > max) return { error: field + " has an invalid number of entries" };
  const out = [];
  for (const [i, item] of value.entries()) {
    const clean = text(item, field + "[" + i + "]", 1, 100);
    if (clean.error) return clean;
    if (out.includes(clean.value)) return { error: field + " contains duplicate values" };
    out.push(clean.value);
  }
  return { value: out };
}
function schema(input, field) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { error: field + " must be a schema object" };
  if (input.type === "object") {
    if (!input.properties || typeof input.properties !== "object" || Array.isArray(input.properties)) return { error: field + ".properties must be an object" };
    const properties = {};
    for (const [key, value] of Object.entries(input.properties)) {
      if (!/^[A-Za-z][A-Za-z0-9_]{0,59}$/.test(key) || !value || typeof value !== "object" || Array.isArray(value) || !PRIMITIVES.has(value.type)) return { error: field + ".properties contains an unsupported field" };
      properties[key] = { type: value.type };
      if (value.description != null) {
        const d = text(value.description, field + ".properties." + key + ".description", 2, 200);
        if (d.error) return d;
        properties[key].description = d.value;
      }
    }
    const required = input.required == null ? { value: [] } : stringList(input.required, field + ".required", 0, Object.keys(properties).length);
    if (required.error) return required;
    if (required.value.some(key => !Object.hasOwn(properties, key))) return { error: field + ".required references an unknown property" };
    return { value: { type: "object", properties, required: required.value, additionalProperties: input.additionalProperties === true } };
  }
  if (!PRIMITIVES.has(input.type)) return { error: field + ".type is unsupported" };
  const result = { type: input.type };
  if (input.format != null) {
    const format = text(input.format, field + ".format", 2, 40);
    if (format.error) return format;
    result.format = format.value;
  }
  return { value: result };
}
function validateEndpoint(item, field) {
  const endpointId = id(item.id, field + ".id"); if (endpointId.error) return endpointId;
  const path = text(item.path, field + ".path", 1, 200); if (path.error || !path.value.startsWith("/") || /[?#]/.test(path.value) || /(^|\/)\.\.?($|\/)/.test(path.value)) return { error: field + ".path must be an absolute path without query, fragment or traversal segments" };
  const method = typeof item.method === "string" ? item.method.toLowerCase() : "";
  if (!METHODS.has(method)) return { error: field + ".method is unsupported" };
  const summary = text(item.summary, field + ".summary", 5, 120); if (summary.error) return summary;
  const description = text(item.description, field + ".description", 5, 500); if (description.error) return description;
  if (typeof item.operationId !== "string" || !OPERATION_ID.test(item.operationId)) return { error: field + ".operationId is invalid" };
  const tags = item.tags == null ? { value: [] } : stringList(item.tags, field + ".tags", 0, 10);
  if (tags.error) return tags;
  const auth = item.auth;
  if (!auth || typeof auth !== "object" || !AUTH_TYPES.has(auth.type)) return { error: field + ".auth.type is unsupported" };
  let authValue = { type: auth.type };
  if (auth.type === "apiKey") {
    if (!["header", "query"].includes(auth.in)) return { error: field + ".auth.in must be header or query" };
    const name = text(auth.name, field + ".auth.name", 2, 80); if (name.error) return name;
    authValue = { type: "apiKey", in: auth.in, name: name.value };
  }
  const parameters = [];
  const parameterKeys = new Set();
  if (item.parameters != null && !Array.isArray(item.parameters)) return { error: field + ".parameters must be an array" };
  for (const [i, parameter] of (item.parameters || []).entries()) {
    if (!parameter || typeof parameter !== "object") return { error: field + ".parameters[" + i + "] must be an object" };
    const name = text(parameter.name, field + ".parameters[" + i + "].name", 1, 80); if (name.error) return name;
    if (!PARAM_LOCATIONS.has(parameter.in)) return { error: field + ".parameters[" + i + "].in is unsupported" };
    const parameterKey = parameter.in + ":" + name.value.toLowerCase();
    if (parameterKeys.has(parameterKey)) return { error: field + ".parameters contains a duplicate name/location pair" };
    parameterKeys.add(parameterKey);
    if (typeof parameter.required !== "boolean" || (parameter.in === "path" && !parameter.required)) return { error: field + ".parameters[" + i + "].required is invalid" };
    const paramSchema = schema(parameter.schema, field + ".parameters[" + i + "].schema"); if (paramSchema.error) return paramSchema;
    parameters.push({ name: name.value, in: parameter.in, required: parameter.required, schema: paramSchema.value });
  }
  const pathParams = [...path.value.matchAll(/\{([^{}\/]+)\}/g)].map(x => x[1]);
  const openBraces = (path.value.match(/\{/g) || []).length;
  const closeBraces = (path.value.match(/\}/g) || []).length;
  if (openBraces !== pathParams.length || closeBraces !== pathParams.length || pathParams.some(name => !/^[A-Za-z][A-Za-z0-9_]*$/.test(name))) return { error: field + ".path contains an invalid placeholder" };
  if (new Set(pathParams).size !== pathParams.length || pathParams.some(name => !parameters.some(p => p.in === "path" && p.name === name))) return { error: field + ".path placeholders must each have a matching required path parameter" };
  if (parameters.some(p => p.in === "path" && !pathParams.includes(p.name))) return { error: field + " contains an unused path parameter" };
  let requestBody = null;
  if (item.requestBody != null) {
    const bodySchema = schema(item.requestBody.schema, field + ".requestBody.schema"); if (bodySchema.error) return bodySchema;
    const contentType = mediaType(item.requestBody.contentType, field + ".requestBody.contentType"); if (contentType.error) return contentType;
    if (typeof item.requestBody.required !== "boolean") return { error: field + ".requestBody.required must be a boolean" };
    requestBody = { required: item.requestBody.required, contentType: contentType.value, schema: bodySchema.value };
  }
  if (!Array.isArray(item.responses) || item.responses.length < 1 || item.responses.length > 20) return { error: field + ".responses must contain 1 to 20 responses" };
  const responses = [];
  const statuses = new Set();
  for (const [i, response] of item.responses.entries()) {
    if (!response || typeof response !== "object" || typeof response.status !== "string" || !HTTP_STATUS.test(response.status) || statuses.has(response.status)) return { error: field + ".responses[" + i + "].status is invalid or duplicated" };
    statuses.add(response.status);
    const responseDescription = text(response.description, field + ".responses[" + i + "].description", 3, 200); if (responseDescription.error) return responseDescription;
    let responseSchema = null;
    let contentType = null;
    if (response.schema != null) {
      const parsed = schema(response.schema, field + ".responses[" + i + "].schema"); if (parsed.error) return parsed;
      const ct = mediaType(response.contentType, field + ".responses[" + i + "].contentType"); if (ct.error) return ct;
      responseSchema = parsed.value;
      contentType = ct.value;
    }
    responses.push({ status: response.status, description: responseDescription.value, schema: responseSchema, contentType });
  }
  if (!responses.some(r => r.status.startsWith("2"))) return { error: field + " must declare at least one 2xx response" };
  return { value: { id: endpointId.value, path: path.value, method, summary: summary.value, description: description.value, operationId: item.operationId, tags: tags.value, auth: authValue, parameters, requestBody, responses } };
}
function buildOpenApi(input) {
  const paths = {};
  const securitySchemes = {};
  for (const endpoint of input.endpoints) {
    if (!paths[endpoint.path]) paths[endpoint.path] = {};
    if (paths[endpoint.path][endpoint.method]) throw new Error("duplicate method/path pair " + endpoint.method + " " + endpoint.path);
    const operation = { operationId: endpoint.operationId, summary: endpoint.summary, description: endpoint.description, tags: endpoint.tags, responses: {} };
    if (endpoint.parameters.length) operation.parameters = endpoint.parameters;
    if (endpoint.requestBody) operation.requestBody = { required: endpoint.requestBody.required, content: { [endpoint.requestBody.contentType]: { schema: endpoint.requestBody.schema } } };
    if (endpoint.auth.type === "bearer") {
      securitySchemes.bearerAuth = { type: "http", scheme: "bearer" };
      operation.security = [{ bearerAuth: [] }];
    } else if (endpoint.auth.type === "apiKey") {
      const key = "apiKey_" + endpoint.id;
      securitySchemes[key] = { type: "apiKey", in: endpoint.auth.in, name: endpoint.auth.name };
      operation.security = [{ [key]: [] }];
    } else operation.security = [];
    for (const response of endpoint.responses) {
      operation.responses[response.status] = response.schema
        ? { description: response.description, content: { [response.contentType]: { schema: response.schema } } }
        : { description: response.description };
    }
    paths[endpoint.path][endpoint.method] = operation;
  }
  return { openapi: "3.1.0", info: { title: input.apiName, version: input.version, description: input.description }, servers: input.servers, paths, components: { securitySchemes } };
}
function renderMarkdown(openapi, endpoints) {
  const lines = ["# API Contract: " + openapi.info.title, "", "**OpenAPI version:** " + openapi.openapi, "**Contract version:** " + openapi.info.version, "", openapi.info.description, "", "## Servers", ...openapi.servers.map(x => "- " + x.url + " — " + x.description), "", "## Operations", ""];
  for (const endpoint of endpoints) lines.push("- **" + endpoint.method.toUpperCase() + " " + endpoint.path + "** — " + endpoint.summary + " (" + endpoint.operationId + "). Auth: " + endpoint.auth.type + ". Responses: " + endpoint.responses.map(x => x.status).join(", ") + ".");
  lines.push("", "## Contract boundaries", "", "- This OpenAPI document is generated only from caller-supplied endpoint definitions.", "- The contract does not prove that a server implements the operations or that schemas match a live service.", "- No endpoint calls, credentials, data access, SDK generation, server implementation, publishing or deployment are performed.", "- Review authentication, authorization, privacy, error semantics, compatibility and threat scenarios before implementation.", "");
  return lines.join("\n");
}

/** Generate an OpenAPI 3.1 contract from explicitly supplied endpoint metadata. */
export function generateApiContract(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return failed("input must be an object");
  const apiName = text(input.apiName, "apiName", 3, 120); if (apiName.error) return failed(apiName.error);
  const version = text(input.version, "version", 1, 30); if (version.error || !/^\d+\.\d+(\.\d+)?$/.test(version.value)) return failed("version must use numeric semantic version form");
  const description = text(input.description, "description", 10, 800); if (description.error) return failed(description.error);
  if (!Array.isArray(input.servers) || input.servers.length < 1 || input.servers.length > 10) return failed("servers must contain 1 to 10 entries");
  const servers = [];
  for (const [i, server] of input.servers.entries()) {
    if (!server || typeof server !== "object") return failed("servers[" + i + "] must be an object");
    const url = text(server.url, "servers[" + i + "].url", 8, 300); if (url.error) return failed(url.error);
    let parsedServer;
    try { parsedServer = new URL(url.value); } catch { return failed("server URL must be a valid absolute URL"); }
    const secureRemote = parsedServer.protocol === "https:";
    const localHttp = parsedServer.protocol === "http:" && parsedServer.hostname === "localhost";
    if ((!secureRemote && !localHttp) || parsedServer.username || parsedServer.password || parsedServer.hash) return failed("server URLs must use HTTPS or localhost HTTP without embedded credentials or fragments");
    const serverDescription = text(server.description, "servers[" + i + "].description", 3, 120); if (serverDescription.error) return failed(serverDescription.error);
    servers.push({ url: url.value, description: serverDescription.value });
  }
  if (!Array.isArray(input.endpoints) || input.endpoints.length < 1 || input.endpoints.length > 100) return failed("endpoints must contain 1 to 100 operations");
  const endpoints = [];
  const ids = new Set();
  const operationIds = new Set();
  for (const [i, endpoint] of input.endpoints.entries()) {
    if (!endpoint || typeof endpoint !== "object") return failed("endpoints[" + i + "] must be an object");
    const parsed = validateEndpoint(endpoint, "endpoints[" + i + "]");
    if (parsed.error) return failed(parsed.error);
    if (ids.has(parsed.value.id)) return failed("endpoint IDs must be unique");
    if (operationIds.has(parsed.value.operationId)) return failed("operationId values must be unique");
    ids.add(parsed.value.id); operationIds.add(parsed.value.operationId); endpoints.push(parsed.value);
  }
  try {
    const openapi = buildOpenApi({ apiName: apiName.value, version: version.value, description: description.value, servers, endpoints });
    return { status: "PASS", openapi, json: JSON.stringify(openapi, null, 2) + "\n", markdown: renderMarkdown(openapi, endpoints), endpointCount: endpoints.length, contractInvented: false, apiVerified: false, serverContacted: false, deploymentAuthorized: false };
  } catch (error) { return failed(error.message); }
}
