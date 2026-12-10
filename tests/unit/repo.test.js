import { describe, it, expect, beforeEach } from 'vitest';
import { create, update, softDelete, restore, list, get, onChange } from '../../src/data/repo.js';
import { closeDB, deleteDatabase } from '../../src/data/db.js';

beforeEach(async () => { await deleteDatabase(); });

describe('records', () => {
  it('creates records with the shared base fields', async () => {
    const c = await create('captures', { text: 'call the dentist', area: 'home' });
    expect(c).toMatchObject({ text: 'call the dentist', area: 'home', deletedAt: null, links: [], sortedInto: null });
    expect(c.id).toMatch(/[0-9a-f-]{36}/);
    expect(c.createdAt).toBe(c.updatedAt);
  });

  it('data survives closing and reopening the database', async () => {
    const t = await create('tasks', { title: 'Water plants' });
    await closeDB();
    expect(await get('tasks', t.id)).toEqual(t);
  });

  it('update keeps id and createdAt, and refreshes updatedAt', async () => {
    const t = await create('tasks', { title: 'A' });
    await new Promise((r) => setTimeout(r, 5));
    const u = await update('tasks', t.id, { title: 'B', id: 'hacked', createdAt: '2000-01-01T00:00:00Z' });
    expect(u.id).toBe(t.id);
    expect(u.createdAt).toBe(t.createdAt);
    expect(u.updatedAt > t.updatedAt).toBe(true);
  });

  it('soft delete hides a record and restore brings it back', async () => {
    const c = await create('captures', { text: 'x' });
    await softDelete('captures', c.id);
    expect(await list('captures')).toHaveLength(0);
    expect(await list('captures', { includeDeleted: true })).toHaveLength(1);
    await restore('captures', c.id);
    expect(await list('captures')).toHaveLength(1);
  });

  it('rejects invalid records', async () => {
    await expect(create('captures', { text: '   ' })).rejects.toThrow(/text is empty/);
    await expect(create('tasks', { title: 'x', area: 'moon' })).rejects.toThrow(/unknown area/);
  });

  it('tells listeners when a store changes', async () => {
    const seen = [];
    const off = onChange((s) => seen.push(s));
    await create('captures', { text: 'y' });
    off();
    expect(seen).toEqual(['captures']);
  });
});
