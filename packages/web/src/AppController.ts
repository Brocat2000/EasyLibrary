import {
  validateWindow as validateCoreWindow,
  type AppFacade,
  type InvalidWindowReason,
} from "@easylibary/core";
import {
  formatFull,
  MIN_MINUTES,
  OPEN_BEGIN,
  OPEN_BEGIN_MINUTES,
  OPEN_END,
  OPEN_END_MINUTES,
  type FavoriteSeat,
  type PlugValue,
  type ScheduledJob,
  type Seat,
} from "@easylibary/shared";
import {
  $,
  hhmmToMinutes,
  minutesToHHMM,
  toast,
} from "./utils/dom";
import {
  LEGACY_TAG_KEY,
  saveFolded,
  type UiState,
} from "./uiState";
import {
  analyzeSeat,
  currentRoomName,
  tagOf,
} from "./views/seatHelpers";

/** 渲染钩子，由 main 注入，避免控制器与具体视图耦合 */
export interface RenderHooks {
  grid(): void;
  plan(): void;
  favs(): void;
  my(): void;
  dayChips(): void;
}

export class AppController {
  constructor(
    readonly app: AppFacade,
    readonly state: UiState,
    readonly hooks: RenderHooks,
  ) {}

  /** 接口用紧凑日期 YYYYMMDD */
  get dateCompact(): string {
    return this.state.selectedDate.replace(/-/g, "");
  }

  /** 切换查询日期并重新加载座位 */
  async selectDate(dash: string): Promise<void> {
    this.state.selectedDate = dash;
    this.hooks.dayChips();
    await this.loadSeats();
  }

  /* ---------------- 时间窗口 ---------------- */
  applyWindow(): void {
    const s = $<HTMLInputElement>("#timeStart").value || OPEN_BEGIN;
    const e = $<HTMLInputElement>("#timeEnd").value || OPEN_END;
    const base = this.state.selectedDate.replace(/-/g, "/");
    this.state.begin = new Date(`${base} ${s}:00`);
    this.state.end = new Date(`${base} ${e}:00`);
  }

  /**
   * 默认窗口：开始沿用当前时间 +5 分钟并按 5 分钟向上取整，结束固定 22:15。
   * 临近闭馆时开始最多收敛到 21:45，保证默认时段仍满足最短 30 分钟。
   */
  defaultWindow(): [Date, Date] {
    const now = new Date();
    const openS = new Date(now);
    openS.setHours(Math.floor(OPEN_BEGIN_MINUTES / 60), OPEN_BEGIN_MINUTES % 60, 0, 0);
    const openE = new Date(now);
    openE.setHours(Math.floor(OPEN_END_MINUTES / 60), OPEN_END_MINUTES % 60, 0, 0);
    const latestBegin = new Date(openE.getTime() - MIN_MINUTES * 60000);

    const s = new Date(Math.max(now.getTime() + 5 * 60000, openS.getTime()));
    s.setMinutes(Math.ceil(s.getMinutes() / 5) * 5, 0, 0);
    if (s > latestBegin) s.setTime(latestBegin.getTime());
    return [s, openE];
  }

  validateTimeWindow(): boolean {
    return this.validateWindow(this.state.begin, this.state.end);
  }

  /** 所有预约入口共用 core 的开放时间、跨天、时长与步进校验 */
  validateWindow(begin: Date | null, end: Date | null): boolean {
    if (!begin || !end) {
      toast("请选择有效的预约时间", "error");
      return false;
    }
    const validation = validateCoreWindow(begin, end);
    if (validation.valid) return true;
    const messages: Record<InvalidWindowReason, string> = {
      invalid: "请选择有效的预约时间",
      bad_order: "开始时间必须早于结束时间",
      cross_day: "预约时段不能跨天",
      outside_open: "预约时间须在 07:00–22:15 之间",
      too_short: "最短预约 30 分钟",
      too_long: "单次最长 930 分钟（约 15.5 小时）",
      bad_step: "时间需为 5 分钟整数倍",
    };
    toast(messages[validation.reason ?? "invalid"], "error");
    return false;
  }

  /* ---------------- 登录态 ---------------- */
  setLoggedIn(loggedIn: boolean, name?: string): void {
    this.state.loggedIn = loggedIn;
    this.state.userName = loggedIn ? name || "" : "";
    $("#userChip").textContent = loggedIn ? name || "已登录" : "未登录";
    $("#btnLogin").classList.toggle("hidden", loggedIn);
    $("#btnLogout").classList.toggle("hidden", !loggedIn);
  }

  async checkStatus(): Promise<boolean> {
    const status = await this.app.auth.status();
    this.setLoggedIn(status.loggedIn, status.credential?.trueName);
    return status.loggedIn;
  }

  async doLogin(): Promise<void> {
    const btn = $<HTMLButtonElement>("#btnLogin");
    btn.disabled = true;
    btn.textContent = "登录中…";
    const r = await this.app.auth.login();
    btn.disabled = false;
    btn.textContent = "登录";
    if (r.code !== 0) {
      if (r.message !== "已取消登录") toast(r.message || "登录失败", "error");
      return;
    }
    toast("登录成功", "ok");
    await this.checkStatus();
    await this.loadRooms();
    await this.loadSeats();
    await this.loadMy();
  }

  async doLogout(): Promise<void> {
    await this.app.auth.logout();
    this.setLoggedIn(false);
    this.state.seats = [];
    this.hooks.grid();
  }

  /* ---------------- 房间 / 座位 ---------------- */
  refreshRoomSelect(): void {
    const sel = $<HTMLSelectElement>("#roomSelect");
    const current = sel.value;
    sel.innerHTML =
      '<option value="">全部区域</option>' +
      this.state.rooms
        .map((r) => {
          const label = r.totalCount
            ? `${r.name}（空闲 ${r.remainCount ?? 0}/共 ${r.totalCount}）`
            : r.name;
          return `<option value="${r.roomId}">${label}</option>`;
        })
        .join("");
    sel.value = current;
  }

  async loadRooms(): Promise<void> {
    const res = await this.app.seats.loadRooms();
    this.state.lastRaw = res;
    this.state.rooms =
      res.code === 0 ? (res.data || []).filter((r) => r.roomId != null) : [];
    this.refreshRoomSelect();
  }

  async loadSeats(): Promise<void> {
    if (!this.state.loggedIn) return;
    this.applyWindow();
    $("#rooms").innerHTML = '<div class="placeholder">加载中…</div>';

    const roomIds = this.state.roomId
      ? String(this.state.roomId)
      : this.state.rooms.map((r) => r.roomId).join(",");

    if (!roomIds) {
      await this.loadRooms();
      if (!this.state.rooms.length) {
        $("#rooms").innerHTML =
          '<div class="placeholder">无法获取区域信息，请确认已登录后点右上角「刷新」</div>';
        return;
      }
      return this.loadSeats();
    }

    const res = await this.app.seats.loadSeats({
      roomIds,
      date: this.dateCompact,
    });
    this.state.lastRaw = res;
    if (res.code === 300) {
      this.setLoggedIn(false);
      toast("登录已过期，请重新登录", "error");
      return;
    }
    if (res.code !== 0) {
      toast(res.message || "获取座位失败", "error");
      $("#rooms").innerHTML = `<div class="placeholder">获取失败：${res.message || ""}<br>点底部“原始数据”查看返回内容</div>`;
      return;
    }
    this.state.seats = Array.isArray(res.data) ? res.data : [];
    this.state.loaded = true;
    this.hooks.grid();
    this.hooks.favs();
    this.hooks.dayChips();
    if (this.state.viewMode === "plan") this.hooks.plan();
  }

  /* ---------------- 标签 ---------------- */
  async loadTags(): Promise<void> {
    this.state.tags = await this.app.tags.all();

    // 一次性迁移旧 localStorage 标注
    let legacy: Record<string, unknown> = {};
    try {
      legacy = JSON.parse(localStorage.getItem(LEGACY_TAG_KEY) || "{}") || {};
    } catch {
      legacy = {};
    }
    const toSend: Record<string, PlugValue> = {};
    for (const k of Object.keys(legacy)) {
      if (this.state.tags[k] === undefined) {
        toSend[k] = Number(legacy[k]) === 1 ? 1 : 0;
      }
    }
    if (Object.keys(toSend).length) {
      await this.app.tags.bulkUpsert(toSend, { source: "import" });
      Object.assign(this.state.tags, toSend);
    }
    localStorage.removeItem(LEGACY_TAG_KEY);
  }

  async markPlug(seat: Seat, plug: PlugValue): Promise<void> {
    await this.app.tags.mark(String(seat.devId), plug);
    this.state.tags[String(seat.devId)] = plug;
    this.hooks.grid();
    this.hooks.favs();
    toast(plug === 1 ? "已标记为有插座" : "已取消插座标记", "ok");
  }

  /* ---------------- 预约 ---------------- */
  async reserveSeat(seat: Seat): Promise<boolean> {
    const { begin, end } = this.state;
    if (!begin || !end) return false;
    const res = await this.app.reservations.reserve({
      devId: String(seat.devId),
      begin: formatFull(begin),
      end: formatFull(end),
    });
    this.state.lastRaw = res;
    if (res.code === 0) {
      const id = res.data?.resvId ? `（预约号 ${res.data.resvId}）` : "";
      toast("预约成功：" + (seat.devName || "") + id, "ok");
      await this.loadSeats();
      await this.loadMy();
      return true;
    }
    toast(res.message || "预约失败", "error");
    return false;
  }

  /** 工具栏时间与 state 分钟值同步（初始化/外部调用用） */
  syncTimeInputs(startMinutes: number, endMinutes: number): void {
    $<HTMLInputElement>("#timeStart").value = minutesToHHMM(startMinutes);
    $<HTMLInputElement>("#timeEnd").value = minutesToHHMM(endMinutes);
  }

  readTimeInputs(): [number, number] {
    return [
      hhmmToMinutes($<HTMLInputElement>("#timeStart").value),
      hhmmToMinutes($<HTMLInputElement>("#timeEnd").value),
    ];
  }

  /** 供视图判断座位当前状态 */
  analyze(seat: Seat) {
    const { begin, end } = this.state;
    return analyzeSeat(seat, begin!, end!);
  }

  tagOfSeat(devId: string) {
    return tagOf(this.state.tags, devId);
  }

  /* ---------------- 我的预约 ---------------- */
  async loadMy(): Promise<void> {
    if (!this.state.loggedIn) {
      $("#myList").innerHTML = '<p class="muted">登录后可查看、可取消</p>';
      $("#myHint").textContent = "登录后可查看、可取消";
      return;
    }
    const res = await this.app.reservations.mine();
    this.state.lastRaw = res;
    if (res.code === 300) {
      this.setLoggedIn(false);
      return;
    }
    if (res.code !== 0) {
      $("#myList").innerHTML = `<p class="muted">读取失败：${res.message || ""}</p>`;
      return;
    }
    const list = (res.data || []).filter(
      (r) => r.state === "pending" || r.state === "using",
    );
    this.state.myReservations = list;
    $("#myHint").textContent = list.length
      ? `共 ${list.length} 条进行中`
      : "暂无进行中的预约";
    if (!list.length) {
      $("#myList").innerHTML = '<p class="muted">暂无进行中的预约</p>';
      return;
    }
    $("#myList").innerHTML = list
      .map(
        (r) => `
      <div class="my-item">
        <div class="my-main">
          <b class="my-seat">${r.devName || ""}</b>
          <span class="my-room">${r.roomName || ""}</span>
          <span class="my-time">${r.begin} – ${r.end.slice(11)}</span>
          <span class="my-badge ${r.state}">${r.state === "using" ? "使用中" : "未开始"}</span>
        </div>
        ${r.state === "pending" ? `<button class="btn btn-ghost btn-sm" data-uuid="${r.uuid}">取消预约</button>` : ""}
      </div>`,
      )
      .join("");
    $("#myList")
      .querySelectorAll<HTMLButtonElement>("button[data-uuid]")
      .forEach((btn) => {
        btn.onclick = () => this.cancelMy(btn.dataset.uuid!, btn);
      });
  }

  async cancelMy(uuid: string, btn: HTMLButtonElement): Promise<void> {
    if (!window.confirm("确定取消这条预约吗？")) return;
    btn.disabled = true;
    btn.textContent = "取消中…";
    const res = await this.app.reservations.cancel(uuid);
    this.state.lastRaw = res;
    if (res.code === 0) {
      toast("已取消该预约", "ok");
      await this.loadMy();
      await this.loadSeats();
    } else {
      toast(res.message || "取消失败", "error");
      btn.disabled = false;
      btn.textContent = "取消预约";
    }
  }

  /* ---------------- 收藏（偏好） ---------------- */
  favSeatOf(fav: FavoriteSeat): Seat | null {
    return (
      this.state.seats.find(
        (x) => String(x.devId) === String(fav.devId),
      ) || null
    );
  }

  async loadFavs(): Promise<void> {
    this.state.favs = await this.app.favorites.all();
    this.hooks.favs();
  }

  async toggleFav(seat: Seat, forceRemove = false): Promise<void> {
    const devId = String(seat.devId);
    const isFav = this.state.favs.some((f) => String(f.devId) === devId);
    const remove = forceRemove || isFav;
    if (remove) {
      await this.app.favorites.remove(devId);
    } else {
      const fav: FavoriteSeat = {
        devId,
        devName: seat.devName,
        roomId: seat.roomId,
        roomName: currentRoomName(this.state.rooms, seat),
        sortNo: this.state.favs.length,
      };
      await this.app.favorites.add(fav);
    }
    this.state.favs = await this.app.favorites.all();
    this.hooks.favs();
    this.hooks.grid();
    toast(remove ? "已取消收藏" : "已收藏：" + (seat.devName || devId), "ok");
  }

  async moveFav(idx: number, delta: number): Promise<void> {
    const favs = this.state.favs;
    const j = idx + delta;
    if (j < 0 || j >= favs.length) return;
    [favs[idx], favs[j]] = [favs[j], favs[idx]];
    const order = favs.map((f) => String(f.devId));
    await this.app.favorites.reorder(order);
    this.state.favs = await this.app.favorites.all();
    this.hooks.favs();
  }

  private oneClickBusy = false;

  async oneClickPick(): Promise<void> {
    if (this.oneClickBusy) return;
    if (!this.state.loggedIn) return toast("请先登录", "error");
    if (!this.state.favs.length)
      return toast("偏好列表为空，请先收藏座位", "error");
    if (!this.validateTimeWindow()) return;

    this.oneClickBusy = true;
    const btn = $("#btnOneClick") as HTMLButtonElement;
    btn.disabled = true;
    try {
      toast("正在刷新座位数据，确保状态最新…");
      await this.loadSeats();
      let candidates = 0;
      for (const f of this.state.favs) {
        const seat = this.favSeatOf(f);
        if (!seat) continue;
        if (this.analyze(seat).state !== "free") continue;
        candidates++;
        if (await this.reserveSeat(seat)) return;
      }
      toast(
        candidates === 0
          ? "偏好座位在当前时段均不可约"
          : "可约座位下单均失败，请稍后重试",
        "error",
      );
    } finally {
      this.oneClickBusy = false;
      btn.disabled = false;
    }
  }

  /* ---------------- 定时任务触发执行 ---------------- */

  /**
   * 主进程到点触发后调用：按任务记录的时段执行一键选座，
   * 回写 done/failed 与座位名、发系统通知。
   */
  async runScheduledJob(job: ScheduledJob): Promise<void> {
    const dash = job.runDate.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1/$2/$3");
    const begin = new Date(`${dash} ${job.beginTime}:00`);
    const end = new Date(`${dash} ${job.endTime}:00`);

    let outcome: { success: boolean; seatName?: string; message: string };
    if (Number.isNaN(begin.getTime()) || Number.isNaN(end.getTime())) {
      outcome = { success: false, message: "定时任务时段解析失败" };
    } else {
      const r = await this.app.seats.oneClickPick({ begin, end });
      outcome = { success: r.success, seatName: r.seatName, message: r.message };
    }

    if (job.id !== undefined) {
      await this.app.scheduled.markResult(job.id, outcome);
    }
    this.app.notify({
      title: outcome.success ? "定时选座成功" : "定时选座失败",
      body: outcome.message,
      kind: outcome.success ? "success" : "error",
    });
    this.state.job = await this.app.scheduled.get();

    if (outcome.success) {
      await this.loadMy();
      await this.loadSeats();
    }
  }

  /* ---------------- 区域折叠 ---------------- */
  toggleFold(rawKey: string): void {
    const key = String(rawKey);
    const set = this.state.folded;
    if (set.has(key)) set.delete(key);
    else set.add(key);
    saveFolded(set);
    const card = document.querySelector<HTMLElement>(
      `.room-card[data-room="${key}"]`,
    );
    if (card) {
      const folded = set.has(key);
      card.classList.toggle("folded", folded);
      const head = card.querySelector<HTMLElement>(".room-head");
      if (head) head.title = folded ? "点击展开" : "点击收起";
    }
    this.updateFoldBtn();
  }

  foldAll(fold: boolean): void {
    const set = this.state.folded;
    document
      .querySelectorAll<HTMLElement>(".room-card[data-room]")
      .forEach((card) => {
        const key = card.dataset.room!;
        if (fold) set.add(key);
        else set.delete(key);
        card.classList.toggle("folded", fold);
        const head = card.querySelector<HTMLElement>(".room-head");
        if (head) head.title = fold ? "点击展开" : "点击收起";
      });
    saveFolded(set);
    this.updateFoldBtn();
  }

  toggleFoldAll(): void {
    const cards = [
      ...document.querySelectorAll<HTMLElement>(".room-card[data-room]"),
    ];
    const anyOpen = cards.some((c) => !c.classList.contains("folded"));
    this.foldAll(anyOpen);
  }

  updateFoldBtn(): void {
    const btn = $("#btnFoldAll");
    const cards = [
      ...document.querySelectorAll<HTMLElement>(".room-card[data-room]"),
    ];
    const anyOpen = cards.some((c) => !c.classList.contains("folded"));
    btn.textContent = anyOpen ? "收起全部" : "展开全部";
  }
}
