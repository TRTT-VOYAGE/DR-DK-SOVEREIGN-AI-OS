import {mkdir, open, readFile, rm} from "node:fs/promises";
import {dirname, resolve} from "node:path";

const EVENT_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$/;

function parseJournal(text) {
  const records = [];
  for (const [index, line] of text.split("\n").entries()) {
    if (!line) continue;
    let record;
    try { record = JSON.parse(line); }
    catch { throw new Error(`event journal contains invalid JSON on line ${index + 1}`); }
    if (!record || typeof record !== "object" || Array.isArray(record) ||
        typeof record.event_id !== "string" ||
        !["claimed", "completed", "failed"].includes(record.status) ||
        !Number.isSafeInteger(record.attempt) || record.attempt < 1) {
      throw new Error(`event journal record is invalid on line ${index + 1}`);
    }
    records.push(record);
  }
  return records;
}

function latestByEvent(records) {
  const latest = new Map();
  for (const record of records) latest.set(record.event_id, record);
  return latest;
}

function delay(ms) {
  return new Promise(resolveDelay => setTimeout(resolveDelay, ms));
}

/**
 * Single-host, persistent-volume event journal with an atomic directory lock.
 * A leftover lock after process/host failure is intentionally fail-closed and
 * requires operator inspection; it is never auto-stolen based on a timeout.
 */
export function createFileEventStore({filePath, lockTimeoutMs = 1500, retryDelayMs = 20, clock = () => new Date().toISOString()}) {
  if (typeof filePath !== "string" || !filePath.trim()) throw new Error("filePath is required");
  if (!Number.isSafeInteger(lockTimeoutMs) || lockTimeoutMs < 0) throw new Error("lockTimeoutMs must be a non-negative integer");
  if (!Number.isSafeInteger(retryDelayMs) || retryDelayMs < 1) throw new Error("retryDelayMs must be a positive integer");

  const journalPath = resolve(filePath);
  const lockPath = journalPath + ".lock";

  async function withLock(operation) {
    await mkdir(dirname(journalPath), {recursive:true});
    const deadline = Date.now() + lockTimeoutMs;
    let locked = false;
    while (!locked) {
      try {
        await mkdir(lockPath);
        locked = true;
        await (await open(resolve(lockPath, "owner.json"), "wx")).then(async handle => {
          try { await handle.writeFile(JSON.stringify({pid:process.pid, acquired_at:clock()})); await handle.sync(); }
          finally { await handle.close(); }
        });
      } catch (error) {
        if (locked) throw error;
        if (error.code !== "EEXIST") throw error;
        if (Date.now() >= deadline) return {busy:true};
        await delay(retryDelayMs);
      }
    }
    try { return await operation(); }
    finally { await rm(lockPath, {recursive:true, force:true}); }
  }

  async function loadRecords() {
    try { return parseJournal(await readFile(journalPath, "utf8")); }
    catch (error) { if (error.code === "ENOENT") return []; throw error; }
  }

  async function append(record) {
    const handle = await open(journalPath, "a", 0o600);
    try { await handle.writeFile(JSON.stringify(record) + "\n", "utf8"); await handle.sync(); }
    finally { await handle.close(); }
  }

  return {
    async claim(eventId) {
      if (typeof eventId !== "string" || !EVENT_ID.test(eventId)) throw new Error("invalid event ID");
      const result = await withLock(async () => {
        const latest = latestByEvent(await loadRecords()).get(eventId);
        if (latest?.status === "completed") return "completed";
        if (latest?.status === "claimed") return "in_progress";
        const attempt = (latest?.attempt || 0) + 1;
        await append({event_id:eventId,status:"claimed",attempt,at:clock()});
        return "claimed";
      });
      return result.busy ? "busy" : result;
    },

    async complete(eventId, details = {}) {
      return withLock(async () => {
        const latest = latestByEvent(await loadRecords()).get(eventId);
        if (!latest || latest.status !== "claimed") throw new Error("event must be claimed before completion");
        await append({event_id:eventId,status:"completed",attempt:latest.attempt,at:clock(),details});
        return "completed";
      }).then(result => {
        if (result?.busy) throw new Error("event journal lock is busy");
        return result;
      });
    },

    async fail(eventId, reason = "execution_failed") {
      return withLock(async () => {
        const latest = latestByEvent(await loadRecords()).get(eventId);
        if (!latest || latest.status !== "claimed") throw new Error("event must be claimed before failure");
        await append({event_id:eventId,status:"failed",attempt:latest.attempt,at:clock(),reason:String(reason).slice(0,160)});
        return "failed";
      }).then(result => {
        if (result?.busy) throw new Error("event journal lock is busy");
        return result;
      });
    }
  };
}
