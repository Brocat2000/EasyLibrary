import type {
  PlugValue,
  StoragePort,
  TagUpsertMeta,
} from "@easylibary/shared";

/** 批量写入结果 */
export interface BulkTagResult {
  written: number;
  count: number;
}

/** 插座标签应用服务 */
export class TagService {
  constructor(private readonly storage: StoragePort) {}

  all(): Promise<Record<string, PlugValue>> {
    return this.storage.getTags();
  }

  mark(devId: string, plug: PlugValue): Promise<void> {
    return this.storage.upsertTags({ [devId]: plug }, { source: "user" });
  }

  /** 批量写入，返回本次写入条数与当前标签总数 */
  async bulkUpsert(
    tags: Record<string, PlugValue>,
    meta?: TagUpsertMeta,
  ): Promise<BulkTagResult> {
    await this.storage.upsertTags(tags, meta);
    const all = await this.storage.getTags();
    return {
      written: Object.keys(tags).length,
      count: Object.keys(all).length,
    };
  }

  reset(): Promise<void> {
    return this.storage.resetTags();
  }
}
