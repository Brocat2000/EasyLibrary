import type { AppController } from "../AppController";
import { summarizeRoomSeats } from "@easylibary/core";
import type { Seat, SeatState } from "@easylibary/shared";
import { $, escapeHtml, hm, toast } from "../utils/dom";
import {
  LABEL,
  seatTooltip,
  tagOf,
} from "./seatHelpers";
import { openReserve } from "./reserveDialog";

const RANK: Record<SeatState, number> = {
  free: 0,
  reserved: 1,
  busy: 2,
  off: 3,
};

interface PreparedSeat {
  seat: Seat;
  state: SeatState;
  tag: "yes" | "no" | "unknown";
  isFav: boolean;
}

/** 渲染窗格视图（对齐旧 renderRooms） */
export function renderGrid(controller: AppController): void {
  const { state } = controller;
  const box = $("#rooms");

  if (!state.seats.length) {
    box.innerHTML = `<div class="placeholder">${state.loggedIn ? "这个时段没有取到座位数据，换个区域或时段试试" : "点【登录】后即可看到实时座位"}</div>`;
    return;
  }

  // 按区域分组
  const groups = new Map<string, { name: string; seats: Seat[] }>();
  for (const s of state.seats) {
    const key = String(s.roomId ?? "all");
    if (!groups.has(key)) {
      const room = state.rooms.find((r) => r.roomId === s.roomId);
      groups.set(key, {
        name: room?.name || s.roomName || "座位区",
        seats: [],
      });
    }
    groups.get(key)!.seats.push(s);
  }

  box.innerHTML = "";
  let freeN = 0;
  let total = 0;
  let plugFree = 0;
  let nowFree = 0;
  let nowUsing = 0;
  const tagged = Object.values(state.tags).filter((v) => v === 1).length;

  for (const [key, g] of groups) {
    const prepared: PreparedSeat[] = g.seats
      .map((s) => {
        const a = controller.analyze(s);
        if (!a.nowOcc) nowFree++;
        if (a.nowUsing) nowUsing++;
        return {
          seat: s,
          state: a.state,
          tag: tagOf(state.tags, String(s.devId)),
          isFav: state.favs.some(
            (f) => String(f.devId) === String(s.devId),
          ),
        };
      })
      .sort(
        (a, b) =>
          RANK[a.state] - RANK[b.state] ||
          String(a.seat.devName).localeCompare(String(b.seat.devName), "zh", {
            numeric: true,
          }),
      );

    const stats = summarizeRoomSeats(
      g.seats,
      state.tags,
      state.begin ?? new Date(),
      state.end ?? new Date(),
    );
    total += prepared.length;
    const free = stats.freeCount;
    const roomPlugFree = stats.freePlugCount;
    freeN += free;
    plugFree += roomPlugFree;

    // 回填真实区域统计（以 /reserve 实际座位为准）
    const roomObj = state.rooms.find((r) => r.roomId === key);
    if (roomObj) {
      roomObj.totalCount = prepared.length;
      roomObj.remainCount = prepared.filter(
        (p) => !controller.analyze(p.seat).nowOcc,
      ).length;
    }

    const shown = prepared.filter((p) => {
      if (state.filter === "free") return p.state === "free";
      if (state.filter === "nowfree")
        return !controller.analyze(p.seat).nowOcc;
      if (state.filter === "plug") return p.tag === "yes";
      return true;
    });
    if (!shown.length) continue;

    const card = document.createElement("div");
    card.className = "room-card";
    card.dataset.room = key;
    card.innerHTML = `
      <div class="room-head ${roomPlugFree > 0 ? "room-head-plug" : ""}">
        <div class="room-title">
          <h3>${escapeHtml(g.name)}</h3>
          <span class="meta">${state.begin ? hm(state.begin) + "–" + hm(state.end!) : ""}</span>
        </div>
        <span class="room-tools">
          <span class="room-count">该时段可约 ${free} / ${prepared.length}，其中 ${roomPlugFree} 个带插座</span>
          <span class="chev">▼</span>
        </span>
      </div>
      <div class="room-body"></div>`;
    const body = card.querySelector(".room-body")!;

    card.querySelector<HTMLElement>(".room-head")!.onclick = () =>
      controller.toggleFold(key);
    const foldedNow = state.folded.has(key);
    card.classList.toggle("folded", foldedNow);
    card.querySelector<HTMLElement>(".room-head")!.title = foldedNow
      ? "点击展开"
      : "点击收起";

    for (const p of shown) {
      const s = p.seat;
      const el = document.createElement("div");
      el.className = "seat s-" + p.state;
      let detail = "";
      const a = controller.analyze(s);
      if (p.state === "busy" && a.hit) detail = `至 ${hm(a.hit.se)}`;
      else if (p.state === "reserved" && a.hit)
        detail = `${hm(a.hit.sb)}–${hm(a.hit.se)}`;
      else if (p.state === "free" && a.nowOcc) detail = `现在占用`;
      const name = escapeHtml(s.devName || String(s.devId));
      el.title = seatTooltip(s);
      el.innerHTML = `
        <span class="plug ${p.tag}" title="${p.tag === "yes" ? "有电源" : p.tag === "no" ? "普通座位" : "无数据"}">${p.tag === "yes" ? "⚡" : p.tag === "no" ? "–" : "?"}</span>
        <span class="seat-name">${name}</span>
        <span class="seat-state">${LABEL[p.state]}</span>
        ${detail ? `<span class="seat-detail">${detail}</span>` : ""}
        <button class="plug-edit" title="手动标记/取消该座位的插座">${p.tag === "yes" ? "⚡ 取消标记" : "标记有插座"}</button>
        <span class="fav ${p.isFav ? "on" : ""}" title="收藏/取消收藏">${p.isFav ? "★" : "☆"}</span>`;
      el.onclick = () => {
        if (p.state === "free") openReserve(controller, s);
        else toast(`${s.devName} ${LABEL[p.state]}${detail ? "（" + detail + "）" : ""}`, "error");
      };
      el.querySelector<HTMLButtonElement>(".plug-edit")!.onclick = (ev) => {
        ev.stopPropagation();
        void controller.markPlug(s, p.tag === "yes" ? 0 : 1);
      };
      el.querySelector<HTMLElement>(".fav")!.onclick = (ev: MouseEvent) => {
        ev.stopPropagation();
        void controller.toggleFav(s);
      };
      body.appendChild(el);
    }
    box.appendChild(card);
  }

  $("#statNowFree").textContent = String(nowFree);
  $("#statNowUsing").textContent = String(nowUsing);
  $("#statFree").textContent = String(freeN);
  $("#statTotal").textContent = String(total);
  $("#statPlugFree").textContent = String(plugFree);
  $("#statTagged").textContent = String(tagged);
  $("#timeNote").textContent = state.begin
    ? `统计时段：${state.selectedDate} ${hm(state.begin)} – ${hm(state.end!)}；「正在使用」= 此刻已签到在用，「已被预约」= 该时段被约走但人还没签到`
    : "";

  controller.refreshRoomSelect();
  controller.updateFoldBtn();
}
