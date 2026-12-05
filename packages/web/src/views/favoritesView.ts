import type { AppController } from "../AppController";
import { $, escapeHtml, hm, hide, show, toast } from "../utils/dom";
import { tagOf } from "./seatHelpers";
import { openReserve } from "./reserveDialog";

const STATE_TEXT: Record<string, string> = {
  free: "此刻空着",
  busy: "正在使用",
  reserved: "已被预约",
  off: "不可选",
  unknown: "数据加载中",
};

/** 渲染收藏（偏好）栏（对齐旧 renderFavs） */
export function renderFavs(controller: AppController): void {
  const { state } = controller;
  const bar = $("#favBar");
  const box = $("#favList");
  const favs = state.favs;

  if (!favs.length) {
    hide(bar);
    box.innerHTML = "";
    return;
  }
  show(bar);
  $("#favHint").textContent = `共 ${favs.length} 个偏好座位`;
  box.innerHTML = "";

  favs.forEach((f, idx) => {
    const seat = controller.favSeatOf(f);
    const tag = tagOf(state.tags, String(f.devId));
    const tagText =
      tag === "yes" ? "⚡ 有插座" : tag === "no" ? "无插座" : "插座未知";
    let st = "unknown";
    let extra = "";
    if (seat) {
      const a = controller.analyze(seat);
      st = a.state;
      if (st === "busy" && a.hit) extra = "至 " + hm(a.hit.se);
      else if (st === "reserved" && a.hit)
        extra = hm(a.hit.sb) + "–" + hm(a.hit.se);
    }

    const tile = document.createElement("div");
    tile.className = "fav-tile " + st;
    tile.innerHTML = `
      <button class="tile-x" title="取消收藏">×</button>
      <span class="tile-rank" title="偏好优先级">${idx + 1}</span>
      <span class="tile-seat">${escapeHtml(f.devName || String(f.devId))}</span>
      <span class="tile-room">${escapeHtml(f.roomName || "")}</span>
      <span class="tile-plug ${tag === "yes" ? "yes" : ""}">${tagText}</span>
      <span class="tile-state"><i class="tile-dot"></i>${STATE_TEXT[st]}${extra ? " " + extra : ""}</span>
      <span class="tile-order">
        <button class="order-btn" data-dir="up" title="上移（提高优先级）" ${idx === 0 ? "disabled" : ""}>▲</button>
        <button class="order-btn" data-dir="down" title="下移（降低优先级）" ${idx === favs.length - 1 ? "disabled" : ""}>▼</button>
      </span>`;

    tile.querySelector<HTMLButtonElement>(".tile-x")!.onclick = (ev) => {
      ev.stopPropagation();
      if (seat) void controller.toggleFav(seat, true);
    };
    tile.querySelectorAll<HTMLButtonElement>(".order-btn").forEach((b) => {
      b.onclick = (ev) => {
        ev.stopPropagation();
        if (!b.disabled)
          void controller.moveFav(idx, b.dataset.dir === "up" ? -1 : 1);
      };
    });
    tile.onclick = () => {
      if (!seat) return toast("座位数据加载中，请稍后", "error");
      const a = controller.analyze(seat);
      if (a.state === "free") openReserve(controller, seat);
      else {
        const d = a.hit
          ? a.state === "busy"
            ? "至 " + hm(a.hit.se)
            : hm(a.hit.sb) + "–" + hm(a.hit.se)
          : "";
        toast(`${f.devName} ${STATE_TEXT[a.state]}${d ? " " + d : ""}`, "error");
      }
    };
    box.appendChild(tile);
  });
}
