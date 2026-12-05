import { isLibraryClosed, type LoggerPort } from "@easylibary/shared";
import type { AppController } from "../AppController";
import { $, closeSheet, openSheet, toast } from "../utils/dom";

const CLOSED_NOTICE_DISABLED = "library_closed_notice_disabled";

/**
 * 进入主界面后按需显示闭馆提示。
 * 每次启动最多调用一次；座位刷新与视图切换不重复触发。
 */
export async function maybeShowClosedNotice(
  controller: AppController,
  logger: LoggerPort,
  now = new Date(),
): Promise<void> {
  if (!isLibraryClosed(now)) return;

  try {
    const disabled = await controller.app.settings.get(CLOSED_NOTICE_DISABLED);
    if (disabled === "1") {
      logger.info("闭馆提示已永久关闭，本次跳过");
      return;
    }
  } catch (error) {
    // 设置读取失败时仍展示提示，但不能因此阻断主界面初始化。
    logger.error("读取闭馆提示设置失败", error);
  }

  const mask = $<HTMLElement>("#closedNoticeMask");
  const forever = $<HTMLInputElement>("#closedNoticeForever");
  const confirm = $<HTMLButtonElement>("#closedNoticeConfirm");
  forever.checked = false;
  confirm.disabled = false;
  openSheet(mask);
  logger.info("进入闭馆时段，已展示闭馆提示");

  confirm.onclick = async () => {
    confirm.disabled = true;
    try {
      if (forever.checked) {
        await controller.app.settings.set(CLOSED_NOTICE_DISABLED, "1");
        logger.info("用户已永久关闭闭馆提示");
      }
      closeSheet(mask);
    } catch (error) {
      logger.error("保存闭馆提示永久关闭设置失败", error);
      closeSheet(mask);
      toast("本次提示已关闭，但永久关闭设置保存失败", "error");
    } finally {
      confirm.disabled = false;
    }
  };
}
