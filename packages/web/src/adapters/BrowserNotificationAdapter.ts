import type {
  NotificationInput,
  NotificationPort,
} from "@easylibary/shared";

/** 浏览器 Notification API 适配器 */
export class BrowserNotificationAdapter implements NotificationPort {
  show(input: NotificationInput): void {
    if (!("Notification" in window)) return;
    void this.notify(input);
  }

  private async notify(input: NotificationInput): Promise<void> {
    let permission = Notification.permission;
    if (permission === "default") {
      permission = await Notification.requestPermission();
    }
    if (permission === "granted") {
      new Notification(input.title, { body: input.body });
    }
  }
}
