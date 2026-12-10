// Opens the IndexedDB database and runs numbered migrations.
// To change the data shape later: bump SCHEMA_VERSION and add a step to MIGRATIONS.
import { openDB, deleteDB } from 'idb';

export const DB_NAME = 'daily-planner';
export const SCHEMA_VERSION = 4;

/** MIGRATIONS[n] upgrades a database from version n-1 to n. */
const MIGRATIONS = {
  1(db) {
    for (const name of ['captures', 'tasks', 'events']) {
      const s = db.createObjectStore(name, { keyPath: 'id' });
      s.createIndex('area', 'area');
      s.createIndex('updatedAt', 'updatedAt');
    }
    db.createObjectStore('perspectiveLog', { keyPath: 'messageId' });
    db.createObjectStore('snapshots', { keyPath: 'id' });
    db.createObjectStore('meta', { keyPath: 'key' });
  },
  // v2 (Milestone 3): people and bills for awareness rules, and alert memory.
  2(db) {
    for (const name of ['people', 'bills']) {
      const s = db.createObjectStore(name, { keyPath: 'id' });
      s.createIndex('area', 'area');
      s.createIndex('updatedAt', 'updatedAt');
    }
    db.createObjectStore('alertState', { keyPath: 'key' });
  },
  // v3 (Milestone 4): self-care entries (wins, moods, gratitude lines, journal).
  3(db) {
    const s = db.createObjectStore('entries', { keyPath: 'id' });
    s.createIndex('area', 'area');
    s.createIndex('updatedAt', 'updatedAt');
    s.createIndex('kind', 'kind');
    s.createIndex('date', 'date');
  },
  // v4 (Milestone 4): daily tools.
  4(db) {
    for (const name of ['templates', 'lists', 'habits', 'meals', 'plans']) {
      const s = db.createObjectStore(name, { keyPath: 'id' });
      s.createIndex('area', 'area');
      s.createIndex('updatedAt', 'updatedAt');
    }
  },
};

let dbPromise = null;

export function getDB(version = SCHEMA_VERSION) {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, version, {
      upgrade(db, oldVersion, newVersion) {
        for (let v = oldVersion + 1; v <= newVersion; v++) MIGRATIONS[v](db);
      },
      blocking() {
        // A newer version of the app opened in another tab: let it upgrade.
        dbPromise?.then((db) => db.close());
        dbPromise = null;
      },
    });
  }
  return dbPromise;
}

/** Close the connection (used by tests to prove data survives a reopen). */
export async function closeDB() {
  if (dbPromise) (await dbPromise).close();
  dbPromise = null;
}

/** Tests only: wipe everything. */
export async function deleteDatabase() {
  await closeDB();
  await deleteDB(DB_NAME);
}
