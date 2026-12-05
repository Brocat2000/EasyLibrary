import type { AppController } from "../AppController";
import type { Seat } from "@easylibary/shared";
import {
  $,
  closeSheet,
  hm,
  openSheet,
} from "../utils/dom";
import {
  currentRoomName,
  tagOf,
} from "./seatHelpers";
import { parseReservations } from "@easylibary/core";

/** 打开窗格视图的预约确认弹窗 */
export function openReserve(controller: AppController, seat: Seat): void {
  const { state } = controller;
  controller.state.pendingSeat = seat;
  const segs = parseReservations(seat);
  const now = new Date();
  const segText = segs.length
    ? segs
        .map((i) => {
          const tail =
            i.sb <= now && now < i.se
              ? i.checked
                ? "（使用中）"
                : "（占用）"
              : i.checked
                ? "（已签到）"
                : "";
          return `${hm(i.sb)}–${hm(i.se)}${tail}`;
        })
        .join("；")
    : "这一天没有预约";

  const tag = tagOf(state.tags, String(seat.devId));
  $("#sheetTitle").textContent = "确认预约";
  $("#sheetBody").innerHTML = `
    <div class="kv"><span>座位</span><b>${seat.devName || seat.devId}</b></div>
    <div class="kv"><span>区域</span><b>${seat.roomName || currentRoomName(state.rooms, seat)}</b></div>
    <div class="kv"><span>日期</span><b>${state.selectedDate}</b></div>
    <div class="kv"><span>时段</span><b>${hm(state.begin!)} – ${hm(state.end!)}</b></div>
    <div class="kv"><span>这一天已约</span><b style="font-weight:400">${segText}</b></div>
    <div class="kv"><span>插座</span><b>${tag === "yes" ? "已标注有" : tag === "no" ? "已标注无" : "未标注"}</b></div>`;
  openSheet($("#sheetMask"));
}

async function submitReserve(controller: AppController): Promise<void> {
  const seat = controller.state.pendingSeat;
  if (!seat) return;
  if (!controller.validateTimeWindow()) return;
  const confirmBtn = $("#sheetConfirm") as HTMLButtonElement;
  confirmBtn.disabled = true;
  const ok = await controller.reserveSeat(seat);
  confirmBtn.disabled = false;
  closeSheet($("#sheetMask"));
  if (!ok) {
    $("#debugBody").textContent = JSON.stringify(
      controller.state.lastRaw,
      null,
      2,
    ).slice(0, 20000);
    $("#debugPanel").classList.remove("hidden");
  }
}

/** 绑定确认弹窗按钮（仅一次） */
export function bindReserveSheet(controller: AppController): void {
  $("#sheetCancel").onclick = () => closeSheet($("#sheetMask"));
  $("#sheetConfirm").onclick = () => submitReserve(controller);
  $("#sheetMask").onclick = (e) => {
    if ((e.target as HTMLElement).id === "sheetMask")
      closeSheet($("#sheetMask"));
  };
}
