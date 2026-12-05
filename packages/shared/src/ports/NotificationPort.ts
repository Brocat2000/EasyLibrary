/** 通知类型 */
export type NotificationKind = "info" | "success" | "error";

/** 通知输入 */
export interface NotificationInput {
  title: string;
  body: string;
  kind?: NotificationKind;
}

/** 通知端口 */
export interface NotificationPort {
  show(input: NotificationInput): void;
}
