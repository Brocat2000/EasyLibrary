/**
 * @easylibary/shared
 * 领域模型、端口接口、常量与平台无关纯函数工具。
 */

// 常量
export * from "./constants";

// 模型
export * from "./models/common";
export * from "./models/room";
export * from "./models/reservation";
export * from "./models/seat";
export * from "./models/tag";
export * from "./models/favorite";
export * from "./models/setting";
export * from "./models/scheduledJob";
export * from "./models/update";

// 端口
export * from "./ports/StoragePort";
export * from "./ports/AuthPort";
export * from "./ports/RemoteApiPort";
export * from "./ports/NotificationPort";
export * from "./ports/SchedulerPort";
export * from "./ports/ElectronBridge";
export * from "./ports/LoggerPort";

// 工具
export * from "./utils/time";
export * from "./utils/coordinate";
export * from "./utils/planLayout";
export * from "./utils/redact";
