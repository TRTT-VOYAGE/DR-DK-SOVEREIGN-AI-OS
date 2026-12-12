/**
 * Render webhook delivery worker.
 *
 * Destination URLs are validated against an explicit host allowlist and
 * redirects are forbidden by transport contract. Delivery is at-least-once;
 * consumers must deduplicate with the stable event id.
 */
const ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
const EVENT = /^[a-z][a-z0-9_.-]{1,79}$/;
const MAX_BODY = 256 * 1024;
function required(value, label, max = 256) { if (typeof value !== "string" || !value.trim() || value.length > max) throw new TypeError(label + " is invalid."); return value.trim(); }
function safeId(value, label) { const result = required(value, label, 128); if (!ID.test(result)) throw new TypeError(label + " is invalid."); return result; }
function endpointUrl(value, allowedHosts) {
  let parsed;
  try { parsed = new URL(value); } catch { throw new TypeError("Webhook endpoint URL is invalid."); }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.hash) throw new TypeError("Webhook endpoint must be credential-free HTTPS.");
  if (!allowedHosts.has(parsed.hostname.toLowerCase())) throw new TypeError("Webhook endpoint host is not allowlisted.");
  if (parsed.port && parsed.port !== "443") throw new TypeError("Webhook endpoint must use HTTPS port 443.");
  return parsed.toString();
}
function requireMethods(target, methods, label) { if (!target || methods.some(name => typeof target[name] !== "function")) throw new TypeError(label + " adapter is incomplete."); }
export class RenderWebhookDeliveryError extends Error {
  constructor(message, code = "WEBHOOK_DELIVERY_ERROR") { super(message); this.name = "RenderWebhookDeliveryError"; this.code = code; }
}
export function createRenderWebhookDeliveryWorker({ repository, transport, secretResolver, allowedHosts, clock = () => Date.now(), timeoutMs = 10000, maxAttempts = 8, onEvent = () => {} } = {}) {
  requireMethods(repository, ["claim", "markDelivered", "scheduleRetry", "markDeadLetter"], "Webhook repository");
  requireMethods(transport, ["post"], "Webhook transport");
  if (typeof secretResolver !== "function" || typeof clock !== "function" || typeof onEvent !== "function") throw new TypeError("secretResolver, clock and onEvent are required.");
  if (!Array.isArray(allowedHosts) || allowedHosts.length < 1 || allowedHosts.length > 100) throw new TypeError("An explicit webhook host allowlist is required.");
  const hosts = new Set(allowedHosts.map(host => required(host, "Allowed host", 253).toLowerCase()));
  if ([...hosts].some(host => !/^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(host))) throw new TypeError("Webhook host allowlist contains an invalid hostname.");
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 60000) throw new RangeError("Webhook timeout must be 100–60000 ms.");
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 20) throw new RangeError("Webhook max attempts is invalid.");
  function emit(type, delivery, extra = {}) { try { onEvent(Object.freeze({ type, deliveryId: delivery?.id ?? null, eventId: delivery?.eventId ?? null, occurredAt: new Date(clock()).toISOString(), ...extra })); } catch { /* telemetry is non-authoritative */ } }
  async function deliverOne() {
    const delivery = await repository.claim({ now: new Date(clock()).toISOString() });
    if (!delivery) return Object.freeze({ status: "idle" });
    const deliveryId = safeId(delivery.id, "Delivery id");
    const eventId = safeId(delivery.eventId, "Event id");
    if (!EVENT.test(delivery.eventType)) {
      await repository.markDeadLetter({ deliveryId, reason: "INVALID_EVENT_TYPE" });
      return Object.freeze({ status: "dead_letter", deliveryId, reason: "INVALID_EVENT_TYPE" });
    }
    const url = endpointUrl(delivery.endpointUrl, hosts);
    const serialized = typeof delivery.body === "string" ? delivery.body : JSON.stringify(delivery.body);
    const bytes = Buffer.byteLength(serialized, "utf8");
    if (bytes > MAX_BODY) {
      await repository.markDeadLetter({ deliveryId, reason: "PAYLOAD_TOO_LARGE" });
      return Object.freeze({ status: "dead_letter", deliveryId, reason: "PAYLOAD_TOO_LARGE" });
    }
    const secretValue = await secretResolver({ secretRef: required(delivery.secretRef, "Webhook secret reference", 256), tenantId: safeId(delivery.tenantId, "Tenant id") });
    if (typeof secretValue !== "string" || Buffer.byteLength(secretValue, "utf8") < 32) throw new RenderWebhookDeliveryError("Webhook secret resolution failed.", "SECRET_UNAVAILABLE");
    const timestamp = Math.floor(clock() / 1000);
    const { signRenderWebhook } = await import("./render-webhook-signature.mjs");
    const signed = signRenderWebhook({ secret: secretValue, timestamp, body: serialized });
    try {
      const response = await transport.post({
        url, body: serialized,
        headers: Object.freeze({
          "content-type": "application/json",
          "user-agent": "TRTT-Video-Studio-Webhooks/1",
          "x-trtt-event-id": eventId,
          "x-trtt-event-type": delivery.eventType,
          "x-trtt-signature": signed.header
        }),
        timeoutMs, redirect: "error", maxResponseBytes: 4096
      });
      const status = Number(response?.status);
      if (!Number.isInteger(status) || status < 100 || status > 599) throw new RenderWebhookDeliveryError("Webhook transport returned an invalid status.", "INVALID_TRANSPORT_RESPONSE");
      if (status >= 200 && status < 300) {
        await repository.markDelivered({ deliveryId, deliveredAt: new Date(clock()).toISOString(), responseStatus: status });
        emit("webhook.delivered", delivery, { responseStatus: status });
        return Object.freeze({ status: "delivered", deliveryId, responseStatus: status });
      }
      const retryable = status === 408 || status === 425 || status === 429 || status >= 500;
      if (!retryable || delivery.attempts >= maxAttempts) {
        await repository.markDeadLetter({ deliveryId, reason: retryable ? "ATTEMPTS_EXHAUSTED" : "ENDPOINT_REJECTED", responseStatus: status });
        emit("webhook.dead_letter", delivery, { responseStatus: status });
        return Object.freeze({ status: "dead_letter", deliveryId, responseStatus: status });
      }
      await repository.scheduleRetry({ deliveryId, responseStatus: status, reason: "REMOTE_RETRYABLE_STATUS" });
      emit("webhook.retry_scheduled", delivery, { responseStatus: status });
      return Object.freeze({ status: "retry", deliveryId, responseStatus: status });
    } catch (error) {
      if (delivery.attempts >= maxAttempts) {
        await repository.markDeadLetter({ deliveryId, reason: "ATTEMPTS_EXHAUSTED" });
        return Object.freeze({ status: "dead_letter", deliveryId, reason: "ATTEMPTS_EXHAUSTED" });
      }
      await repository.scheduleRetry({ deliveryId, reason: error?.code === "WEBHOOK_DELIVERY_ERROR" ? error.code : "TRANSPORT_FAILURE" });
      emit("webhook.retry_scheduled", delivery, { errorCode: error?.code ?? "TRANSPORT_FAILURE" });
      return Object.freeze({ status: "retry", deliveryId });
    }
  }
  return Object.freeze({ deliverOne });
}
