import type { FavoriteSeat } from "../models/favorite";
import type { PlugValue, TagUpsertMeta } from "../models/tag";
import type { ScheduledJob } from "../models/scheduledJob";
import type { SettingKey } from "../models/setting";

/**
 * 本地持久化端口。
 * 桌面：better-sqlite3（沿用现有四张表）；Android：Capacitor SQLite 插件。
 */
export interface StoragePort {
  // 标签
  getTags(): Promise<Record<string, PlugValue>>;
  upsertTags(
    tags: Record<string, PlugValue>,
    meta?: TagUpsertMeta,
  ): Promise<void>;
  resetTags(): Promise<void>;

  // 收藏
  getFavorites(): Promise<FavoriteSeat[]>;
  addFavorite(seat: FavoriteSeat): Promise<void>;
  removeFavorite(devId: string): Promise<void>;
  reorderFavorites(orderedIds: string[]): Promise<void>;

  // 设置
  getSetting(key: SettingKey): Promise<string | null>;
  setSetting(key: SettingKey, value: string): Promise<void>;

  // 定时任务记录
  getScheduledJob(): Promise<ScheduledJob | null>;
  createScheduledJob(job: ScheduledJob): Promise<ScheduledJob>;
  updateScheduledJob(id: number, patch: Partial<ScheduledJob>): Promise<void>;
  clearScheduledJobHistory(): Promise<void>;
}
