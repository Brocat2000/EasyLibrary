import type { NotificationInput, NotificationPort } from "@easylibary/shared";

/** 记录通知调用的 mock */
export class MockNotification implements NotificationPort {
  readonly calls: NotificationInput[] = [];

  show(input: NotificationInput): void {
    this.calls.push(input);
  }
}
