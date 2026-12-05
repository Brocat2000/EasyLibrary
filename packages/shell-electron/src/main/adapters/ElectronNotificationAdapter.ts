import { Notification } from "electron";
import type { NotificationPort, NotificationInput } from "@easylibary/shared";

/** Electron 原生系统通知端口 */
export class ElectronNotificationAdapter implements NotificationPort {
  show(input: NotificationInput): void {
    if (!Notification.isSupported()) return;
    const notification = new Notification({
      title: input.title,
      body: input.body,
      urgency: input.kind === "error" ? "critical" : "normal",
    });
    notification.show();
  }
}
