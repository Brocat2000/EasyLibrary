"""
独立重新登录脚本：弹出本机 Edge，微信扫码后自动抓取 token/cookie 并写入 auth.json。
逻辑与 server.py 的 do_login 完全一致，但不启动 HTTP 服务，便于 M2 浏览器形态刷新凭证。
用法：python relogin.py
"""
import json
import os
import time

from playwright.sync_api import sync_playwright

SITE = "https://libzw.ustb.edu.cn"
AUTH_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "auth.json")


def main() -> int:
    with sync_playwright() as p:
        browser = p.chromium.launch(
            channel="msedge", headless=False, args=["--start-maximized"]
        )
        ctx = browser.new_context()
        page = ctx.new_page()
        page.goto(SITE, timeout=60000, wait_until="domcontentloaded")
        print("LOGIN_WINDOW_OPENED", flush=True)

        deadline = time.time() + 240
        token = None
        user = None
        while time.time() < deadline:
            try:
                user = page.evaluate(
                    "() => { try { return JSON.parse(sessionStorage.getItem('userInfo')) "
                    "} catch(e){ return null } }"
                )
            except Exception:
                user = None
            if user and user.get("token"):
                token = user["token"]
                break
            time.sleep(1)

        if not token:
            print("LOGIN_TIMEOUT", flush=True)
            browser.close()
            return 1

        cookies = ctx.cookies()
        cookie_str = "; ".join(
            f"{c['name']}={c['value']}"
            for c in cookies
            if "libzw" in (c.get("domain") or "")
        )
        data = {
            "token": token,
            "cookie": cookie_str,
            "accNo": user.get("accNo"),
            "trueName": user.get("trueName") or user.get("userName") or "",
            "savedAt": time.strftime("%Y-%m-%d %H:%M:%S"),
        }
        with open(AUTH_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        print("LOGIN_OK:", data["trueName"], flush=True)
        browser.close()
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
