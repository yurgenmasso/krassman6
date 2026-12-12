import { SaveData200, WorldMeta } from '../types';

const DB_NAME = 'krassman_worlds_db';
const DB_VERSION = 1;
const STORE_WORLDS = 'worlds';
const INDEX_KEY = 'krassman_2_3_0_world_index';
const LEGACY_KEYS = ['krassman_2_2_0_save', 'krassman_2_1_0_save', 'krassman_2_0_0_save'];

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_WORLDS)) {
          db.createObjectStore(STORE_WORLDS, { keyPath: 'worldId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readIndexLocal(): WorldMeta[] {
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeIndexLocal(list: WorldMeta[]) {
  try {
    localStorage.setItem(INDEX_KEY, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}

/**
 * Multi-World Persistent Storage (IndexedDB primary + localStorage fallback & legacy auto-migration).
 * Avoids the 5 MB localStorage cap so players can create, load, and delete unlimited rich worlds!
 */
export class WorldStorageManager {
  private migrated = false;

  public async ensureLegacyMigrated(): Promise<void> {
    if (this.migrated) return;
    this.migrated = true;
    const existing = readIndexLocal();
    if (existing.length > 0) return;

    for (const k of LEGACY_KEYS) {
      try {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const data = JSON.parse(raw) as SaveData200;
        if (data && data.settings) {
          const id = data.worldId || `legacy_${Date.now()}`;
          const name = data.worldName || `Mundo (${data.settings.seedText || 'Clásico'})`;
          await this.saveWorld(id, name, { ...data, worldId: id, worldName: name });
          break;
        }
      } catch {
        // skip corrupted legacy key
      }
    }
  }

  public async listWorlds(): Promise<WorldMeta[]> {
    await this.ensureLegacyMigrated();
    const list = readIndexLocal();
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  public async saveWorld(worldId: string, worldName: string, data: SaveData200): Promise<void> {
    const payload: SaveData200 & { worldId: string; worldName: string } = {
      ...data,
      worldId,
      worldName,
      timestamp: Date.now(),
    };

    const db = await openDb();
    let savedToIdb = false;
    if (db) {
      savedToIdb = await new Promise<boolean>((resolve) => {
        try {
          const tx = db.transaction(STORE_WORLDS, 'readwrite');
          tx.objectStore(STORE_WORLDS).put(payload);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      });
    }

    if (!savedToIdb) {
      try {
        localStorage.setItem(`krassman_world_${worldId}`, JSON.stringify(payload));
      } catch {
        // ignore quota errors
      }
    }

    const index = readIndexLocal().filter((w) => w.id !== worldId);
    index.unshift({
      id: worldId,
      name: worldName,
      seedText: data.settings.seedText || 'FALLOUT-2026',
      mode: data.settings.mode,
      difficulty: data.settings.difficulty,
      daysPlayed: data.daysPlayed || 1,
      updatedAt: payload.timestamp,
      version: data.version || '2.3.0',
    });
    writeIndexLocal(index);
  }

  public async loadWorld(worldId: string): Promise<SaveData200 | null> {
    const db = await openDb();
    if (db) {
      const fromIdb = await new Promise<SaveData200 | null>((resolve) => {
        try {
          const tx = db.transaction(STORE_WORLDS, 'readonly');
          const req = tx.objectStore(STORE_WORLDS).get(worldId);
          req.onsuccess = () => resolve((req.result as SaveData200) || null);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
      if (fromIdb) return fromIdb;
    }

    try {
      const raw = localStorage.getItem(`krassman_world_${worldId}`);
      if (raw) return JSON.parse(raw) as SaveData200;
    } catch {
      // ignore
    }
    return null;
  }

  public async deleteWorld(worldId: string): Promise<void> {
    const db = await openDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(STORE_WORLDS, 'readwrite');
          tx.objectStore(STORE_WORLDS).delete(worldId);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
    try {
      localStorage.removeItem(`krassman_world_${worldId}`);
    } catch {
      // ignore
    }
    const index = readIndexLocal().filter((w) => w.id !== worldId);
    writeIndexLocal(index);
  }
}

export const worldStorage = new WorldStorageManager();
