import type { SettingKey, StoragePort } from "@easylibary/shared";

/** 本地设置应用服务 */
export class SettingService {
  constructor(private readonly storage: StoragePort) {}

  get(key: SettingKey): Promise<string | null> {
    return this.storage.getSetting(key);
  }

  set(key: SettingKey, value: string): Promise<void> {
    return this.storage.setSetting(key, value);
  }
}
