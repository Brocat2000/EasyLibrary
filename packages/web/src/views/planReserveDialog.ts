import type { AppController } from "../AppController";
import type { Seat } from "@easylibary/shared";
import {
  $,
  closeSheet,
  escapeHtml,
  hm,
  openSheet,
} from "../utils/dom";

/** 打开平面图视图的预约弹窗（独立选择时段） */
export function openPlanReserve(
  controller: AppController,
  seat: Seat,
): void {
  const { state } = controller;
  state.pendingSeat = seat;
  $("#planReserveBody").innerHTML = `
    <div class="kv"><span>座位</span><b>${escapeHtml(seat.devName || String(seat.devId))}</b></div>
    <div class="kv"><span>区域</span><b>${escapeHtml(seat.roomName || "")}</b></div>
    <div class="kv"><span>日期</span><b>${state.selectedDate}</b></div>`;
  $<HTMLInputElement>("#planTimeStart").value = hm(state.begin!);
  $<HTMLInputElement>("#planTimeEnd").value = hm(state.end!);
  openSheet($("#planReserveMask"));
}

async function confirmPlanReserve(controller: AppController): Promise<void> {
  const { state } = controller;
  const seat = state.pendingSeat;
  if (!seat) return;
  const base = state.selectedDate.replace(/-/g, "/");
  const b = new Date(`${base} ${$<HTMLInputElement>("#planTimeStart").value}:00`);
  const e = new Date(`${base} ${$<HTMLInputElement>("#planTimeEnd").value}:00`);
  const savedB = state.begin;
  const savedE = state.end;
  state.begin = b;
  state.end = e;
  if (!controller.validateTimeWindow()) {
    state.begin = savedB;
    state.end = savedE;
    return;
  }
  const btn = $("#planReserveConfirm") as HTMLButtonElement;
  btn.disabled = true;
  const ok = await controller.reserveSeat(seat);
  btn.disabled = false;
  closeSheet($("#planReserveMask"));
  state.begin = savedB;
  state.end = savedE;
  if (ok) {
    const { renderPlanView } = await import("./planView");
    await renderPlanView(controller);
  } else {
    $("#debugBody").textContent = JSON.stringify(state.lastRaw, null, 2).slice(
      0,
      20000,
    );
    $("#debugPanel").classList.remove("hidden");
  }
}

/** 绑定平面图预约弹窗按钮（仅一次） */
export function bindPlanReserveDialog(controller: AppController): void {
  $("#planReserveCancel").onclick = () => closeSheet($("#planReserveMask"));
  $("#planReserveConfirm").onclick = () => confirmPlanReserve(controller);
  $("#planReserveMask").onclick = (ev) => {
    if ((ev.target as HTMLElement).id === "planReserveMask")
      closeSheet($("#planReserveMask"));
  };
}
