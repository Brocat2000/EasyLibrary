#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
北科大图书馆选座助手 —— 本地服务
- 首次使用点“登录”，会弹出浏览器窗口，用微信扫码完成统一身份认证
- 登录态（token）只保存在本机 目录下的 auth.json，不会上传任何地方
- 所有座位/预约请求都转发到校内 https://libzw.ustb.edu.cn/ic-web
"""
import glob
import json
import logging
import logging.handlers
import os
import re
import sqlite3
import ssl
import subprocess
import sys
import threading
import time
import urllib.parse
import urllib.request
from contextlib import closing
from datetime import datetime, timedelta
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from concurrent.futures import ThreadPoolExecutor

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
WEB_DIR = os.path.join(BASE_DIR, "web")
AUTH_FILE = os.path.join(BASE_DIR, "auth.json")
DB_FILE = os.path.join(BASE_DIR, "seats.db")
DATASHEET_FILE = os.path.join(BASE_DIR, "datasheet.txt")
PORT = int(os.environ.get("SEAT_TOOL_PORT", "8765"))

# ---- 定时选座（Windows 计划任务）相关 ----
SCHED_TASK_NAME = "EasyLibary_SeatPick"
SCHED_RUN_FILE = os.path.join(BASE_DIR, "scheduled_run.py")
NOTIFY_PS_FILE = os.path.join(BASE_DIR, "notify.ps1")

def _find_pythonw():
    """选无窗口解释器 pythonw.exe；优先当前解释器同目录，回退固定安装路径"""
    cand = os.path.join(os.path.dirname(sys.executable), "pythonw.exe")
    if os.path.exists(cand):
        return cand
    fixed = r"C:\Users\15368\AppData\Local\Programs\Python\Python313\pythonw.exe"
    return fixed if os.path.exists(fixed) else sys.executable

PYTHONW = _find_pythonw()

SITE = "https://libzw.ustb.edu.cn"
API = SITE + "/ic-web"

# 使用系统默认证书校验（默认即校验主机名与证书链），不再关闭验证
ssl_ctx = ssl.create_default_context()

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")

# --------------------------------------------------------------------------
# 日志：控制台 + 文件双输出，文件轮转，敏感信息脱敏
# --------------------------------------------------------------------------
LOG_DIR = os.path.join(BASE_DIR, "logs")
LOG_FILE = os.path.join(LOG_DIR, "seat.log")
# 控制台级别可用环境变量 SEAT_LOG_LEVEL 调整（DEBUG/INFO/WARNING/ERROR），默认 INFO；
# 文件始终记录 DEBUG 级别，便于事后排查
LOG_LEVEL = os.environ.get("SEAT_LOG_LEVEL", "INFO").upper()

_SENSITIVE_KEYS = ("token", "cookie", "captcha", "password", "passwd", "openid", "open_id")


def redact_sensitive(obj):
    """递归把敏感字段的值替换为 ***，用于安全记录请求/响应体"""
    if isinstance(obj, dict):
        out = {}
        for k, v in obj.items():
            if isinstance(k, str) and k.lower() in _SENSITIVE_KEYS:
                out[k] = "***"
            else:
                out[k] = redact_sensitive(v)
        return out
    if isinstance(obj, list):
        return [redact_sensitive(v) for v in obj]
    return obj


def setup_logging():
    os.makedirs(LOG_DIR, exist_ok=True)
    console_level = getattr(logging, LOG_LEVEL, logging.INFO)
    logger = logging.getLogger("seat")
    logger.setLevel(logging.DEBUG)
    logger.propagate = False
    if logger.handlers:  # 防止重复初始化叠加 handler
        return logger

    fmt = logging.Formatter(
        "%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S")

    ch = logging.StreamHandler(sys.stderr)
    ch.setLevel(console_level)
    ch.setFormatter(fmt)

    fh = logging.handlers.RotatingFileHandler(
        LOG_FILE, maxBytes=2 * 1024 * 1024, backupCount=5, encoding="utf-8")
    fh.setLevel(logging.DEBUG)
    fh.setFormatter(fmt)

    logger.addHandler(ch)
    logger.addHandler(fh)
    return logger


log = logging.getLogger("seat")

_auth_lock = threading.Lock()
_db_lock = threading.Lock()


# --------------------------------------------------------------------------
# 登录态
# --------------------------------------------------------------------------
def load_auth():
    try:
        with open(AUTH_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def save_auth(data):
    with open(AUTH_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def clear_auth():
    if os.path.exists(AUTH_FILE):
        os.remove(AUTH_FILE)


def build_headers(auth):
    h = {
        "User-Agent": UA,
        "Accept": "application/json, text/plain, */*",
        "Content-Type": "application/json; charset=UTF-8",
        "X-Requested-With": "XMLHttpRequest",
        "Origin": SITE,
        "Referer": SITE + "/",
        "lan": "1",
    }
    if auth and auth.get("token"):
        h["token"] = auth["token"]
    if auth and auth.get("cookie"):
        h["Cookie"] = auth["cookie"]
    return h


# --------------------------------------------------------------------------
# 本机 SQLite：插座标注（plug_tags）+ 喜爱座位（fav_seats）+ 设置（settings）
# --------------------------------------------------------------------------
# 设置项默认值：map_extract_enabled 控制空库启动时是否自动从平面图提取，默认关
DEFAULT_SETTINGS = {"map_extract_enabled": "0"}


def db_conn():
    conn = sqlite3.connect(DB_FILE, timeout=15)
    conn.row_factory = sqlite3.Row
    return conn


def get_setting(key, default=None):
    with closing(db_conn()) as c, c:
        row = c.execute("SELECT value FROM settings WHERE key=?", (key,)).fetchone()
    return row["value"] if row else default


def get_settings():
    with closing(db_conn()) as c, c:
        rows = c.execute("SELECT key, value FROM settings").fetchall()
    out = dict(DEFAULT_SETTINGS)
    for r in rows:
        out[r["key"]] = r["value"]
    return out


def set_setting(key, value):
    with _db_lock, closing(db_conn()) as c, c:
        c.execute("""INSERT INTO settings (key, value) VALUES (?,?)
                     ON CONFLICT(key) DO UPDATE SET value=excluded.value""",
                  (key, str(value)))
    log.info("设置已更新 %s=%s", key, value)
    return get_settings()


def _import_plugmap_rows():
    """遍历 web/plugmap，返回出厂默认行（dev_id, plug, dev_name, room_id, 'map', stamp）"""
    stamp = time.strftime("%Y-%m-%d %H:%M:%S")
    out_rows = []
    for f in sorted(glob.glob(os.path.join(WEB_DIR, "plugmap", "*.json"))):
        if os.path.basename(f).startswith("_"):
            continue
        try:
            with open(f, "r", encoding="utf-8") as fh:
                d = json.load(fh)
        except Exception:
            continue
        for s in d.get("seats") or []:
            plug = s.get("plug")
            if plug not in ("P", "N"):
                continue
            out_rows.append((str(s.get("devId")), 1 if plug == "P" else 0,
                             s.get("name") or "", str(d.get("roomId") or ""), "map", stamp))
    return out_rows


def init_db():
    with closing(db_conn()) as c, c:
        c.execute("""CREATE TABLE IF NOT EXISTS plug_tags (
            dev_id      TEXT PRIMARY KEY,
            plug        INTEGER NOT NULL,
            dev_name    TEXT,
            room_id     TEXT,
            source      TEXT,
            updated_at  TEXT
        )""")
        c.execute("CREATE INDEX IF NOT EXISTS idx_plug_tags_room ON plug_tags(room_id)")
        c.execute("""CREATE TABLE IF NOT EXISTS fav_seats (
            dev_id      TEXT PRIMARY KEY,
            dev_name    TEXT,
            room_id     TEXT,
            room_name   TEXT,
            sort_no     INTEGER,
            added_at    TEXT
        )""")
        c.execute("""CREATE TABLE IF NOT EXISTS settings (
            key     TEXT PRIMARY KEY,
            value   TEXT
        )""")
        c.execute("""CREATE TABLE IF NOT EXISTS scheduled_jobs (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            task_name   TEXT UNIQUE,
            run_date    TEXT,
            run_time    TEXT,
            begin_time  TEXT,
            end_time    TEXT,
            status      TEXT,
            seat_name   TEXT,
            message     TEXT,
            notified    INTEGER DEFAULT 0,
            created_at  TEXT,
            updated_at  TEXT
        )""")
        # 写入默认设置（INSERT OR IGNORE，不覆盖用户已改的值）
        for k, v in DEFAULT_SETTINGS.items():
            c.execute("INSERT OR IGNORE INTO settings (key, value) VALUES (?,?)", (k, v))
        n = c.execute("SELECT COUNT(*) FROM plug_tags").fetchone()[0]

    if n > 0:
        log.info("标注库已有 %d 条记录", n)
        return

    # 空库：仅当平面图提取开关打开时才自动导入（默认关）
    if get_setting("map_extract_enabled") == "1":
        rows = _import_plugmap_rows()
        if rows:
            with closing(db_conn()) as c, c:
                c.executemany("INSERT OR REPLACE INTO plug_tags VALUES (?,?,?,?,?,?)", rows)
        log.info("已从平面图识别数据初始化 %d 条标注", len(rows))
    else:
        log.info("标注库为空且平面图自动提取开关为关，跳过自动导入")


def reset_plugs_to_default():
    """主动恢复出厂默认：用 web/plugmap 数据整体重置 plug_tags（source=map）"""
    rows = _import_plugmap_rows()
    with _db_lock, closing(db_conn()) as c, c:
        c.execute("DELETE FROM plug_tags")
        c.executemany("INSERT INTO plug_tags VALUES (?,?,?,?,?,?)", rows)
    log.info("已恢复默认平面图插座数据 %d 条", len(rows))
    return tags_all()


def parse_datasheet(path=None):
    """解析 datasheet，返回带电源座位的 dev_name 集合（如 {'F3B075', ...}）"""
    path = path or DATASHEET_FILE
    seats = set()
    cur = None
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line == "datasheet":
                continue
            m = re.match(r"^(F\d[A-Z])[：:]?$", line)
            if m:
                cur = m.group(1)
                continue
            if cur and re.fullmatch(r"\d{3}", line):
                seats.add(cur + line)
    return seats


def import_datasheet(path=None):
    """用 datasheet 权威数据更新全部座位的 plug 状态，source=sheet；返回统计"""
    sheet_seats = parse_datasheet(path)
    stamp = time.strftime("%Y-%m-%d %H:%M:%S")
    with closing(db_conn()) as c, c:
        rows = c.execute("SELECT dev_id, dev_name, room_id FROM plug_tags").fetchall()
        existing_names = {r["dev_name"] for r in rows}
        invalid = sorted(sheet_seats - existing_names)
        out_rows = []
        for r in rows:
            has_plug = 1 if r["dev_name"] in sheet_seats else 0
            out_rows.append((r["dev_id"], has_plug, r["dev_name"], r["room_id"], "sheet", stamp))

    with _db_lock, closing(db_conn()) as c, c:
        c.executemany("""INSERT INTO plug_tags (dev_id, plug, dev_name, room_id, source, updated_at)
                         VALUES (?,?,?,?,?,?)
                         ON CONFLICT(dev_id) DO UPDATE SET
                             plug=excluded.plug,
                             source=excluded.source,
                             updated_at=excluded.updated_at""", out_rows)
    plug1 = sum(1 for r in out_rows if r[1] == 1)
    log.info("datasheet 集成完成：共 %d 座，带电源 %d，无效编号 %d 个 %s",
             len(out_rows), plug1, len(invalid), invalid)
    result = tags_all()
    result["invalid"] = invalid
    result["plugCount"] = plug1
    return result


def tag_set_one(dev_id, plug):
    """用户手动标记单个座位有/无插座，source=user"""
    if plug not in (0, 1):
        return {"code": -1, "message": "plug 必须是 0 或 1"}
    stamp = time.strftime("%Y-%m-%d %H:%M:%S")
    with _db_lock, closing(db_conn()) as c, c:
        cur = c.execute("SELECT dev_id FROM plug_tags WHERE dev_id=?",
                        (str(dev_id),)).fetchone()
        if not cur:
            return {"code": -1, "message": "座位不存在"}
        c.execute("""UPDATE plug_tags SET plug=?, source='user', updated_at=?
                     WHERE dev_id=?""", (plug, stamp, str(dev_id)))
    log.info("手动标记座位 dev=%s plug=%d", dev_id, plug)
    return tags_all()


def tags_all():
    with closing(db_conn()) as c, c:
        rows = c.execute(
            "SELECT dev_id, plug, dev_name, room_id, source, updated_at FROM plug_tags"
        ).fetchall()
    data = {r["dev_id"]: r["plug"] for r in rows}
    sources = {}
    for r in rows:
        key = r["source"] or "unknown"
        sources[key] = sources.get(key, 0) + 1
    return {"code": 0, "count": len(rows), "data": data, "sources": sources}


def tags_upsert(tags, room_id=None, source="map", name_map=None):
    """tags: {devId: 1|0}；批量写库，返回实际写入条数"""
    if not isinstance(tags, dict):
        return {"code": -1, "message": "参数 tags 必须是对象"}
    name_map = name_map or {}
    stamp = time.strftime("%Y-%m-%d %H:%M:%S")
    rows = []
    for k, v in tags.items():
        try:
            plug = int(v)
        except Exception:
            continue
        if plug not in (0, 1):
            continue
        rows.append((str(k), plug, name_map.get(str(k)) or None,
                     str(room_id) if room_id else None, source, stamp))
    if not rows:
        return {"code": -1, "message": "没有可写入的标注"}

    with _db_lock, closing(db_conn()) as c, c:
        c.executemany("""INSERT INTO plug_tags (dev_id, plug, dev_name, room_id, source, updated_at)
                         VALUES (?,?,?,?,?,?)
                         ON CONFLICT(dev_id) DO UPDATE SET
                             plug=excluded.plug,
                             dev_name=COALESCE(excluded.dev_name, plug_tags.dev_name),
                             room_id=COALESCE(excluded.room_id, plug_tags.room_id),
                             source=excluded.source,
                             updated_at=excluded.updated_at""", rows)
        total = c.execute("SELECT COUNT(*) FROM plug_tags").fetchone()[0]
    return {"code": 0, "written": len(rows), "count": total}


def favs_all():
    with closing(db_conn()) as c, c:
        rows = c.execute("""SELECT dev_id, dev_name, room_id, room_name, sort_no, added_at
                            FROM fav_seats ORDER BY sort_no, added_at""").fetchall()
    return {"code": 0, "data": [{
        "devId": r["dev_id"], "devName": r["dev_name"] or "",
        "roomId": r["room_id"] or "", "roomName": r["room_name"] or "",
        "sortNo": r["sort_no"], "addedAt": r["added_at"] or "",
    } for r in rows]}


def fav_add(dev_id, dev_name, room_id, room_name):
    if not dev_id:
        return {"code": -1, "message": "缺少 devId"}
    stamp = time.strftime("%Y-%m-%d %H:%M:%S")
    with _db_lock, closing(db_conn()) as c, c:
        sort_no = (c.execute("SELECT COALESCE(MAX(sort_no),0) FROM fav_seats").fetchone()[0] or 0) + 1
        c.execute("""INSERT INTO fav_seats (dev_id, dev_name, room_id, room_name, sort_no, added_at)
                     VALUES (?,?,?,?,?,?)
                     ON CONFLICT(dev_id) DO UPDATE SET
                         dev_name=COALESCE(excluded.dev_name, fav_seats.dev_name),
                         room_id=COALESCE(excluded.room_id, fav_seats.room_id),
                         room_name=COALESCE(excluded.room_name, fav_seats.room_name)""",
                  (str(dev_id), dev_name or None, str(room_id) if room_id else None,
                   room_name or None, sort_no, stamp))
    return favs_all()


def fav_remove(dev_id):
    if not dev_id:
        return {"code": -1, "message": "缺少 devId"}
    with _db_lock, closing(db_conn()) as c, c:
        c.execute("DELETE FROM fav_seats WHERE dev_id=?", (str(dev_id),))
    return favs_all()


def fav_reorder(ordered_ids):
    """按传入的 devId 顺序重写 sort_no（1..N），用于偏好排序"""
    if not isinstance(ordered_ids, list):
        return {"code": -1, "message": "参数必须是 devId 数组"}
    with _db_lock, closing(db_conn()) as c, c:
        for i, dev_id in enumerate(ordered_ids, start=1):
            c.execute("UPDATE fav_seats SET sort_no=? WHERE dev_id=?",
                      (i, str(dev_id)))
    log.info("偏好顺序已重排，共 %d 项", len(ordered_ids))
    return favs_all()


# --------------------------------------------------------------------------
# 定时选座：Windows 计划任务 + 本地持久化
# 一次性任务，仅在用户交互式登录时运行（/IT）；关机/未登录错过后不补跑
# --------------------------------------------------------------------------
def _run_process(args):
    """运行外部进程，返回 (returncode, stdout, stderr)，不经过 shell"""
    log.debug("执行外部命令: %s", redact_sensitive(args))
    p = subprocess.run(args, capture_output=True, text=True, encoding="gbk",
                       errors="ignore", timeout=60)
    return p.returncode, (p.stdout or "").strip(), (p.stderr or "").strip()


def schtasks_exists():
    """计划任务在系统中是否已注册"""
    rc, out, err = _run_process(["schtasks", "/Query", "/TN", SCHED_TASK_NAME])
    return rc == 0


def schtasks_create(run_date, run_time):
    """创建一次性、交互式（无需密码）、有限权限的计划任务"""
    tr = '"{py}" "{script}"'.format(py=PYTHONW, script=SCHED_RUN_FILE)
    sd = run_date.strftime("%Y/%m/%d")
    st = run_time.strftime("%H:%M")
    rc, out, err = _run_process([
        "schtasks", "/Create", "/TN", SCHED_TASK_NAME, "/TR", tr,
        "/SC", "ONCE", "/SD", sd, "/ST", st,
        "/RL", "LIMITED", "/IT", "/F",
    ])
    if rc != 0:
        log.error("创建计划任务失败 rc=%s out=%s err=%s", rc, out, err)
        return False, (err or out or "创建计划任务失败")
    log.info("计划任务已创建：%s %s 触发", sd, st)
    return True, ""


def schtasks_delete():
    """删除计划任务（幂等，不存在也不报错）"""
    if not schtasks_exists():
        return True
    rc, out, err = _run_process([
        "schtasks", "/Delete", "/TN", SCHED_TASK_NAME, "/F"])
    if rc != 0:
        log.warning("删除计划任务失败 rc=%s err=%s", rc, err)
        return False
    log.info("计划任务已删除：%s", SCHED_TASK_NAME)
    return True


def _job_to_dict(r):
    if not r:
        return None
    return {
        "id": r["id"], "taskName": r["task_name"],
        "runDate": r["run_date"], "runTime": r["run_time"],
        "begin": r["begin_time"], "end": r["end_time"],
        "status": r["status"], "seatName": r["seat_name"],
        "message": r["message"], "notified": r["notified"],
        "createdAt": r["created_at"], "updatedAt": r["updated_at"],
    }


def _load_pending_job(c):
    return c.execute("""SELECT * FROM scheduled_jobs
                        WHERE status='pending' ORDER BY id DESC LIMIT 1""").fetchone()


def reconcile_jobs():
    """核对库与系统计划任务：处理关机错过的 pending 任务（标记 expired 并清理）"""
    now = datetime.now()
    with closing(db_conn()) as c, c:
        row = _load_pending_job(c)
        if not row:
            return
        try:
            trigger = datetime.strptime(row["run_date"] + " " + row["run_time"],
                                        "%Y-%m-%d %H:%M")
        except Exception:
            trigger = now
        if trigger <= now:
            # 触发时间已过仍是 pending：说明当时关机/未登录，任务未执行
            exists = schtasks_exists()
            stamp = now.strftime("%Y-%m-%d %H:%M:%S")
            c.execute("""UPDATE scheduled_jobs
                         SET status='expired', message=?, notified=0, updated_at=?
                         WHERE id=?""",
                      ("到点时电脑未开机或未登录，任务未执行", stamp, row["id"]))
            if exists:
                schtasks_delete()
            log.info("计划任务错过触发时间，标记为 expired id=%s", row["id"])


def get_scheduled_job():
    """返回当前任务（含 pending 与最近一条历史），并先做过期核对"""
    reconcile_jobs()
    with closing(db_conn()) as c, c:
        pending = _load_pending_job(c)
        latest = c.execute("""SELECT * FROM scheduled_jobs
                              ORDER BY id DESC LIMIT 1""").fetchone()
    data = _job_to_dict(pending)
    history = _job_to_dict(latest) if latest and not pending else None
    return {"code": 0, "data": data, "history": history,
            "systemTaskExists": schtasks_exists() if data else False}


def create_scheduled_job(run_date, run_time, begin, end):
    """创建定时任务：先取消旧 pending，再注册系统任务并写库"""
    stamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    try:
        trigger = datetime.strptime(run_date + " " + run_time, "%Y-%m-%d %H:%M")
    except Exception:
        return {"code": -1, "message": "执行日期或时间格式不正确"}
    if trigger <= datetime.now():
        return {"code": -1, "message": "执行时间必须晚于当前时间"}
    # 校验预约时段字符串
    for v in (begin, end):
        try:
            datetime.strptime(v, "%Y-%m-%d %H:%M:%S")
        except Exception:
            return {"code": -1, "message": "预约时段格式不正确"}

    # 同一时间只保留一个任务：先清理旧的 pending 与系统任务
    with closing(db_conn()) as c, c:
        old = _load_pending_job(c)
    if old:
        schtasks_delete()
        with _db_lock, closing(db_conn()) as c, c:
            c.execute("UPDATE scheduled_jobs SET status='cancelled', updated_at=? WHERE id=?",
                      (stamp, old["id"]))

    ok, msg = schtasks_create(trigger.date(), trigger.time())
    if not ok:
        return {"code": -1, "message": msg}

    with _db_lock, closing(db_conn()) as c, c:
        c.execute("""INSERT INTO scheduled_jobs
                     (task_name, run_date, run_time, begin_time, end_time,
                      status, seat_name, message, notified, created_at, updated_at)
                     VALUES (?,?,?,?,?, 'pending', NULL, NULL, 0, ?, ?)""",
                  (SCHED_TASK_NAME, run_date, run_time, begin, end, stamp, stamp))
    log.info("定时选座任务已写入：%s %s，预约 %s ~ %s",
             run_date, run_time, begin, end)
    return get_scheduled_job()


def cancel_scheduled_job():
    """用户手动取消：删除系统任务并标记 cancelled"""
    with closing(db_conn()) as c, c:
        row = _load_pending_job(c)
    if not row:
        return {"code": -1, "message": "没有待执行的任务"}
    schtasks_delete()
    stamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with _db_lock, closing(db_conn()) as c, c:
        c.execute("UPDATE scheduled_jobs SET status='cancelled', updated_at=? WHERE id=?",
                  (stamp, row["id"]))
    log.info("用户取消定时任务 id=%s", row["id"])
    return get_scheduled_job()


def clear_scheduled_job():
    """清除非 pending 的历史记录"""
    with _db_lock, closing(db_conn()) as c, c:
        c.execute("DELETE FROM scheduled_jobs WHERE status != 'pending'")
    log.info("已清除定时任务历史记录")
    return get_scheduled_job()


def mark_job_read():
    """前端查看过结果后，把非 pending 记录标记为已读（notified=1）"""
    with _db_lock, closing(db_conn()) as c, c:
        c.execute("UPDATE scheduled_jobs SET notified=1 WHERE status != 'pending'")
    return get_scheduled_job()


def mark_job_result(status, seat_name, message):
    """供 scheduled_run.py 执行结束后回写结果"""
    stamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with _db_lock, closing(db_conn()) as c, c:
        row = _load_pending_job(c)
        if not row:
            return False
        c.execute("""UPDATE scheduled_jobs
                     SET status=?, seat_name=?, message=?, notified=0, updated_at=?
                     WHERE id=?""",
                  (status, seat_name, message, stamp, row["id"]))
    log.info("定时任务结果已回写：status=%s seat=%s", status, seat_name)
    return True


# --------------------------------------------------------------------------
# 调用校内接口
# --------------------------------------------------------------------------
def api_request(method, path, params=None, body=None):
    url = API + path
    if params:
        clean = {k: v for k, v in params.items() if v not in (None, "")}
        if clean:
            url += ("&" if "?" in url else "?") + urllib.parse.urlencode(clean)

    data = None
    if body is not None:
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")

    log.debug("API 请求 %s %s", method, path)
    if body is not None:
        log.debug("请求体: %s", redact_sensitive(body))

    req = urllib.request.Request(url, data=data, method=method,
                                 headers=build_headers(load_auth()))
    try:
        with urllib.request.urlopen(req, timeout=30, context=ssl_ctx) as r:
            raw = r.read().decode("utf-8", "ignore")
    except urllib.error.HTTPError as e:
        log.warning("HTTP 错误 %s %s: %s", method, path, e)
        raw = e.read().decode("utf-8", "ignore")
    except Exception as e:
        log.warning("网络请求失败 %s %s: %s", method, path, e)
        return {"code": -1, "message": f"网络请求失败: {e}", "data": None}

    try:
        result = json.loads(raw)
        log.debug("API 响应 %s %s code=%s", method, path, result.get("code"))
        return result
    except Exception:
        log.warning("接口返回不是 JSON %s %s", method, path)
        return {"code": -1, "message": "接口返回不是 JSON", "data": raw[:500]}


def fetch_userinfo():
    return api_request("GET", "/auth/userInfo")


# --------------------------------------------------------------------------
# 扫码登录（用本机 Edge 打开系统，用户自己扫码，程序只读取登录后的 token）
# --------------------------------------------------------------------------
LOGIN_STATE = {"running": False, "message": "未登录", "ok": False}


def do_login():
    log.info("开始扫码登录流程")
    with _auth_lock:
        if LOGIN_STATE["running"]:
            return LOGIN_STATE
        LOGIN_STATE.update(running=True, ok=False, message="正在打开登录窗口…")

    def worker():
        try:
            from playwright.sync_api import sync_playwright
        except Exception as e:
            log.warning("缺少 playwright: %s", e)
            LOGIN_STATE.update(running=False, ok=False,
                               message=f"缺少 playwright，请先执行 pip install playwright（{e}）")
            return

        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(channel="msedge", headless=False,
                                            args=["--start-maximized"])
                ctx = browser.new_context()
                page = ctx.new_page()
                page.goto(SITE, timeout=60000, wait_until="domcontentloaded")
                LOGIN_STATE["message"] = "请在弹出的窗口里用微信扫码登录"

                deadline = time.time() + 240
                token = None
                user = None
                while time.time() < deadline:
                    try:
                        user = page.evaluate(
                            "() => { try { return JSON.parse(sessionStorage.getItem('userInfo')) } catch(e){ return null } }")
                    except Exception:
                        user = None
                    if user and user.get("token"):
                        token = user["token"]
                        break
                    time.sleep(1)

                if token:
                    cookies = ctx.cookies()
                    cookie_str = "; ".join(f"{c['name']}={c['value']}" for c in cookies
                                           if "libzw" in (c.get("domain") or ""))
                    save_auth({
                        "token": token,
                        "cookie": cookie_str,
                        "accNo": user.get("accNo"),
                        "trueName": user.get("trueName") or user.get("userName") or "",
                        "savedAt": time.strftime("%Y-%m-%d %H:%M:%S"),
                    })
                    LOGIN_STATE.update(running=False, ok=True,
                                       message=f"登录成功：{user.get('trueName') or ''}".strip())
                    log.info("登录成功：%s", user.get("trueName") or "")
                else:
                    LOGIN_STATE.update(running=False, ok=False, message="登录超时，请重试")
                    log.warning("登录超时，未获取到 token")
                browser.close()
        except Exception as e:
            LOGIN_STATE.update(running=False, ok=False, message=f"登录失败: {e}")
            log.error("登录失败: %s", e)

    threading.Thread(target=worker, daemon=True).start()
    # 等待最多 ~5 分钟
    for _ in range(300):
        if not LOGIN_STATE["running"]:
            break
        time.sleep(1)
    return LOGIN_STATE


# --------------------------------------------------------------------------
# 区域列表：不同版本接口不一致，做多路兜底
# --------------------------------------------------------------------------
ROOM_SOURCES = ["/room/getAll", "/ic/quickSeat", "/home/page/room/idle", "/ic/userinfo", "/seatLab"]


def walk_rooms(obj, out, depth=0):
    """递归在任意 JSON 里找带 roomId / /ic/seat/ 链接的节点，挖出区域"""
    if depth > 6:
        return
    if isinstance(obj, dict):
        rid = obj.get("roomId")
        if rid is not None and isinstance(rid, (int, str)):
            out.append(obj)
        for v in obj.values():
            walk_rooms(v, out, depth + 1)
    elif isinstance(obj, list):
        for v in obj:
            walk_rooms(v, out, depth + 1)
    elif isinstance(obj, str) and "/ic/seat/" in obj:
        tail = obj.split("/ic/seat/")[-1].split("?")[0]
        for part in tail.split(","):
            if part.strip().isdigit():
                out.append({"roomId": int(part.strip()), "roomName": obj})


def normalize_room(raw, source):
    """把各种接口返回的房间对象统一成 {roomId, roomName, labName, kindName,...}"""
    room_id = raw.get("roomId") or raw.get("devId")
    name = (raw.get("roomName") or raw.get("devName") or raw.get("kindName")
            or raw.get("name") or f"区域{room_id}")
    return {
        "roomId": room_id,
        "devId": raw.get("devId"),
        "name": name,
        "labName": raw.get("labName") or "",
        "kindName": raw.get("kindName") or "",
        "campusName": raw.get("campusName") or "",
        # 注意：当前生效的 /room/getAll 不返回这两个字段，会是 0；
        # 前端在拿到 /reserve 真实座位后会回填，以实际座位统计为准
        "totalNum": raw.get("totalNum") or raw.get("seatNum") or 0,
        "idleNum": raw.get("idleNum") or raw.get("freeNum") or 0,
        "openStart": raw.get("openStart") or "",
        "openEnd": raw.get("openEnd") or "",
        "raw": raw,
        "source": source,
    }


def get_rooms():
    last = None
    for path in ROOM_SOURCES:
        res = api_request("GET", path, {"sysKind": 8})
        last = res
        if res.get("code") != 0:
            continue

        data = res.get("data")
        cands = []
        if isinstance(data, list):
            cands = data
        elif isinstance(data, dict):
            for key in ("rooms", "roomList", "list", "data"):
                if isinstance(data.get(key), list):
                    cands = data[key]
                    break

        found = []
        walk_rooms(cands if cands else data, found)
        rooms = []
        for x in found:
            if not isinstance(x, dict) or x.get("roomId") is None:
                continue
            rooms.append(normalize_room(x, path))
        # 去重
        seen, uniq = set(), []
        for r in rooms:
            if r["roomId"] in seen:
                continue
            seen.add(r["roomId"])
            uniq.append(r)
        if uniq:
            return {"code": 0, "data": uniq, "source": path}
    return {"code": -1, "message": (last or {}).get("message", "无法获取区域列表"), "data": []}


# 座位拉取的节流与重试参数（学校接口有频率限制，并发不能高）
SEAT_MAX_WORKERS = 2           # 并发区域数
SEAT_REQUEST_GAP = 0.6         # 相邻真实请求的最小间隔（秒）
SEAT_RETRY_DELAYS = (2, 4, 8)  # 限流/网络错误的退避等待（秒），最多重试 3 次

_seat_rate_lock = threading.Lock()
_seat_last_call = [0.0]


def _is_retryable_error(res):
    """只有限流/网络瞬时失败才值得重试；未登录等业务错误不重试"""
    if res.get("code") == 0:
        return False
    if res.get("code") == -1:
        return True
    msg = str(res.get("message") or "")
    return ("频繁" in msg) or ("稍后" in msg) or ("重试" in msg)


def _throttled_reserve(rid, date):
    """带全局节流的单次 /reserve 请求，保证相邻请求间隔不小于 SEAT_REQUEST_GAP"""
    with _seat_rate_lock:
        wait = SEAT_REQUEST_GAP - (time.monotonic() - _seat_last_call[0])
        if wait > 0:
            time.sleep(wait)
        _seat_last_call[0] = time.monotonic()
    return api_request("GET", "/reserve", {"roomIds": rid, "resvDates": date, "sysKind": 8})


def fetch_one_seat_room(rid, date):
    """单区域拉取；限流/网络错误按 2/4/8 秒指数退避重试"""
    res = _throttled_reserve(rid, date)
    for delay in SEAT_RETRY_DELAYS:
        if res.get("code") == 0 and isinstance(res.get("data"), list):
            return rid, res
        if not _is_retryable_error(res):
            break
        log.warning("座位拉取失败，%d 秒后重试 room=%s: %s",
                    delay, rid, res.get("message"))
        time.sleep(delay)
        res = _throttled_reserve(rid, date)
    return rid, res


def fetch_seats_multi(ids, date):
    """接口只支持单个 roomId，这里低并发逐区域拉取（带节流与退避重试）后合并"""
    results = []
    errors = []

    def one(rid):
        return fetch_one_seat_room(rid, date)

    with ThreadPoolExecutor(max_workers=SEAT_MAX_WORKERS) as ex:
        for rid, res in ex.map(one, ids):
            if res.get("code") == 0 and isinstance(res.get("data"), list):
                results.extend(res["data"])
            else:
                errors.append({"roomId": rid, "code": res.get("code"),
                               "message": res.get("message")})

    if not results and errors:
        # 所有区域都返回“未登录”时透传 300，前端据此自动退出登录态并提示重新登录
        if all(e.get("code") == 300 for e in errors):
            return {"code": 300, "message": errors[0].get("message") or "登录已过期", "data": []}
        return {"code": -1, "message": errors[0].get("message") or "获取座位失败", "data": []}
    return {"code": 0, "data": results, "errors": errors}


def _parse_seat_dt(v):
    """解析座位时间字段（毫秒/秒时间戳或字符串），与前端 parseTime 对齐"""
    if v is None or v == "":
        return None
    if isinstance(v, (int, float)) or (isinstance(v, str) and re.fullmatch(r"\d{11,14}", v)):
        n = float(v)
        if n < 1e12:
            n *= 1000
        return datetime.fromtimestamp(n / 1000)
    if isinstance(v, str):
        for fmt in ("%Y-%m-%d %H:%M:%S", "%Y/%m/%d %H:%M:%S"):
            try:
                return datetime.strptime(v, fmt)
            except Exception:
                pass
        try:
            return datetime.fromisoformat(v)
        except Exception:
            return None
    return None


def seat_window_free(seat, begin_dt, end_dt):
    """判定座位在 [begin,end) 窗口是否可约（复刻前端 analyze 的 free 条件）"""
    if seat.get("openState") == 0:
        return False
    if ((seat.get("devProp") or 0) & 2) == 0 or seat.get("onlyView"):
        return False
    raw = seat.get("resvInfo")
    if raw is None:
        raw = seat.get("resvInfos") or []
    if not isinstance(raw, list):
        raw = [raw]
    for it in raw:
        sb = _parse_seat_dt(it.get("startTime") if it.get("startTime") is not None
                            else it.get("resvBeginTime"))
        se = _parse_seat_dt(it.get("endTime") if it.get("endTime") is not None
                            else it.get("resvEndTime"))
        if not sb or not se:
            continue
        if sb < end_dt and se > begin_dt:   # 与目标窗口重叠
            return False
    return True


def reserve_backend(dev_id, begin_str, end_str):
    """后端直接下单（与 /api/reserve 同一 payload 口径）"""
    auth = load_auth()
    if not (auth and auth.get("token")):
        return {"code": 300, "message": "请先登录"}
    payload = {
        "sysKind": 8, "appAccNo": auth.get("accNo"), "memberKind": 1,
        "resvMember": [auth.get("accNo")],
        "resvBeginTime": begin_str, "resvEndTime": end_str,
        "testName": "", "captcha": "", "resvProperty": 0,
        "resvDev": [dev_id], "memo": "",
    }
    res = api_request("POST", "/reserve", body=payload)
    log.info("后端下单 dev=%s code=%s", dev_id, res.get("code"))
    return res


def backend_one_click_pick(begin_str, end_str):
    """纯后端一键选座：按偏好顺序选第一个窗口可约座位，下单失败自动顺延。
    返回 (status, seat_name, message)"""
    log.info("后端一键选座开始：%s ~ %s", begin_str, end_str)
    auth = load_auth()
    if not (auth and auth.get("token")):
        return "failed", None, "登录态缺失或已过期，请重新登录后再试"
    try:
        begin_dt = datetime.strptime(begin_str, "%Y-%m-%d %H:%M:%S")
        end_dt = datetime.strptime(end_str, "%Y-%m-%d %H:%M:%S")
    except Exception:
        return "failed", None, "预约时段格式错误"

    # getAll 不返回 totalNum（前端靠回填），这里对全部区域拉取，0 座区域自然返回空
    rooms = get_rooms()["data"]
    room_ids = [r["roomId"] for r in rooms]
    date = begin_dt.strftime("%Y%m%d")
    seats_res = fetch_seats_multi(room_ids, date)
    if seats_res.get("code") == 300:
        return "failed", None, "登录已过期，请重新登录"
    if seats_res.get("code") != 0:
        return "failed", None, seats_res.get("message") or "拉取座位失败"
    by_id = {str(s.get("devId")): s for s in seats_res["data"]}

    favs = favs_all()["data"]
    if not favs:
        return "failed", None, "收藏（偏好）列表为空，无法一键选座"

    candidates = 0
    for f in favs:
        seat = by_id.get(str(f["devId"]))
        if not seat or not seat_window_free(seat, begin_dt, end_dt):
            continue
        candidates += 1
        name = seat.get("devName") or f.get("devName")
        res = reserve_backend(seat["devId"], begin_str, end_str)
        if res.get("code") == 0:
            return "success", name, "预约成功：%s" % name
        # 下单失败（被抢/冲突）顺延到下一个偏好座位
    if candidates == 0:
        return "failed", None, "偏好座位在所选时段均不可约"
    return "failed", None, "可约座位下单均失败（可能被抢），请稍后重试"


def get_my_reservations(days_ahead=7, days_back=1):
    """我的预约：/reserve/resvInfo（needStatus=8582 = 未开始 + 已开始）"""
    import datetime as _dt
    today = _dt.date.today()
    res = api_request("GET", "/reserve/resvInfo", {
        "beginDate": str(today - _dt.timedelta(days=days_back)),
        "endDate": str(today + _dt.timedelta(days=days_ahead)),
        "needStatus": 8582,
        "page": 1,
        "pageNum": 20,
    })
    if res.get("code") != 0:
        return res
    out = []
    now_ts = time.time() * 1000
    for r in (res.get("data") or []):
        dev = (r.get("resvDevInfoList") or [{}])[0]
        begin, end = r.get("resvBeginTime") or 0, r.get("resvEndTime") or 0
        # 状态判定顺序：取消 > 手动提前结束 > 未开始 > 使用中 > 已结束
        # endEarly=True 表示用户在时段内手动结束（提前签退），不应再显示为“使用中”
        if r.get("resvDelTime"):
            state = "cancelled"
        elif r.get("endEarly"):
            state = "ended"
        elif now_ts < begin:
            state = "pending"
        elif now_ts < end:
            state = "using"
        else:
            state = "ended"
        log.debug("预约 %s 状态判定=%s endEarly=%s",
                  dev.get("devName"), state, r.get("endEarly"))
        out.append({
            "uuid": r.get("uuid"),
            "resvId": r.get("resvId"),
            "devName": dev.get("devName") or "",
            "roomName": dev.get("roomName") or "",
            "devId": dev.get("devId"),
            "roomId": dev.get("roomId"),
            "begin": time.strftime("%Y-%m-%d %H:%M", time.localtime(begin / 1000)) if begin else "",
            "end": time.strftime("%Y-%m-%d %H:%M", time.localtime(end / 1000)) if end else "",
            "beginMs": begin, "endMs": end,
            "state": state,
        })
    out.sort(key=lambda x: x["beginMs"])
    return {"code": 0, "data": out}


def cancel_reservation(uuid):
    """取消未开始的预约：POST /reserve/delete {uuid}"""
    if not uuid:
        return {"code": -1, "message": "缺少预约 uuid"}
    return api_request("POST", "/reserve/delete", body={"uuid": uuid})


def probe_sources():
    out = {}
    for path in ROOM_SOURCES:
        res = api_request("GET", path, {"sysKind": 8})
        d = res.get("data")
        if isinstance(d, list):
            sample = d[:2]
            n = len(d)
        elif isinstance(d, dict):
            sample = {k: (v[:2] if isinstance(v, list) else v) for k, v in list(d.items())[:6]}
            n = len(d)
        else:
            sample, n = d, 0
        out[path] = {"code": res.get("code"), "message": res.get("message"), "len": n, "sample": sample}
    return out


# --------------------------------------------------------------------------
# HTTP 服务
# --------------------------------------------------------------------------
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=WEB_DIR, **kw)

    def log_message(self, fmt, *args):
        log.debug("HTTP %s", fmt % args)

    def _json(self, obj, status=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if not n:
            return {}
        try:
            return json.loads(self.rfile.read(n).decode("utf-8", "ignore"))
        except Exception:
            return {}

    def handle_one_request(self):
        try:
            super().handle_one_request()
        except (ConnectionAbortedError, ConnectionResetError, BrokenPipeError):
            pass

    def end_headers(self):
        # 静态页面/脚本禁止缓存，避免浏览器使用旧版 app.js 导致功能异常
        if not self.path.startswith("/api/"):
            self.send_header("Cache-Control", "no-cache, must-revalidate")
        super().end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        q = dict(urllib.parse.parse_qsl(parsed.query))

        if path == "/favicon.ico":
            # 浏览器会自动请求站点图标；index.html 已用内联 SVG 图标，
            # 这里返回 204 No Content，避免刷 404 日志
            self.send_response(204)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        if path == "/api/probe":
            self._json(probe_sources())
            return

        if path == "/api/status":
            auth = load_auth()
            self._json({
                "loggedIn": bool(auth and auth.get("token")),
                "name": (auth or {}).get("trueName", ""),
                "accNo": (auth or {}).get("accNo", ""),
                "savedAt": (auth or {}).get("savedAt", ""),
                "loginState": LOGIN_STATE,
            })
            return

        if path == "/api/rooms":
            self._json(get_rooms())
            return

        if path == "/api/seats":
            ids = [x.strip() for x in (q.get("roomIds") or "").split(",") if x.strip()]
            date = q.get("date", "")
            if len(ids) <= 1:
                self._json(api_request("GET", "/reserve", {
                    "roomIds": ids[0] if ids else "",
                    "resvDates": date,
                    "sysKind": 8,
                }))
                return
            self._json(fetch_seats_multi(ids, date))
            return

        if path == "/api/raw":
            self._json(api_request("GET", q.get("path", "/auth/userInfo"), q.get("params") and json.loads(q["params"])))
            return

        if path == "/api/now":
            self._json({"now": time.strftime("%Y-%m-%d %H:%M:%S")})
            return

        if path == "/api/tags":
            self._json(tags_all())
            return

        if path == "/api/favs":
            self._json(favs_all())
            return

        if path == "/api/settings":
            self._json({"code": 0, "data": get_settings()})
            return

        if path == "/api/scheduled-job":
            self._json(get_scheduled_job())
            return

        if path == "/api/my":
            auth = load_auth()
            if not (auth and auth.get("token")):
                self._json({"code": 300, "message": "请先登录", "data": []})
                return
            self._json(get_my_reservations())
            return

        return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        body = self._body()

        if path == "/api/login":
            self._json(do_login())
            return

        if path == "/api/logout":
            clear_auth()
            LOGIN_STATE.update(running=False, ok=False, message="未登录")
            self._json({"ok": True})
            return

        if path == "/api/tags":
            # 单条手动标记：body 含 devId + plug 且无批量 tags
            if body.get("devId") is not None and body.get("tags") is None:
                try:
                    plug = int(body.get("plug"))
                except Exception:
                    self._json({"code": -1, "message": "plug 必须是 0 或 1"})
                    return
                self._json(tag_set_one(body.get("devId"), plug))
                return
            self._json(tags_upsert(body.get("tags") or {},
                                   room_id=body.get("roomId"),
                                   source=body.get("source") or "map",
                                   name_map=body.get("names") or {}))
            return

        if path == "/api/favs":
            act = (body.get("action") or "add").lower()
            if act == "reorder":
                self._json(fav_reorder(body.get("order") or []))
            elif act == "remove":
                self._json(fav_remove(body.get("devId")))
            else:
                self._json(fav_add(body.get("devId"), body.get("devName"),
                                   body.get("roomId"), body.get("roomName")))
            return

        if path == "/api/settings":
            key = body.get("key")
            if not key:
                self._json({"code": -1, "message": "缺少 key"})
                return
            self._json({"code": 0, "data": set_setting(key, body.get("value"))})
            return

        if path == "/api/scheduled-job":
            act = (body.get("action") or "create").lower()
            if act == "cancel":
                self._json(cancel_scheduled_job())
            elif act == "clear":
                self._json(clear_scheduled_job())
            elif act == "read":
                self._json(mark_job_read())
            else:
                self._json(create_scheduled_job(
                    body.get("runDate"), body.get("runTime"),
                    body.get("begin"), body.get("end")))
            return

        if path == "/api/plugs/reset":
            self._json(reset_plugs_to_default())
            return

        if path == "/api/plugs/import-sheet":
            self._json(import_datasheet(body.get("path") or None))
            return

        if path == "/api/reserve":
            auth = load_auth()
            if not (auth and auth.get("token")):
                self._json({"code": 300, "message": "请先登录"})
                return
            dev_id = body.get("devId")
            begin = body.get("begin")   # "YYYY-MM-DD HH:mm:ss"
            end = body.get("end")
            if not (dev_id and begin and end):
                self._json({"code": -1, "message": "参数不完整"})
                return
            payload = {
                "sysKind": 8,
                "appAccNo": auth.get("accNo"),
                "memberKind": 1,
                "resvMember": [auth.get("accNo")],
                "resvBeginTime": begin,
                "resvEndTime": end,
                "testName": body.get("title") or "",
                "captcha": body.get("captcha") or "",
                "resvProperty": 0,
                "resvDev": [dev_id],
                "memo": body.get("memo") or "",
            }
            res = api_request("POST", "/reserve", body=payload)
            log.info("提交预约 dev=%s %s ~ %s code=%s",
                     dev_id, begin, end, res.get("code"))
            self._json(res)
            return

        if path == "/api/cancel":
            auth = load_auth()
            if not (auth and auth.get("token")):
                self._json({"code": 300, "message": "请先登录"})
                return
            res = cancel_reservation(body.get("uuid"))
            log.info("取消预约 code=%s", res.get("code"))
            self._json(res)
            return

        self._json({"code": -1, "message": "未知接口"}, 404)


def main():
    setup_logging()
    os.makedirs(WEB_DIR, exist_ok=True)
    log.info("北科大图书馆选座助手启动中…")
    init_db()
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    log.info("服务已启动，请在浏览器打开 http://127.0.0.1:%d", PORT)
    log.info("首次使用请点【登录】，微信扫码即可")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        log.info("服务已停止")


if __name__ == "__main__":
    main()
