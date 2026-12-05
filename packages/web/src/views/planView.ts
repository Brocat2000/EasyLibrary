import { freeSegments, summarizeRoomSeats } from "@easylibary/core";
import type { PlanLayoutPoint, Seat } from "@easylibary/shared";
import { normalizePlanPoints, parseCoordinate } from "@easylibary/shared";
import {
  $,
  escapeHtml,
  hm,
  hide,
  show,
} from "../utils/dom";
import {
  LABEL,
  currentRoomName,
  tagOf,
} from "./seatHelpers";
import { openPlanReserve } from "./planReserveDialog";

interface PlanMeta {
  [roomId: string]: { img: string; w: number; h: number };
}

let metaCache: PlanMeta | null = null;
let metaLoaded = false;

async function loadPlanMeta(): Promise<PlanMeta> {
  if (metaLoaded) return metaCache ?? {};
  try {
    // 相对路径：dev 相对站点根，prod(file://) 相对 index.html 所在目录；不能用 "/mapbg/..." 绝对路径
    const r = await fetch("./mapbg/meta.json");
    if (r.ok) metaCache = (await r.json()) as PlanMeta;
  } catch {
    /* 元数据缺失时按无背景处理 */
  }
  metaLoaded = true;
  return metaCache ?? {};
}

function positionFloat(
  el: HTMLElement,
  x: number,
  y: number,
  gap: number,
): void {
  const rw = el.offsetWidth;
  const rh = el.offsetHeight;
  let left = x + gap;
  let top = y + gap;
  if (left + rw > window.innerWidth - 8) left = x - rw - gap;
  if (top + rh > window.innerHeight - 8) top = y - rh - gap;
  el.style.left = Math.max(8, left) + "px";
  el.style.top = Math.max(8, top) + "px";
}

function openWindowFor(controller: { state: { selectedDate: string } }) {
  const base = controller.state.selectedDate.replace(/-/g, "/");
  return {
    begin: new Date(`${base} 07:00:00`),
    end: new Date(`${base} 22:15:00`),
  };
}

/** 渲染平面图视图（对齐旧 renderPlanView） */
export async function renderPlanView(controller: {
  state: import("../uiState").UiState;
  analyze(seat: Seat): ReturnType<import("../AppController").AppController["analyze"]>;
}): Promise<void> {
  const { state } = controller;
  const box = $("#planView");
  if (!state.seats.length) {
    box.innerHTML = `<div class="placeholder">${state.loggedIn ? "这个时段没有取到座位数据，换个区域或时段试试" : "点【登录】后即可看到实时座位"}</div>`;
    return;
  }

  const meta = await loadPlanMeta();
  const groups = new Map<string, { name: string; seats: Seat[] }>();
  for (const s of state.seats) {
    const key = String(s.roomId ?? "all");
    if (!groups.has(key)) {
      const room = state.rooms.find((r) => r.roomId === s.roomId);
      groups.set(key, { name: room?.name || s.roomName || "座位区", seats: [] });
    }
    groups.get(key)!.seats.push(s);
  }

  box.innerHTML = "";
  for (const [key, g] of groups) {
    const roomMeta = meta[key] ?? null;
    const bg = roomMeta?.img ?? null;
    const rawLayoutPoints: PlanLayoutPoint[] = g.seats.flatMap((s) => {
      const coord = parseCoordinate(s.coordinate);
      if (!coord) return [];
      return [{
        id: String(s.devId),
        name: s.devName,
        left: coord.left,
        top: coord.top,
      }];
    });
    const layoutMap = roomMeta
      ? normalizePlanPoints(rawLayoutPoints, { width: roomMeta.w, height: roomMeta.h })
      : new Map<string, PlanLayoutPoint>();
    const room = document.createElement("div");
    room.className = "plan-room";
    const stats = summarizeRoomSeats(
      g.seats,
      state.tags,
      state.begin ?? new Date(),
      state.end ?? new Date(),
    );
    room.innerHTML = `
      <div class="plan-head ${stats.freePlugCount > 0 ? "plan-head-plug" : ""}">
        <h3>${escapeHtml(g.name)}</h3>
        <span class="plan-meta">该时段可约 ${stats.freeCount} / ${stats.total}，其中 ${stats.freePlugCount} 个带插座</span>
      </div>
      <div class="plan-wrap">
        ${bg ? `<img src="${bg}" alt="${escapeHtml(g.name)}">` : `<div class="plan-nobg">该房间无背景图</div>`}
        <div class="plan-layer"></div>
      </div>`;
    const layer = room.querySelector(".plan-layer")!;
    for (const s of g.seats) {
      const coord = parseCoordinate(s.coordinate);
      if (!coord) continue;
      const layout = layoutMap.get(String(s.devId)) ?? coord;
      const a = controller.analyze(s);
      const dot = document.createElement("div");
      dot.className = "plan-seat ps-" + a.state;
      dot.style.left = layout.left + "%";
      dot.style.top = layout.top + "%";
      dot.dataset.devId = String(s.devId);
      dot.dataset.plug = String(state.tags[String(s.devId)] ?? "");
      dot.textContent = s.devName || "";
      dot.addEventListener("mouseenter", (ev) =>
        showSeatPreview(controller as never, s, ev),
      );
      dot.addEventListener("mouseleave", hideSeatPreview);
      dot.addEventListener("click", (ev) => {
        ev.stopPropagation();
        showSeatMenu(controller as never, s, ev);
      });
      layer.appendChild(dot);
    }
    box.appendChild(room);
  }
}

function showSeatPreview(
  controller: import("../AppController").AppController,
  seat: Seat,
  ev: MouseEvent,
): void {
  const { state } = controller;
  const a = controller.analyze(seat);
  const tag = tagOf(state.tags, String(seat.devId));
  const segs = freeSegments(seat, openWindowFor(controller));
  const segText = segs.length
    ? segs.map((x) => `${hm(x.begin)}–${hm(x.end)}`).join("、")
    : "今日无完整空闲段";
  const p = $("#seatPreview");
  p.innerHTML = `
    <div class="pv-title">${escapeHtml(seat.devName || String(seat.devId))}<span class="pv-room">${currentRoomName(state.rooms, seat)}</span></div>
    <div class="pv-row"><span>所选时段</span><b class="pv-st ${a.state}">${LABEL[a.state]}</b></div>
    <div class="pv-row"><span>此刻状态</span><b>${a.nowOcc ? (a.nowUsing ? "使用中" : "占用中") : "此刻空着"}</b></div>
    <div class="pv-row"><span>电源</span><b>${tag === "yes" ? "有插座 ⚡" : tag === "no" ? "无插座" : "未标注"}</b></div>
    <div class="pv-free">
      <div class="pv-free-head">今日空闲时间段</div>
      <div>${segText}</div>
    </div>`;
  show(p);
  positionFloat(p, ev.clientX, ev.clientY, 14);
}

function hideSeatPreview(): void {
  hide($("#seatPreview"));
}

function showSeatMenu(
  controller: import("../AppController").AppController,
  seat: Seat,
  ev: MouseEvent,
): void {
  hideSeatPreview();
  const { state } = controller;
  const m = $("#seatMenu");
  const isFav = state.favs.some(
    (f) => String(f.devId) === String(seat.devId),
  );
  const tag = tagOf(state.tags, String(seat.devId));
  m.innerHTML = `
    <button class="sm-item" data-act="reserve">📅 预约（选择时段）</button>
    <button class="sm-item" data-act="fav">${isFav ? "☆ 取消收藏" : "★ 收藏"}</button>
    <button class="sm-item" data-act="plug">${tag === "yes" ? "⚡ 取消插座标记" : "🔌 标记有插座"}</button>`;
  show(m);
  positionFloat(m, ev.clientX, ev.clientY, 10);
  m.querySelectorAll<HTMLButtonElement>(".sm-item").forEach((btn) => {
    btn.onclick = () => {
      const act = btn.dataset.act;
      hideSeatMenu();
      if (act === "reserve") openPlanReserve(controller, seat);
      else if (act === "fav") void controller.toggleFav(seat);
      else if (act === "plug")
        void controller.markPlug(seat, tag === "yes" ? 0 : 1);
    };
  });
}

function hideSeatMenu(): void {
  hide($("#seatMenu"));
}

export function hidePlanFloats(): void {
  hideSeatPreview();
  hideSeatMenu();
}
