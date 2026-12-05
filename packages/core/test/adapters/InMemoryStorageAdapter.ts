import type {
  FavoriteSeat,
  PlugValue,
  ScheduledJob,
  SettingKey,
  StoragePort,
  TagUpsertMeta,
} from "@easylibary/shared";

/** 内存版 StoragePort，用于测试与本地浏览器形态 */
export class InMemoryStorageAdapter implements StoragePort {
  private readonly tags = new Map<string, PlugValue>();
  private favorites: FavoriteSeat[] = [];
  private readonly settings = new Map<string, string>();
  private job: ScheduledJob | null = null;
  private nextJobId = 1;

  async getTags(): Promise<Record<string, PlugValue>> {
    return Object.fromEntries(this.tags);
  }

  async upsertTags(
    tags: Record<string, PlugValue>,
    _meta?: TagUpsertMeta,
  ): Promise<void> {
    for (const [devId, plug] of Object.entries(tags)) {
      this.tags.set(String(devId), plug);
    }
  }

  async resetTags(): Promise<void> {
    this.tags.clear();
  }

  async getFavorites(): Promise<FavoriteSeat[]> {
    return [...this.favorites].sort((a, b) => a.sortNo - b.sortNo);
  }

  async addFavorite(seat: FavoriteSeat): Promise<void> {
    if (this.favorites.some((f) => f.devId === seat.devId)) return;
    this.favorites.push(seat);
  }

  async removeFavorite(devId: string): Promise<void> {
    this.favorites = this.favorites.filter((f) => f.devId !== devId);
  }

  async reorderFavorites(orderedIds: string[]): Promise<void> {
    const byId = new Map(this.favorites.map((f) => [f.devId, f]));
    this.favorites = orderedIds
      .map((id, index) => {
        const seat = byId.get(id);
        return seat ? { ...seat, sortNo: index } : null;
      })
      .filter((v): v is FavoriteSeat => v !== null);
  }

  async getSetting(key: SettingKey): Promise<string | null> {
    return this.settings.has(key) ? this.settings.get(key)! : null;
  }

  async setSetting(key: SettingKey, value: string): Promise<void> {
    this.settings.set(key, value);
  }

  async getScheduledJob(): Promise<ScheduledJob | null> {
    return this.job ? { ...this.job } : null;
  }

  async createScheduledJob(job: ScheduledJob): Promise<ScheduledJob> {
    const stored: ScheduledJob = { ...job, id: this.nextJobId++ };
    this.job = stored;
    return { ...stored };
  }

  async updateScheduledJob(id: number, patch: Partial<ScheduledJob>): Promise<void> {
    if (this.job && this.job.id === id) {
      this.job = { ...this.job, ...patch };
    }
  }

  async clearScheduledJobHistory(): Promise<void> {
    this.job = null;
  }
}
