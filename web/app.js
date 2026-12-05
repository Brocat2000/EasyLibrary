/* 北科大图书馆选座助手 —— 前端 */
/* 诊断：任何未捕获的错误/拒绝都直接显示在页面上，定位空白页原因 */
window.addEventListener("error", (e) => {
  const msg = "ERROR: " + e.message + " @ " + (e.filename || "") + ":" + e.lineno + ":" + e.colno;
  document.title = msg;
  if (document.body) document.body.insertAdjacentHTML("afterbegin",
    '<pre style="color:#b23b3b;background:#fff;padding:16px;margin:16px;border:1px solid #b23b3b;border-radius:8px;white-space:pre-wrap;">' + msg + "</pre>");
});
window.addEventListener("unhandledrejection", (e) => {
  const msg = "PROMISE REJECT: " + (e.reason && e.reason.message ? e.reason.message : e.reason);
  document.title = msg;
  if (document.body) document.body.insertAdjacentHTML("afterbegin",
    '<pre style="color:#b23b3b;background:#fff;padding:16px;margin:16px;border:1px solid #b23b3b;border-radius:8px;white-space:pre-wrap;">' + msg + "</pre>");
});

const LEGACY_TAG_KEY = "ustb-seat-plugs";   // 旧版本本机标注，一次性迁移进数据库
const FOLD_KEY = "ustb-room-folded";        // 折叠的区域 roomId 列表
const VIEW_KEY = "ustb-view-mode";          // 视图模式：grid 窗格 / plan 平面图
const $ = (id) => document.getElementById(id);

const state = {
  loggedIn: false,
  rooms: [],
  seats: [],            // 最近一次拿到的座位
  filter: "all",
  roomId: "",
  date: "",
  begin: null,          // Date
  end: null,            // Date
  pendingSeat: null,
  lastRaw: null,
  loading: false,
  tags: {},             // 插座标注 { devId: 1|0 }，来自 seats.db
  tagsReady: false,
  favs: [],             // 喜爱座位 [{devId, devName, roomId, roomName}]
  job: null,            // 定时选座任务（pending）
  jobHistory: null,     // 最近一条定时任务历史
  viewMode: "grid",     // grid 窗格视图 / plan 平面图视图
};

/* ---------------- 工具 ---------------- */
function toast(msg, kind) {
  const t = $("toast");
  t.textContent = msg;
  t.className = "toast show" + (kind ? " " + kind : "");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.className = "toast"), 2600);
}

function pad(n) { return String(n).padStart(2, "0"); }
function ymd(d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
function ymdDash(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function hm(d) { return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }
function full(d) { return `${ymdDash(d)} ${hm(d)}:00`; }

function parseTime(v) {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number" || /^\d{11,14}$/.test(String(v))) {
    const n = Number(v);
    return new Date(n < 1e12 ? n * 1000 : n);        // 毫秒/秒都兼容
  }
  const d = new Date(String(v).replace(/-/g, "/"));
  return isNaN(d.getTime()) ? null : d;
}

/* ---------------- 插座标注（来自 seats.db） ---------------- */
function tagOf(devId) {
  const t = state.tags[String(devId)];
  return t === 1 ? "yes" : t === 0 ? "no" : "unknown";
}

/* 从数据库拉全部标注；首次顺便把旧 localStorage 标注迁移进去 */
async function loadTagsFromDb() {
  try {
    const res = await api("/api/tags");
    if (res && res.code === 0) {
      state.tags = res.data || {};
      state.tagsReady = true;
    }
  } catch (e) { /* 数据库不可用时按空处理 */ }

  let legacy = {};
  try { legacy = JSON.parse(localStorage.getItem(LEGACY_TAG_KEY)) || {}; } catch (e) { legacy = {}; }
  const toSend = {};
  for (const k of Object.keys(legacy)) {
    if (state.tags[k] === undefined) toSend[k] = legacy[k];
  }
  if (Object.keys(toSend).length) {
    await pushTags(toSend, null, "import");
    state.tags = Object.assign({}, state.tags, toSend);
  }
  localStorage.removeItem(LEGACY_TAG_KEY);
}

/* 批量写入数据库，成功后同步内存 */
async function pushTags(tags, roomId, source, names) {
  const res = await api("/api/tags", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tags, roomId: roomId || null, source: source || "map", names: names || {} }),
  });
  if (res && res.code === 0) {
    for (const k of Object.keys(tags)) state.tags[String(k)] = Number(tags[k]);
    state.tagsReady = true;
  }
  return res;
}

/* 手动标记单个座位有/无插座（source=user），成功后同步内存并刷新 */
async function markPlug(seat, plug) {
  const res = await api("/api/tags", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ devId: seat.devId, plug }),
  });
  if (res && res.code === 0) {
    state.tags[String(seat.devId)] = plug;
    renderRooms();
    renderFavs();
    toast(plug === 1 ? "已标记为有插座" : "已取消插座标记", "ok");
  } else {
    toast((res && res.message) || "操作失败", "error");
  }
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function api(path, opt = {}) {
  // GET 遇到连接拒绝（服务还没就绪）时自动重试 3 次；POST 不重试，避免重复下单
  const isGet = !opt.method || opt.method.toUpperCase() === "GET";
  let res = null, lastErr = null;
  for (let attempt = 0; attempt < (isGet ? 3 : 1); attempt++) {
    try {
      res = await fetch(path, opt);
      lastErr = null;
      break;
    } catch (e) {
      lastErr = e;
      await sleep(400 * (attempt + 1));
    }
  }
  if (lastErr) {
    const data = { code: -1, message: "无法连接本地服务，请确认服务窗口已打开后点「刷新」" };
    state.lastRaw = data;
    return data;
  }
  const data = await res.json().catch(() => ({ code: -1, message: "返回解析失败" }));
  state.lastRaw = data;
  return data;
}

/* ---------------- 时间窗口 ---------------- */
function defaultWindow() {
  const now = new Date();
  const openS = new Date(now); openS.setHours(7, 0, 0, 0);
  const openE = new Date(now); openE.setHours(22, 15, 0, 0);

  let s = new Date(Math.max(now.getTime() + 5 * 60000, openS.getTime()));
  s.setMinutes(Math.ceil(s.getMinutes() / 5) * 5, 0, 0);
  let e = new Date(s.getTime() + 2 * 3600000);
  if (e > openE) e = openE;
  return [s, e];
}

/* 座位对象里预约信息字段既可能是 resvInfo，也可能叫 resvInfos */
function resvList(seat) {
  const raw = seat.resvInfo || seat.resvInfos || [];
  return Array.isArray(raw) ? raw : [raw];
}

/* 把 seat.resvInfo 解析成区间列表 */
function parseResv(seat) {
  return resvList(seat)
    .map(it => {
      const sb = parseTime(it.startTime ?? it.resvBeginTime);
      const se = parseTime(it.endTime ?? it.resvEndTime);
      if (!sb || !se) return null;
      return { sb, se, checked: !!(it.resvStatus & 4), raw: it };
    })
    .filter(Boolean);
}

/* 状态判定：区分「现在有人坐」和「这个时段被约走了」
   - busy     : 该时段冲突的这条记录已签到，且现在正处在这条记录的时间段内 → 正在使用
   - reserved : 该时段有预约，但还没签到（人没来 / 只是占位） → 已被预约
   - free     : 该时段没有任何预约
   - off      : 不可选
   返回：state / hit（与所选窗口冲突的那条）/ nowOcc（此刻被占）/ nowUsing（此刻已签到有人） */
function analyze(seat, b, e) {
  const winB = b || state.begin, winE = e || state.end;
  if (seat.openState === 0) return { state: "off" };
  if (!(((seat.devProp || 0) & 2) !== 0) || seat.onlyView) return { state: "off" };

  const now = new Date();
  const items = parseResv(seat);
  const nowOcc = items.find(i => i.sb <= now && now < i.se) || null;
  const hit = items.find(i => i.sb < winE && i.se > winB) || null;

  let st = "free";
  if (hit) st = (hit.checked && hit.sb <= now && now < hit.se) ? "busy" : "reserved";

  return {
    state: st,
    hit,
    nowOcc,
    nowUsing: !!(nowOcc && nowOcc.checked),
  };
}

/* 兼容旧名 */
function classify(seat, b, e) { return analyze(seat, b, e).state; }

/* 此刻是否空着（此刻没有任何预约压在上面） */
function isFreeNow(seat) { return !analyze(seat).nowOcc; }

function applyWindow() {
  const dash = `${state.date.slice(0, 4)}-${state.date.slice(4, 6)}-${state.date.slice(6, 8)}`;
  const s = $("timeStart").value || "07:00";
  const e = $("timeEnd").value || "22:15";
  state.begin = new Date(`${dash} ${s}:00`);
  state.end = new Date(`${dash} ${e}:00`);
}

const LABEL = { free: "空闲", busy: "正在使用", reserved: "已被预约", off: "不可选" };

/* 座位悬停提示：列出这一天所有的预约段 */
function seatTooltip(seat) {
  const list = parseResv(seat);
  if (!list.length) return `${seat.devName || seat.devId}：这一天没有预约`;
  const now = new Date();
  const segs = list.map(i => {
    const flag = i.sb <= now && now < i.se ? (i.checked ? "使用中" : "占用中") : i.checked ? "已签到" : "已预约";
    return `${hm(i.sb)}–${hm(i.se)} ${flag}`;
  });
  return `${seat.devName || seat.devId}｜` + segs.join(" ／ ");
}

/* ---------------- 渲染 ---------------- */
function renderDayChips() {
  const box = $("dayChips");
  const today = new Date();
  box.innerHTML = "";
  for (let i = 0; i < 3; i++) {
    const d = new Date(today.getTime() + i * 86400000);
    const key = ymd(d);
    const b = document.createElement("button");
    b.className = "chip" + (key === state.date ? " active" : "");
    b.textContent = i === 0 ? "今天" : i === 1 ? "明天" : "后天";
    b.onclick = () => { state.date = key; renderDayChips(); loadSeats(); };
    box.appendChild(b);
  }
}

function renderRooms() {
  const box = $("rooms");
  if (!state.seats.length) {
    box.innerHTML = `<div class="placeholder">${state.loggedIn ? "这个时段没有取到座位数据，换个区域或时段试试" : "点【登录】后即可看到实时座位"}</div>`;
    return;
  }

  // 按区域分组
  const groups = new Map();
  for (const s of state.seats) {
    const key = s.roomId ?? s.labId ?? "all";
    if (!groups.has(key)) {
      const room = state.rooms.find(r => r.roomId === s.roomId || r.devId === s.roomId) || {};
      groups.set(key, { name: room.name || s.roomName || s.labName || "座位区", seats: [] });
    }
    groups.get(key).seats.push(s);
  }

  box.innerHTML = "";
  let freeN = 0, total = 0, plugFree = 0, nowFree = 0, nowUsing = 0;
  // “已标注插座”统计有插座（plug=1）的座位总数，而非全部在库记录数
  const tagged = Object.values(state.tags).filter(v => v === 1).length;
  const RANK = { free: 0, reserved: 1, busy: 2, off: 3 };

  for (const [key, g] of groups) {
    const seats = g.seats
      .map(s => {
        const a = analyze(s);
        if (!a.nowOcc) nowFree++;
        if (a.nowUsing) nowUsing++;
        return { ...s, _st: a.state, _hit: a.hit, _nowOcc: a.nowOcc, _nowUsing: a.nowUsing, _tag: tagOf(s.devId) };
      })
      .sort((a, b) => (RANK[a._st] - RANK[b._st]) ||
        String(a.devName).localeCompare(String(b.devName), "zh", { numeric: true }));

    total += seats.length;
    const free = seats.filter(s => s._st === "free").length;
    freeN += free;
    plugFree += seats.filter(s => s._st === "free" && s._tag === "yes").length;

    // 回填真实区域统计（getAll 接口不返回 totalNum/idleNum，以 /reserve 实际座位为准）
    const roomObj = state.rooms.find(r => r.roomId == key || r.devId == key);
    if (roomObj) {
      roomObj.totalNum = seats.length;
      roomObj.idleNum = seats.filter(s => !s._nowOcc).length;
    }

    const shown = seats.filter(s => {
      if (state.filter === "free") return s._st === "free";
      if (state.filter === "nowfree") return !s._nowOcc;
      if (state.filter === "plug") return s._tag === "yes";
      return true;
    });
    if (!shown.length) continue;

    const card = document.createElement("div");
    card.className = "room-card";
    card.dataset.room = key;
    card.innerHTML = `
      <div class="room-head">
        <div class="room-title">
          <h3>${g.name}</h3>
          <span class="meta">${state.begin ? hm(state.begin) + "–" + hm(state.end) : ""}</span>
        </div>
        <span class="room-tools">
          <span class="room-count">该时段可约 ${free} / ${seats.length}</span>
          <span class="chev">▼</span>
        </span>
      </div>
      <div class="room-body"></div>`;
    const body = card.querySelector(".room-body");

    // 点标题栏折叠/展开（不影响座位点击）
    card.querySelector(".room-head").onclick = () => toggleFold(key);
    // 恢复上次折叠状态
    const foldedNow = loadFolded().has(String(key));
    card.classList.toggle("folded", foldedNow);
    card.querySelector(".room-head").title = foldedNow ? "点击展开" : "点击收起";

    for (const s of shown) {
      const el = document.createElement("div");
      el.className = "seat s-" + s._st;
      let detail = "";
      if (s._st === "busy" && s._hit) detail = `至 ${hm(s._hit.se)}`;
      else if (s._st === "reserved" && s._hit) detail = `${hm(s._hit.sb)}–${hm(s._hit.se)}`;
      else if (s._st === "free" && s._nowOcc) detail = `现在占用`;
      const isFav = state.favs.some(f => String(f.devId) === String(s.devId));
      el.title = seatTooltip(s);
      el.innerHTML = `
        <span class="plug ${s._tag}" title="${s._tag === "yes" ? "有电源" : s._tag === "no" ? "普通座位" : "无数据"}">${s._tag === "yes" ? "⚡" : s._tag === "no" ? "–" : "?"}</span>
        <span class="seat-name">${s.devName || s.devId}</span>
        <span class="seat-state">${LABEL[s._st]}</span>
        ${detail ? `<span class="seat-detail">${detail}</span>` : ""}
        <button class="plug-edit" title="手动标记/取消该座位的插座">${s._tag === "yes" ? "⚡ 取消标记" : "标记有插座"}</button>
        <span class="fav ${isFav ? "on" : ""}" title="收藏/取消收藏">${isFav ? "★" : "☆"}</span>`;
      el.onclick = () => {
        if (s._st === "free") openReserve(s);
        else toast(`${s.devName} ${LABEL[s._st]}${detail ? "（" + detail + "）" : ""}`, "error");
      };
      // 标记按钮独立点击，不触发预约
      el.querySelector(".plug-edit").onclick = (ev) => {
        ev.stopPropagation();
        markPlug(s, s._tag === "yes" ? 0 : 1);
      };
      // 收藏星独立点击，不触发预约
      el.querySelector(".fav").onclick = (ev) => {
        ev.stopPropagation();
        toggleFav(s);
      };
      body.appendChild(el);
    }
    box.appendChild(card);
  }

  $("statNowFree").textContent = nowFree;
  $("statNowUsing").textContent = nowUsing;
  $("statFree").textContent = freeN;
  $("statTotal").textContent = total;
  $("statPlugFree").textContent = plugFree;
  $("statTagged").textContent = tagged;
  $("timeNote").textContent = state.begin
    ? `统计时段：${ymdDash(state.begin)} ${hm(state.begin)} – ${hm(state.end)}；「正在使用」= 此刻已签到在用，「已被预约」= 该时段被约走但人还没签到`
    : "";

  refreshRoomSelect();
  updateFoldBtn();
}

/* 区域下拉：有真实座位数据的区域显示「空闲 x/共 y」，未加载的只显示名称 */
function refreshRoomSelect() {
  const sel = $("roomSelect");
  const current = sel.value;
  sel.innerHTML = '<option value="">全部区域</option>' +
    state.rooms.map(r => {
      const label = r.totalNum
        ? `${r.name}（空闲 ${r.idleNum}/共 ${r.totalNum}）`
        : r.name;
      return `<option value="${r.roomId}">${r.name ? label : r.name}</option>`;
    }).join("");
  sel.value = current;
}

/* ---------------- 数据加载 ---------------- */
async function loadRooms() {
  const res = await api("/api/rooms");
  state.rooms = (res.data || []).filter(r => r.roomId != null);
  const sel = $("roomSelect");
  sel.innerHTML = '<option value="">全部区域</option>' +
    state.rooms.map(r => `<option value="${r.roomId}">${r.name}</option>`).join("");
  sel.value = state.roomId;
}

async function loadSeats() {
  if (!state.loggedIn) return;
  applyWindow();
  $("rooms").innerHTML = '<div class="placeholder">加载中…</div>';

  const roomIds = state.roomId
    ? String(state.roomId)
    : state.rooms.map(r => r.roomId).join(",");

  if (!roomIds) {
    // 区域列表为空时先补拉一次；若仍为空（未登录/网络故障）必须停止，
    // 不能再次调用 loadSeats，否则会无限递归、页面永远“加载中”
    await loadRooms();
    if (!state.rooms.length) {
      $("rooms").innerHTML = '<div class="placeholder">无法获取区域信息，请确认已登录后点右上角「刷新」</div>';
      return;
    }
    return loadSeats();
  }

  const res = await api(`/api/seats?roomIds=${encodeURIComponent(roomIds)}&date=${state.date}`);
  if (res.code === 300) {
    setLoggedIn(false);
    toast("登录已过期，请重新登录", "error");
    return;
  }
  if (res.code !== 0) {
    toast(res.message || "获取座位失败", "error");
    $("rooms").innerHTML = `<div class="placeholder">获取失败：${res.message || ""}<br>点底部“原始数据”查看返回内容</div>`;
    return;
  }
  state.seats = Array.isArray(res.data) ? res.data : [];
  if (!state.seats.length && !state.rooms.length) await loadRooms();
  renderRooms();
  if (state.viewMode === "plan") renderPlanView();
  renderFavs();
  renderDayChips();
}

/* ---------------- 登录 ---------------- */
function setLoggedIn(v, name) {
  state.loggedIn = v;
  $("userChip").textContent = v ? (name || "已登录") : "未登录";
  $("btnLogin").classList.toggle("hidden", v);
  $("btnLogout").classList.toggle("hidden", !v);
}

async function checkStatus() {
  const s = await api("/api/status");
  setLoggedIn(s.loggedIn, s.name);
  return s;
}

async function doLogin() {
  $("btnLogin").disabled = true;
  $("btnLogin").textContent = "登录中…";
  toast("已打开登录窗口，请用微信扫码");
  const r = await api("/api/login", { method: "POST" });
  $("btnLogin").disabled = false;
  $("btnLogin").textContent = "登录";
  if (r.ok) {
    toast("登录成功", "ok");
    await checkStatus();
    await loadRooms();
    await loadSeats();
    await loadMy();
  } else {
    toast(r.message || "登录失败", "error");
  }
}

/* ---------------- 预约 ---------------- */
function openReserve(seat) {
  state.pendingSeat = seat;
  const segs = parseResv(seat);
  const now = new Date();
  const segText = segs.length
    ? segs.map(i => `${hm(i.sb)}–${hm(i.se)}${i.sb <= now && now < i.se ? (i.checked ? "（使用中）" : "（占用）") : i.checked ? "（已签到）" : ""}`).join("；")
    : "这一天没有预约";
  $("sheetTitle").textContent = "确认预约";
  $("sheetBody").innerHTML = `
    <div class="kv"><span>座位</span><b>${seat.devName || seat.devId}</b></div>
    <div class="kv"><span>区域</span><b>${seat.roomName || currentRoomName(seat)}</b></div>
    <div class="kv"><span>日期</span><b>${ymdDash(state.begin)}</b></div>
    <div class="kv"><span>时段</span><b>${hm(state.begin)} – ${hm(state.end)}</b></div>
    <div class="kv"><span>这一天已约</span><b style="font-weight:400">${segText}</b></div>
    <div class="kv"><span>插座</span><b>${tagOf(seat.devId) === "yes" ? "已标注有" : tagOf(seat.devId) === "no" ? "已标注无" : "未标注"}</b></div>`;
  $("sheetMask").classList.remove("hidden");
}

function currentRoomName(seat) {
  const r = state.rooms.find(x => x.roomId === seat.roomId || x.devId === seat.roomId);
  return r ? r.name : "";
}

/* 对指定座位下单，返回是否成功；供手动确认与一键选座复用 */
async function reserveSeat(seat) {
  const res = await api("/api/reserve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ devId: seat.devId, begin: full(state.begin), end: full(state.end) }),
  });
  if (res.code === 0) {
    const id = (res.data && res.data.resvId) ? `（预约号 ${res.data.resvId}）` : "";
    toast("预约成功：" + (seat.devName || "") + id, "ok");
    loadSeats();
    loadMy();
    return true;
  }
  toast(res.message || "预约失败", "error");
  return false;
}

/* 校验当前所选时段是否合法（30–930 分钟、5 分钟粒度、开始早于结束） */
function validateTimeWindow() {
  const mins = (state.end - state.begin) / 60000;
  if (mins < 30) { toast("最短预约 30 分钟", "error"); return false; }
  if (mins > 930) { toast("单次最长 930 分钟（约 15.5 小时）", "error"); return false; }
  if (state.begin.getMinutes() % 5 !== 0 || state.end.getMinutes() % 5 !== 0) {
    toast("时间需为 5 分钟整数倍", "error"); return false;
  }
  if (state.begin >= state.end) { toast("开始时间必须早于结束时间", "error"); return false; }
  return true;
}

async function submitReserve() {
  const seat = state.pendingSeat;
  if (!seat) return;
  if (!validateTimeWindow()) return;

  $("sheetConfirm").disabled = true;
  const ok = await reserveSeat(seat);
  $("sheetConfirm").disabled = false;
  $("sheetMask").classList.add("hidden");
  if (!ok) showDebug();
}

/* ---------------- 我的预约 ---------------- */
async function loadMy() {
  if (!state.loggedIn) {
    $("myList").innerHTML = '<p class="muted">登录后可查看、可取消</p>';
    $("myHint").textContent = "登录后可查看、可取消";
    return;
  }
  const res = await api("/api/my");
  if (res.code === 300) { setLoggedIn(false); return; }
  if (res.code !== 0) {
    $("myList").innerHTML = `<p class="muted">读取失败：${res.message || ""}</p>`;
    return;
  }
  const list = (res.data || []).filter(r => r.state === "pending" || r.state === "using");
  $("myHint").textContent = list.length ? `共 ${list.length} 条进行中` : "暂无进行中的预约";
  if (!list.length) {
    $("myList").innerHTML = '<p class="muted">暂无进行中的预约</p>';
    return;
  }
  $("myList").innerHTML = list.map(r => `
      <div class="my-item">
        <div class="my-main">
          <b class="my-seat">${r.devName || ""}</b>
          <span class="my-room">${r.roomName || ""}</span>
          <span class="my-time">${r.begin} – ${r.end.slice(11)}</span>
          <span class="my-badge ${r.state}">${r.state === "using" ? "使用中" : "未开始"}</span>
        </div>
        ${r.state === "pending" ? `<button class="btn btn-ghost btn-sm" data-uuid="${r.uuid}">取消预约</button>` : ""}
      </div>`).join("");
  $("myList").querySelectorAll("button[data-uuid]").forEach(btn => {
    btn.onclick = () => cancelMy(btn.dataset.uuid, btn);
  });
}

async function cancelMy(uuid, btn) {
  if (!confirm("确定取消这条预约吗？")) return;
  btn.disabled = true;
  btn.textContent = "取消中…";
  const res = await api("/api/cancel", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ uuid }),
  });
  if (res.code === 0) {
    toast("已取消该预约", "ok");
    loadMy();
    loadSeats();
  } else {
    toast(res.message || "取消失败", "error");
    btn.disabled = false;
    btn.textContent = "取消预约";
  }
}

/* ---------------- 喜爱座位（收藏） ---------------- */
function favSeatOf(fav) {
  return state.seats.find(x => String(x.devId) === String(fav.devId)) || null;
}

async function loadFavs() {
  const res = await api("/api/favs");
  if (res && res.code === 0) state.favs = res.data || [];
  renderFavs();
}

function renderFavs() {
  const bar = $("favBar");
  const box = $("favList");
  const favs = state.favs || [];
  if (!favs.length) { bar.classList.add("hidden"); box.innerHTML = ""; return; }
  bar.classList.remove("hidden");

  const STATE_TEXT = { free: "此刻空着", busy: "正在使用", reserved: "已被预约", off: "不可选", unknown: "数据加载中" };
  box.innerHTML = "";
  favs.forEach((f, idx) => {
    const seat = favSeatOf(f);
    const tag = tagOf(f.devId);
    const tagText = tag === "yes" ? "⚡ 有插座" : tag === "no" ? "无插座" : "插座未知";
    let st = "unknown", extra = "";
    if (seat) {
      const a = analyze(seat);
      st = a.state;
      if (st === "busy" && a.hit) extra = "至 " + hm(a.hit.se);
      else if (st === "reserved" && a.hit) extra = hm(a.hit.sb) + "–" + hm(a.hit.se);
    }
    const tile = document.createElement("div");
    tile.className = "fav-tile " + st;
    tile.innerHTML = `
      <button class="tile-x" title="取消收藏">×</button>
      <span class="tile-rank" title="偏好优先级">${idx + 1}</span>
      <span class="tile-seat">${f.devName || f.devId}</span>
      <span class="tile-room">${f.roomName || ""}</span>
      <span class="tile-plug ${tag === "yes" ? "yes" : ""}">${tagText}</span>
      <span class="tile-state"><i class="tile-dot"></i>${STATE_TEXT[st]}${extra ? " " + extra : ""}</span>
      <span class="tile-order">
        <button class="order-btn" data-dir="up" title="上移（提高优先级）" ${idx === 0 ? "disabled" : ""}>▲</button>
        <button class="order-btn" data-dir="down" title="下移（降低优先级）" ${idx === favs.length - 1 ? "disabled" : ""}>▼</button>
      </span>`;

    tile.querySelector(".tile-x").onclick = (ev) => {
      ev.stopPropagation();
      toggleFav({ devId: f.devId }, true);
    };
    tile.querySelectorAll(".order-btn").forEach((b) => {
      b.onclick = (ev) => {
        ev.stopPropagation();
        if (!b.disabled) moveFav(idx, b.dataset.dir === "up" ? -1 : 1);
      };
    });
    tile.onclick = () => {
      if (!seat) { toast("座位数据加载中，请稍后", "error"); return; }
      const a = analyze(seat);
      if (a.state === "free") openReserve(seat);
      else {
        const d = a.hit ? (a.state === "busy" ? "至 " + hm(a.hit.se) : hm(a.hit.sb) + "–" + hm(a.hit.se)) : "";
        toast(`${f.devName} ${STATE_TEXT[a.state]}${d ? " " + d : ""}`, "error");
      }
    };
    box.appendChild(tile);
  });
}

/* 调整偏好顺序：交换相邻两项并同步后端 sort_no */
async function moveFav(idx, delta) {
  const favs = state.favs;
  const j = idx + delta;
  if (j < 0 || j >= favs.length) return;
  [favs[idx], favs[j]] = [favs[j], favs[idx]];
  const order = favs.map(f => f.devId);
  const res = await api("/api/favs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "reorder", order }),
  });
  if (res && res.code === 0) {
    state.favs = res.data || favs;
    renderFavs();
  } else {
    toast((res && res.message) || "排序失败", "error");
  }
}

/* 一键选座：按偏好顺序找第一个「所选时段可约」的有效座位自动下单，失败自动顺延 */
let oneClickBusy = false;
async function oneClickPick() {
  if (oneClickBusy) return;                 // 防重复点击 / 重复下单
  if (!state.loggedIn) return toast("请先登录", "error");
  const favs = state.favs || [];
  if (!favs.length) return toast("偏好列表为空，请先收藏座位", "error");
  if (!validateTimeWindow()) return;

  oneClickBusy = true;
  const btn = $("btnOneClick");
  if (btn) btn.disabled = true;
  try {
    toast("正在刷新座位数据，确保状态最新…");
    await loadSeats();                      // 刷新后 state.seats 最新，favs 顺序不变

    let candidates = 0;
    for (const f of favs) {
      const seat = favSeatOf(f);
      if (!seat) continue;
      if (analyze(seat).state !== "free") continue;   // 非所选时段可约则跳过
      candidates++;
      const ok = await reserveSeat(seat);
      if (ok) return;                                 // 成功即停，杜绝重复下单
      // 下单失败（如被他人抢座），顺延到下一个偏好座位
    }
    toast(candidates === 0 ? "偏好座位在当前时段均不可约" : "可约座位下单均失败，请稍后重试", "error");
  } finally {
    oneClickBusy = false;
    if (btn) btn.disabled = false;
  }
}

async function toggleFav(seat, forceRemove) {
  const devId = String(seat.devId);
  const isFav = state.favs.some(f => String(f.devId) === devId);
  const remove = forceRemove === true || isFav;
  const payload = { action: remove ? "remove" : "add", devId };
  if (!remove) {
    payload.devName = seat.devName || "";
    payload.roomId = seat.roomId || "";
    payload.roomName = currentRoomName(seat);
  }
  const res = await api("/api/favs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (res && res.code === 0) {
    state.favs = res.data || [];
    renderFavs();
    renderRooms();
    toast(remove ? "已取消收藏" : "已收藏：" + (seat.devName || devId), "ok");
  } else {
    toast((res && res.message) || "操作失败", "error");
  }
}

/* ---------------- 区域折叠 ---------------- */
function loadFolded() {
  try { return new Set(JSON.parse(localStorage.getItem(FOLD_KEY)) || []); }
  catch (e) { return new Set(); }
}
function saveFolded(set) { localStorage.setItem(FOLD_KEY, JSON.stringify([...set])); }

function toggleFold(rawKey) {
  const key = String(rawKey);
  const set = loadFolded();
  if (set.has(key)) set.delete(key); else set.add(key);
  saveFolded(set);
  const card = document.querySelector(`.room-card[data-room="${key}"]`);
  if (card) {
    const folded = set.has(key);
    card.classList.toggle("folded", folded);
    const head = card.querySelector(".room-head");
    if (head) head.title = folded ? "点击展开" : "点击收起";
  }
  updateFoldBtn();
}

function foldAll(fold) {
  const set = loadFolded();
  document.querySelectorAll(".room-card[data-room]").forEach(card => {
    const key = card.dataset.room;
    if (fold) set.add(key); else set.delete(key);
    card.classList.toggle("folded", fold);
    const head = card.querySelector(".room-head");
    if (head) head.title = fold ? "点击展开" : "点击收起";
  });
  saveFolded(set);
  updateFoldBtn();
}

function toggleFoldAll() {
  const cards = [...document.querySelectorAll(".room-card[data-room]")];
  const anyOpen = cards.some(c => !c.classList.contains("folded"));
  foldAll(anyOpen);
}

function updateFoldBtn() {
  const btn = $("btnFoldAll");
  if (!btn) return;
  const cards = [...document.querySelectorAll(".room-card[data-room]")];
  const anyOpen = cards.some(c => !c.classList.contains("folded"));
  btn.textContent = anyOpen ? "收起全部" : "展开全部";
}

/* ---------------- 插座数据弹窗（平面图识别，只读 + 写库） ---------------- */
const MAP_CACHE = {};          // plugmap文件名(旧roomId) -> json
const mapState = { curRoomId: "", plugFile: "", data: null };
let _plugSummary = null;       // _summary.json 内容

async function plugSummary() {
  if (_plugSummary) return _plugSummary;
  try {
    const r = await fetch("plugmap/_summary.json");
    _plugSummary = r.ok ? await r.json() : {};
  } catch (e) { _plugSummary = {}; }
  return _plugSummary;
}

/* 当前 roomId -> plugmap 文件名（旧 roomId），通过区域名匹配 */
async function plugFileFor(curRoomId) {
  const cur = state.rooms.find(r => String(r.roomId) === String(curRoomId));
  if (!cur) return null;
  const sum = await plugSummary();
  for (const oldId of Object.keys(sum)) {
    if (sum[oldId].name === cur.name) return oldId;
  }
  return null;
}

async function openMap() {
  const sel = $("mapRoom");
  sel.innerHTML = state.rooms.map(r => `<option value="${r.roomId}">${r.name}</option>`).join("");
  if (!state.rooms.length) { toast("区域还没加载完，稍后再试", "error"); return; }
  const prefer = String(state.roomId || state.rooms[0].roomId);
  sel.value = state.rooms.some(r => String(r.roomId) === prefer) ? prefer : String(state.rooms[0].roomId);
  $("mapMask").classList.remove("hidden");
  await loadMap(sel.value);
}

async function loadMap(curRoomId) {
  mapState.curRoomId = String(curRoomId);
  $("mapDots").innerHTML = "";
  $("mapCount").textContent = "识别中…";
  const plugFile = await plugFileFor(curRoomId);
  if (!plugFile) { $("mapCount").textContent = "这间房没有平面图数据"; return; }
  mapState.plugFile = plugFile;

  let data = MAP_CACHE[plugFile];
  if (!data) {
    const res = await fetch(`plugmap/${plugFile}.json`);
    if (!res.ok) { $("mapCount").textContent = "平面图数据加载失败"; return; }
    data = await res.json();
    MAP_CACHE[plugFile] = data;
  }
  mapState.data = data;
  $("mapImg").src = data.img;
  drawMap();
}

function drawMap() {
  const dots = $("mapDots");
  dots.innerHTML = "";
  const data = mapState.data;
  let p = 0, n = 0;
  for (const s of data.seats) {
    const el = document.createElement("span");
    el.className = "mapdot" + (s.plug === "P" ? "" : " n");
    el.style.left = (s.x / data.w * 100) + "%";
    el.style.top = (s.y / data.h * 100) + "%";
    const inDb = state.tags[String(s.devId)];
    el.title = `${s.name}｜${s.plug === "P" ? "带电源" : "普通"}`
      + (inDb !== undefined ? "（已入库）" : "（未入库）");
    if (s.plug === "P") p++; else n++;
  }
  const saved = data.seats.filter(s => state.tags[String(s.devId)] !== undefined).length;
  $("mapCount").textContent =
    `${data.name}：共 ${data.seats.length} 座｜带电源 ${p}、普通 ${n}｜已入库 ${saved} 座`;
}

async function applyMap() {
  const data = mapState.data;
  if (!data) return;
  const tags = {}, names = {};
  for (const s of data.seats) {
    if (s.plug === "P" || s.plug === "N") {
      tags[String(s.devId)] = s.plug === "P" ? 1 : 0;
      names[String(s.devId)] = s.name;
    }
  }
  // 写入时关联当前真实 roomId
  const res = await pushTags(tags, mapState.curRoomId, "map", names);
  if (!res || res.code !== 0) { toast((res && res.message) || "写入数据库失败", "error"); return; }
  drawMap();
  renderRooms();
  toast(`已写入数据库 ${res.written} 条（当前共 ${res.count} 条）`, "ok");
}

/* ---------------- 插座设置 ---------------- */
async function openSettings() {
  const res = await api("/api/settings");
  const settings = (res && res.data) || {};
  $("setMapExtract").checked = settings.map_extract_enabled === "1";
  $("setMask").classList.remove("hidden");
}

async function onToggleMapExtract(checked) {
  const res = await api("/api/settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key: "map_extract_enabled", value: checked ? "1" : "0" }),
  });
  if (res && res.code === 0) toast("设置已保存", "ok");
  else toast((res && res.message) || "保存失败", "error");
}

async function resetDefaultPlugs() {
  if (!confirm("将用出厂平面图数据覆盖当前全部插座标注，确定恢复默认吗？")) return;
  const res = await api("/api/plugs/reset", { method: "POST" });
  if (res && res.code === 0) {
    state.tags = res.data || {};
    renderRooms();
    renderFavs();
    toast("已恢复默认插座数据", "ok");
  } else {
    toast((res && res.message) || "恢复失败", "error");
  }
}

/* ---------------- 定时选座计划任务 ---------------- */
const JOB_STATUS_TEXT = {
  pending: "待执行", success: "预约成功", failed: "未能完成",
  cancelled: "已取消", expired: "未执行（关机/未登录）",
};

function futureDateISO(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return ymdDash(d);
}

async function loadJob(showUnread) {
  const res = await api("/api/scheduled-job");
  if (!res || res.code !== 0) return;
  state.job = res.data || null;
  state.jobHistory = res.history || null;
  if (showUnread) {
    const h = state.jobHistory;
    if (h && h.notified === 0) {
      toast(h.status === "success"
        ? `定时选座成功：${h.seatName || ""}`
        : `定时选座未能完成：${h.message || ""}`,
        h.status === "success" ? "ok" : "error");
      await api("/api/scheduled-job", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "read" }),
      });
    }
  }
}

async function openJob() {
  await loadJob(false);
  renderJobBody();
  $("jobMask").classList.remove("hidden");
}

function renderJobBody() {
  const job = state.job;
  const hist = state.jobHistory;
  let html = "";

  if (job) {
    html += `
      <div class="job-card">
        <div class="kv"><span>状态</span><b>${JOB_STATUS_TEXT[job.status] || job.status}</b></div>
        <div class="kv"><span>执行时间</span><b>${job.runDate} ${job.runTime}</b></div>
        <div class="kv"><span>预约时段</span><b>${job.begin} ~ ${job.end}</b></div>
      </div>
      <div class="sheet-actions">
        <button class="btn btn-no" id="jobCancelBtn">取消计划任务</button>
      </div>`;
  } else {
    html += `
      <div class="job-form">
        <label class="set-row">
          <div class="set-text"><b>执行日期</b><p>默认提前两天，可自选其他日期</p></div>
          <input type="date" id="jobRunDate" min="${futureDateISO(0)}" value="${futureDateISO(2)}">
        </label>
        <label class="set-row">
          <div class="set-text"><b>执行时间</b><p>默认 06:00</p></div>
          <input type="time" id="jobRunTime" step="60" value="06:00">
        </label>
        <label class="set-row">
          <div class="set-text"><b>预约开始</b><p>开放 07:00 起</p></div>
          <input type="time" id="jobBegin" step="300" value="07:00">
        </label>
        <label class="set-row">
          <div class="set-text"><b>预约结束</b><p>最晚 22:15</p></div>
          <input type="time" id="jobEnd" step="300" value="22:15">
        </label>
      </div>
      <div class="sheet-actions">
        <button class="btn btn-primary" id="jobCreateBtn">创建计划任务</button>
      </div>`;
  }

  if (!job && hist) {
    const ok = hist.status === "success";
    html += `
      <hr class="job-hr">
      <div class="job-card ${ok ? "job-ok" : "job-bad"}">
        <div class="kv"><span>最近结果</span><b>${JOB_STATUS_TEXT[hist.status] || hist.status}</b></div>
        ${hist.seatName ? `<div class="kv"><span>座位</span><b>${hist.seatName}</b></div>` : ""}
        ${hist.message ? `<div class="kv"><span>说明</span><b style="font-weight:400">${hist.message}</b></div>` : ""}
        <div class="kv"><span>时间</span><b>${hist.runDate} ${hist.runTime}</b></div>
      </div>
      <div class="sheet-actions">
        <button class="btn btn-ghost" id="jobClearBtn">清除历史</button>
      </div>`;
  }

  $("jobBody").innerHTML = html;

  const cb = $("jobCreateBtn");
  if (cb) cb.onclick = submitJobCreate;
  const xb = $("jobCancelBtn");
  if (xb) xb.onclick = submitJobCancel;
  const clb = $("jobClearBtn");
  if (clb) clb.onclick = submitJobClear;
}

async function submitJobCreate() {
  const runDate = $("jobRunDate").value;
  const runTime = $("jobRunTime").value;
  const b = $("jobBegin").value;
  const en = $("jobEnd").value;
  if (!runDate || !runTime) return toast("请选择执行日期和时间", "error");
  if (!b || !en) return toast("请选择预约开始和结束时间", "error");
  const trigger = new Date(`${runDate} ${runTime}:00`);
  if (isNaN(trigger) || trigger <= new Date()) return toast("执行时间必须晚于当前时间", "error");
  const begin = `${runDate} ${b}:00`;
  const end = `${runDate} ${en}:00`;
  const res = await api("/api/scheduled-job", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "create", runDate, runTime, begin, end }),
  });
  if (res && res.code === 0) {
    state.job = res.data; state.jobHistory = res.history;
    toast("计划任务已创建", "ok");
    renderJobBody();
  } else {
    toast((res && res.message) || "创建失败", "error");
  }
}

async function submitJobCancel() {
  if (!confirm("确定取消该计划任务吗？")) return;
  const res = await api("/api/scheduled-job", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "cancel" }),
  });
  if (res && res.code === 0) {
    state.job = res.data; state.jobHistory = res.history;
    toast("计划任务已取消", "ok");
    renderJobBody();
  } else {
    toast((res && res.message) || "取消失败", "error");
  }
}

async function submitJobClear() {
  const res = await api("/api/scheduled-job", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "clear" }),
  });
  if (res && res.code === 0) {
    state.job = res.data; state.jobHistory = res.history;
    renderJobBody();
  }
}

/* ---------------- 事件绑定 ---------------- */
/* ---------------- 平面图视图（v1.13） ---------------- */
const planMeta = { loaded: false, data: {} };

async function loadPlanMeta() {
  if (planMeta.loaded) return planMeta.data;
  try {
    const r = await fetch("mapbg/meta.json");
    if (r.ok) planMeta.data = await r.json();
  } catch (e) { console.warn("[plan] 背景图元数据加载失败", e); }
  planMeta.loaded = true;
  return planMeta.data;
}

function switchView(mode) {
  if (mode !== "grid" && mode !== "plan") return;
  state.viewMode = mode;
  localStorage.setItem(VIEW_KEY, mode);
  document.querySelectorAll("#viewSeg .seg-btn").forEach(b =>
    b.classList.toggle("active", b.dataset.view === mode));
  const isPlan = mode === "plan";
  $("rooms").classList.toggle("hidden", isPlan);
  $("planView").classList.toggle("hidden", !isPlan);
  hideSeatPreview(); hideSeatMenu();
  console.log("[view] 切换视图 ->", mode);
  if (isPlan) renderPlanView();
}

/* 解析座位 coordinate："34.241706,2.460850" -> {left, top}（百分比） */
function parseCoordinate(seat) {
  const c = String(seat.coordinate || "").split(",");
  if (c.length < 2) return null;
  const left = parseFloat(c[0]), top = parseFloat(c[1]);
  if (isNaN(left) || isNaN(top)) return null;
  return { left, top };
}

/* 浮层定位：跟随鼠标，自动避免超出视口 */
function positionFloat(el, x, y, gap) {
  const rw = el.offsetWidth, rh = el.offsetHeight;
  let left = x + gap, top = y + gap;
  if (left + rw > window.innerWidth - 8) left = x - rw - gap;
  if (top + rh > window.innerHeight - 8) top = y - rh - gap;
  el.style.left = Math.max(8, left) + "px";
  el.style.top = Math.max(8, top) + "px";
}

/* 该座位今天开放时间内的全部空闲段（基于 resvInfo，复用已抓数据，不重新请求） */
function freeSegments(seat) {
  const dash = `${state.date.slice(0, 4)}-${state.date.slice(4, 6)}-${state.date.slice(6, 8)}`;
  const openB = new Date(`${dash} 07:00:00`);
  const openE = new Date(`${dash} 22:15:00`);
  const busy = parseResv(seat)
    .map(i => ({ b: i.sb < openB ? openB : i.sb, e: i.se > openE ? openE : i.se }))
    .filter(i => i.b < openE && i.e > openB)
    .sort((a, b) => a.b - b.b);
  const merged = [];
  for (const i of busy) {
    const last = merged[merged.length - 1];
    if (last && i.b <= last.e) last.e = new Date(Math.max(last.e.getTime(), i.e.getTime()));
    else merged.push({ b: i.b, e: i.e });
  }
  const free = [];
  let cur = openB;
  for (const m of merged) {
    if (m.b > cur) free.push({ b: cur, e: m.b });
    cur = new Date(Math.max(cur.getTime(), m.e.getTime()));
  }
  if (cur < openE) free.push({ b: cur, e: openE });
  return free;
}

/* 渲染平面图：跟随区域下拉，全部区域时纵向平铺所有房间 */
async function renderPlanView() {
  const box = $("planView");
  if (!state.seats.length) {
    box.innerHTML = `<div class="placeholder">${state.loggedIn ? "这个时段没有取到座位数据，换个区域或时段试试" : "点【登录】后即可看到实时座位"}</div>`;
    return;
  }
  const meta = await loadPlanMeta();
  const groups = new Map();
  for (const s of state.seats) {
    const key = s.roomId ?? s.labId ?? "all";
    if (!groups.has(key)) {
      const room = state.rooms.find(r => r.roomId === s.roomId) || {};
      groups.set(key, { name: room.name || s.roomName || "座位区", seats: [] });
    }
    groups.get(key).seats.push(s);
  }
  box.innerHTML = "";
  let roomCount = 0;
  for (const [key, g] of groups) {
    const m = meta[String(key)];
    const bg = m ? m.img : null;
    const room = document.createElement("div");
    room.className = "plan-room";
    const freeCount = g.seats.filter(s => analyze(s).state === "free").length;
    room.innerHTML = `
      <div class="plan-head">
        <h3>${g.name}</h3>
        <span class="plan-meta">该时段可约 ${freeCount} / ${g.seats.length}</span>
      </div>
      <div class="plan-wrap">
        ${bg ? `<img src="${bg}" alt="${g.name}">` : `<div class="plan-nobg">该房间无背景图</div>`}
        <div class="plan-layer"></div>
      </div>`;
    const layer = room.querySelector(".plan-layer");
    for (const s of g.seats) {
      const coord = parseCoordinate(s);
      if (!coord) continue;
      const a = analyze(s);
      const dot = document.createElement("div");
      dot.className = "plan-seat ps-" + a.state;
      dot.style.left = coord.left + "%";
      dot.style.top = coord.top + "%";
      dot.textContent = s.devName || "";
      dot.addEventListener("mouseenter", (ev) => showSeatPreview(s, ev));
      dot.addEventListener("mouseleave", hideSeatPreview);
      dot.addEventListener("click", (ev) => { ev.stopPropagation(); showSeatMenu(s, ev); });
      layer.appendChild(dot);
    }
    box.appendChild(room);
    roomCount++;
  }
  console.log("[plan] 已渲染房间数:", roomCount);
}

/* 悬停预览：复用已抓数据，鼠标移上去立即显示 */
function showSeatPreview(seat, ev) {
  const p = $("seatPreview");
  const a = analyze(seat);
  const tag = tagOf(seat.devId);
  const segs = freeSegments(seat);
  const segText = segs.length ? segs.map(x => `${hm(x.b)}–${hm(x.e)}`).join("、") : "今日无完整空闲段";
  p.innerHTML = `
    <div class="pv-title">${seat.devName || seat.devId}<span class="pv-room">${currentRoomName(seat)}</span></div>
    <div class="pv-row"><span>所选时段</span><b class="pv-st ${a.state}">${LABEL[a.state]}</b></div>
    <div class="pv-row"><span>此刻状态</span><b>${a.nowOcc ? (a.nowUsing ? "使用中" : "占用中") : "此刻空着"}</b></div>
    <div class="pv-row"><span>电源</span><b>${tag === "yes" ? "有插座 ⚡" : tag === "no" ? "无插座" : "未标注"}</b></div>
    <div class="pv-free">
      <div class="pv-free-head">今日空闲时间段</div>
      <div>${segText}</div>
    </div>`;
  p.classList.remove("hidden");
  positionFloat(p, ev.clientX, ev.clientY, 14);
  console.log("[plan] 悬停预览:", seat.devName);
}

function hideSeatPreview() { $("seatPreview").classList.add("hidden"); }

/* 点击操作菜单：预约 / 收藏 / 带电标记 */
function showSeatMenu(seat, ev) {
  hideSeatPreview();
  const m = $("seatMenu");
  const isFav = state.favs.some(f => String(f.devId) === String(seat.devId));
  const tag = tagOf(seat.devId);
  m.innerHTML = `
    <button class="sm-item" data-act="reserve">📅 预约（选择时段）</button>
    <button class="sm-item" data-act="fav">${isFav ? "☆ 取消收藏" : "★ 收藏"}</button>
    <button class="sm-item" data-act="plug">${tag === "yes" ? "⚡ 取消插座标记" : "🔌 标记有插座"}</button>`;
  m.classList.remove("hidden");
  positionFloat(m, ev.clientX, ev.clientY, 10);
  m.querySelectorAll(".sm-item").forEach(btn => {
    btn.onclick = async () => {
      const act = btn.dataset.act;
      hideSeatMenu();
      console.log("[plan] 座位操作:", seat.devName, "->", act);
      if (act === "reserve") openPlanReserve(seat);
      else if (act === "fav") await toggleFav(seat);
      else if (act === "plug") await markPlug(seat, tag === "yes" ? 0 : 1);
    };
  });
}

function hideSeatMenu() { $("seatMenu").classList.add("hidden"); }

/* 平面图预约：弹窗内单独选择预约时段 */
function openPlanReserve(seat) {
  state.pendingSeat = seat;
  $("planReserveBody").innerHTML = `
    <div class="kv"><span>座位</span><b>${seat.devName || seat.devId}</b></div>
    <div class="kv"><span>区域</span><b>${currentRoomName(seat)}</b></div>
    <div class="kv"><span>日期</span><b>${ymdDash(state.begin)}</b></div>`;
  $("planTimeStart").value = hm(state.begin);
  $("planTimeEnd").value = hm(state.end);
  $("planReserveMask").classList.remove("hidden");
}

async function confirmPlanReserve() {
  const seat = state.pendingSeat;
  if (!seat) return;
  const dash = ymdDash(state.begin);
  const b = new Date(`${dash} ${$("planTimeStart").value}:00`);
  const e = new Date(`${dash} ${$("planTimeEnd").value}:00`);
  const savedB = state.begin, savedE = state.end;
  state.begin = b; state.end = e;
  if (!validateTimeWindow()) { state.begin = savedB; state.end = savedE; return; }
  $("planReserveConfirm").disabled = true;
  const ok = await reserveSeat(seat);
  $("planReserveConfirm").disabled = false;
  $("planReserveMask").classList.add("hidden");
  state.begin = savedB; state.end = savedE;
  if (ok) renderPlanView();
  else showDebug();
}

function showDebug() {
  $("debugBody").textContent = JSON.stringify(state.lastRaw, null, 2).slice(0, 20000);
  $("debugPanel").classList.remove("hidden");
}

function init() {
  state.date = ymd(new Date());

  // 读取上次视图模式并同步切换按钮
  const savedView = localStorage.getItem(VIEW_KEY);
  if (savedView === "plan" || savedView === "grid") state.viewMode = savedView;
  document.querySelectorAll("#viewSeg .seg-btn").forEach(b =>
    b.classList.toggle("active", b.dataset.view === state.viewMode));
  $("viewSeg").addEventListener("click", (e) => {
    const b = e.target.closest(".seg-btn");
    if (b) switchView(b.dataset.view);
  });

  $("filterSeg").addEventListener("click", (e) => {
    const b = e.target.closest(".seg-btn");
    if (!b) return;
    state.filter = b.dataset.filter;
    document.querySelectorAll(".seg-btn").forEach(x => x.classList.toggle("active", x === b));
    renderRooms();
  });

  $("roomSelect").addEventListener("change", (e) => {
    state.roomId = e.target.value;
    loadSeats();
  });

  ["timeStart", "timeEnd"].forEach(id => {
    $(id).addEventListener("change", () => loadSeats());
  });

  $("btnLogin").onclick = doLogin;
  $("btnLogout").onclick = async () => {
    await api("/api/logout", { method: "POST" });
    setLoggedIn(false);
    state.seats = [];
    renderRooms();
  };
  $("btnRefresh").onclick = () => { loadSeats(); loadMy(); };
  $("btnFoldAll").onclick = toggleFoldAll;
  $("btnMap").onclick = openMap;
  $("mapRoom").onchange = (e) => loadMap(e.target.value);
  $("mapApply").onclick = applyMap;
  $("mapClose").onclick = () => $("mapMask").classList.add("hidden");
  $("btnSettings").onclick = openSettings;
  $("btnJob").onclick = openJob;
  $("jobClose").onclick = () => $("jobMask").classList.add("hidden");
  $("jobMask").onclick = (e) => { if (e.target.id === "jobMask") $("jobMask").classList.add("hidden"); };
  $("setMapExtract").onchange = (e) => onToggleMapExtract(e.target.checked);
  $("btnResetDefault").onclick = resetDefaultPlugs;
  $("setClose").onclick = () => $("setMask").classList.add("hidden");
  $("setMask").onclick = (e) => { if (e.target.id === "setMask") $("setMask").classList.add("hidden"); };
  $("sheetCancel").onclick = () => $("sheetMask").classList.add("hidden");
  $("sheetConfirm").onclick = submitReserve;
  $("btnOneClick").onclick = oneClickPick;
  $("btnDebug").onclick = showDebug;
  $("debugClose").onclick = () => $("debugPanel").classList.add("hidden");
  $("sheetMask").onclick = (e) => { if (e.target.id === "sheetMask") $("sheetMask").classList.add("hidden"); };

  // 平面图预约弹窗
  $("planReserveCancel").onclick = () => $("planReserveMask").classList.add("hidden");
  $("planReserveConfirm").onclick = confirmPlanReserve;
  $("planReserveMask").onclick = (e) => { if (e.target.id === "planReserveMask") $("planReserveMask").classList.add("hidden"); };
  // 点菜单外部关闭座位操作菜单（座位点点击已 stopPropagation）
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#seatMenu")) hideSeatMenu();
  });
  // 滚动/缩放时隐藏浮层，避免错位
  window.addEventListener("scroll", () => { hideSeatPreview(); hideSeatMenu(); }, true);
  window.addEventListener("resize", () => { hideSeatPreview(); hideSeatMenu(); });

  const [s, e] = defaultWindow();
  $("timeStart").value = hm(s);
  $("timeEnd").value = hm(e);

  renderDayChips();
  loadTagsFromDb().then(() => {
    if (state.seats.length) renderRooms();
  });
  checkStatus().then(async (st) => {
    if (!st.loggedIn) return;
    try {
      await loadRooms();
      await loadFavs();
      await loadSeats();
      await loadMy();
      // 恢复上次视图：数据就绪后再切到平面图
      if (state.viewMode === "plan") switchView("plan");
    } catch (e) {
      toast("初始化失败，请点右上角「刷新」重试", "error");
      $("rooms").innerHTML = '<div class="placeholder">初始化失败，请点右上角「刷新」重试</div>';
    }
  }).catch(() => {
    toast("启动失败，请确认服务窗口已打开后点「刷新」", "error");
  });

  // 定时任务状态读取不依赖登录，启动即加载并提示未读结果
  loadJob(true);
}

document.addEventListener("DOMContentLoaded", init);
