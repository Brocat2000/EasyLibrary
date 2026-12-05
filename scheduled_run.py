#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
定时选座执行脚本 —— 由 Windows 计划任务在指定时间以无窗口方式（pythonw）启动
流程：读取待执行任务 -> 后端一键选座 -> 回写结果 -> 删除计划任务 -> 原生通知
独立运行，不依赖本地 HTTP 服务是否开启。
"""
import os
import sys

# 计划任务的默认工作目录可能是 system32，这里显式加入脚本所在目录以 import server
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import server


def send_notify(title, message):
    """调用 PS5.1 原生 toast（进通知中心）"""
    ps51 = os.path.join(os.environ.get("WINDIR", r"C:\Windows"),
                        "System32", "WindowsPowerShell", "v1.0", "powershell.exe")
    p = server.subprocess.run(
        [ps51, "-NoProfile", "-ExecutionPolicy", "Bypass",
         "-File", server.NOTIFY_PS_FILE, "-Title", title, "-Message", message],
        capture_output=True, text=True, timeout=30)
    return (p.stdout or "").strip()


def main():
    server.setup_logging()
    log = server.log
    log.info("===== 定时选座脚本被计划任务唤醒 =====")

    job = server.get_scheduled_job()
    pending = job.get("data")
    if not pending:
        log.warning("没有待执行的定时任务，脚本退出并清理可能残留的系统任务")
        server.schtasks_delete()
        return

    begin, end = pending["begin"], pending["end"]
    log.info("读取任务 id=%s，计划触发 %s %s，预约时段 %s ~ %s",
             pending["id"], pending["runDate"], pending["runTime"], begin, end)

    # 后端一键选座（按偏好顺序、失败顺延）
    status, seat_name, message = server.backend_one_click_pick(begin, end)
    log.info("一键选座结果 status=%s seat=%s message=%s", status, seat_name, message)

    # 回写结果到库
    server.mark_job_result(status, seat_name, message)

    # 一次性任务已结束，删除系统计划任务定义
    server.schtasks_delete()

    # 原生通知（无论主程序是否开启）
    title = "定时选座" + ("成功" if status == "success" else "未能完成")
    try:
        log.info("通知发送结果: %s", send_notify(title, message))
    except Exception as e:
        log.error("通知发送异常: %s", e)

    log.info("===== 定时选座脚本结束 =====")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        try:
            server.log.exception("定时选座脚本未预期异常: %s", e)
        except Exception:
            pass
        raise
