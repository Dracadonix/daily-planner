// The only module that reads and writes records. Features call these
// functions; they never touch IndexedDB directly.
import { getDB } from './db.js';
import { MODELS, validateRecord } from './models.js';
import { newId, nowIso } from './ids.js';

const listeners = new Set();
/** Subscribe to "something changed in store X". Returns an unsubscribe function. */
export function onChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function emitChange(store) {
  for (const fn of listeners) fn(store);
}

function assertValid(store, rec) {
  const errors = validateRecord(store, rec);
  if (errors.length) throw new Error(`Invalid ${store} record: ${errors.join(', ')}`);
}

export async function create(store, data = {}) {
  const now = nowIso();
  const rec = {
    ...MODELS[store].defaults,
    ...data,
    id: data.id ?? newId(),
    area: data.area ?? 'personal',
    links: data.links ?? [],
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
  assertValid(store, rec);
  await (await getDB()).put(store, rec);
  emitChange(store);
  return rec;
}

export async function get(store, id) {
  return (await getDB()).get(store, id);
}

async function applyUpdate(store, id, patch) {
  const db = await getDB();
  const current = await db.get(store, id);
  if (!current) throw new Error(`${store} ${id} not found`);
  // id and createdAt can never be changed.
  const rec = { ...current, ...patch, id: current.id, createdAt: current.createdAt, updatedAt: nowIso() };
  assertValid(store, rec);
  await db.put(store, rec);
  emitChange(store);
  return rec;
}

/** Soft delete: the record stays, hidden, so it can be restored. */
export const softDelete = (store, id) => update(store, id, { deletedAt: nowIso() });
export const restore = (store, id) => update(store, id, { deletedAt: null });

export async function list(store, { includeDeleted = false } = {}) {
  const all = await (await getDB()).getAll(store);
  return includeDeleted ? all : all.filter((r) => !r.deletedAt);
}

// Changes are made one after another, each on the freshly saved record, so quick
// taps (adding two list items fast, editing two boxes) never overwrite each other.
let chain = Promise.resolve();
function queued(work) {
  const run = chain.then(work);
  chain = run.catch(() => {});
  return run;
}
export function update(store, id, patch) {
  return queued(() => applyUpdate(store, id, patch));
}
/** Apply fn(currentRecord) -> patch to the latest saved version, in order. */
export function mutate(store, id, fn) {
  return queued(async () => {
    const current = await get(store, id);
    if (!current) throw new Error(`${store} ${id} not found`);
    return applyUpdate(store, id, fn(current));
  });
}
