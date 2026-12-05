import type {
  FavoriteSeat,
  PlugValue,
  ScheduledJob,
  SettingKey,
  StoragePort,
  TagUpsertMeta,
} from "@easylibary/shared";

const DB_NAME = "easylibary";
const DB_VERSION = 1;
const STORE_TAGS = "plug_tags";
const STORE_FAVS = "fav_seats";
const STORE_SETTINGS = "settings";
const STORE_JOBS = "scheduled_jobs";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_TAGS)) {
        db.createObjectStore(STORE_TAGS, { keyPath: "devId" });
      }
      if (!db.objectStoreNames.contains(STORE_FAVS)) {
        db.createObjectStore(STORE_FAVS, { keyPath: "devId" });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(STORE_JOBS)) {
        db.createObjectStore(STORE_JOBS, {
          keyPath: "id",
          autoIncrement: true,
        });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

/** IndexedDB 版 StoragePort，对齐四张表，数据模型用 camelCase */
export class IndexedDbStorageAdapter implements StoragePort {
  private async store(
    name: string,
    mode: IDBTransactionMode,
  ): Promise<IDBObjectStore> {
    const db = await openDatabase();
    return db.transaction(name, mode).objectStore(name);
  }

  async getTags(): Promise<Record<string, PlugValue>> {
    const objectStore = await this.store(STORE_TAGS, "readonly");
    const rows = (await requestToPromise(
      objectStore.getAll(),
    )) as Array<{ devId: string; plug: PlugValue }>;
    return Object.fromEntries(rows.map((r) => [r.devId, r.plug]));
  }

  async upsertTags(
    tags: Record<string, PlugValue>,
    meta?: TagUpsertMeta,
  ): Promise<void> {
    const objectStore = await this.store(STORE_TAGS, "readwrite");
    const now = new Date().toISOString();
    for (const [devId, plug] of Object.entries(tags)) {
      objectStore.put({
        devId,
        plug,
        devName: meta?.names?.[devId],
        roomId: meta?.roomId ?? null,
        source: meta?.source ?? "user",
        updatedAt: now,
      });
    }
    await transactionDone(objectStore.transaction);
  }

  async resetTags(): Promise<void> {
    const objectStore = await this.store(STORE_TAGS, "readwrite");
    objectStore.clear();
    await transactionDone(objectStore.transaction);
  }

  async getFavorites(): Promise<FavoriteSeat[]> {
    const objectStore = await this.store(STORE_FAVS, "readonly");
    const rows = (await requestToPromise(
      objectStore.getAll(),
    )) as FavoriteSeat[];
    return rows.sort((a, b) => a.sortNo - b.sortNo);
  }

  async addFavorite(seat: FavoriteSeat): Promise<void> {
    const objectStore = await this.store(STORE_FAVS, "readwrite");
    objectStore.put(seat);
    await transactionDone(objectStore.transaction);
  }

  async removeFavorite(devId: string): Promise<void> {
    const objectStore = await this.store(STORE_FAVS, "readwrite");
    objectStore.delete(devId);
    await transactionDone(objectStore.transaction);
  }

  async reorderFavorites(orderedIds: string[]): Promise<void> {
    const objectStore = await this.store(STORE_FAVS, "readwrite");
    const all = (await requestToPromise(
      objectStore.getAll(),
    )) as FavoriteSeat[];
    const byId = new Map(all.map((seat) => [seat.devId, seat]));
    for (let index = 0; index < orderedIds.length; index++) {
      const seat = byId.get(orderedIds[index]);
      if (seat) objectStore.put({ ...seat, sortNo: index });
    }
    await transactionDone(objectStore.transaction);
  }

  async getSetting(key: SettingKey): Promise<string | null> {
    const objectStore = await this.store(STORE_SETTINGS, "readonly");
    const row = (await requestToPromise(objectStore.get(key))) as
      | { value: string }
      | undefined;
    return row ? row.value : null;
  }

  async setSetting(key: SettingKey, value: string): Promise<void> {
    const objectStore = await this.store(STORE_SETTINGS, "readwrite");
    objectStore.put({ key, value });
    await transactionDone(objectStore.transaction);
  }

  async getScheduledJob(): Promise<ScheduledJob | null> {
    const objectStore = await this.store(STORE_JOBS, "readonly");
    const rows = (await requestToPromise(
      objectStore.getAll(),
    )) as ScheduledJob[];
    if (!rows.length) return null;
    return rows.sort((a, b) => (b.id ?? 0) - (a.id ?? 0))[0];
  }

  async createScheduledJob(job: ScheduledJob): Promise<ScheduledJob> {
    const objectStore = await this.store(STORE_JOBS, "readwrite");
    const addRequest = objectStore.add(job);
    const id = (await requestToPromise(addRequest)) as number;
    await transactionDone(objectStore.transaction);
    return { ...job, id };
  }

  async updateScheduledJob(
    id: number,
    patch: Partial<ScheduledJob>,
  ): Promise<void> {
    const objectStore = await this.store(STORE_JOBS, "readwrite");
    const current = (await requestToPromise(objectStore.get(id))) as
      | ScheduledJob
      | undefined;
    if (current) {
      objectStore.put({ ...current, ...patch });
      await transactionDone(objectStore.transaction);
    }
  }

  async clearScheduledJobHistory(): Promise<void> {
    const objectStore = await this.store(STORE_JOBS, "readwrite");
    objectStore.clear();
    await transactionDone(objectStore.transaction);
  }
}
