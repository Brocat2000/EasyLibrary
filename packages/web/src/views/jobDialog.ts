import type { AppController } from "../AppController";
import { OPEN_BEGIN, OPEN_END, type JobStatus } from "@easylibary/shared";
import {
  $,
  closeSheet,
  openSheet,
  toast,
} from "../utils/dom";

const STATUS_TEXT: Record<JobStatus, string> = {
  pending: "待执行",
  done: "已完成",
  cancelled: "已取消",
  failed: "未能完成",
};

function futureDash(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function compactToDash(compact: string): string {
  return `${compact.slice(0, 4)}-${compact.slice(4, 6)}-${compact.slice(6, 8)}`;
}

/** 打开定时选座弹窗 */
export async function openJob(controller: AppController): Promise<void> {
  controller.state.job = await controller.app.scheduled.get();
  renderJobBody(controller);
  openSheet($("#jobMask"));
}

function renderJobBody(controller: AppController): void {
  const job = controller.state.job;
  const body = $("#jobBody");

  if (job) {
    body.innerHTML = `
      <div class="job-card">
        <div class="kv"><span>状态</span><b>${STATUS_TEXT[job.status] || job.status}</b></div>
        <div class="kv"><span>执行时间</span><b>${compactToDash(job.runDate)} ${job.runTime}</b></div>
        <div class="kv"><span>预约时段</span><b>${job.beginTime} ~ ${job.endTime}</b></div>
        ${job.message ? `<div class="kv"><span>说明</span><b style="font-weight:400">${job.message}</b></div>` : ""}
      </div>
      <div class="sheet-actions">
        <button class="btn btn-no" id="jobCancelBtn">取消计划任务</button>
      </div>`;
    $("#jobCancelBtn").onclick = () => submitCancel(controller);
    return;
  }

  body.innerHTML = `
    <div class="job-form">
      <label class="set-row">
        <div class="set-text"><b>执行日期</b><p>默认提前两天，可自选其他日期</p></div>
        <input type="date" id="jobRunDate" min="${futureDash(0)}" value="${futureDash(2)}">
      </label>
      <label class="set-row">
        <div class="set-text"><b>执行时间</b><p>默认 06:00</p></div>
        <input type="time" id="jobRunTime" step="60" value="06:00">
      </label>
      <label class="set-row">
        <div class="set-text"><b>预约开始</b><p>开放 ${OPEN_BEGIN} 起</p></div>
        <input type="time" id="jobBegin" min="${OPEN_BEGIN}" max="${OPEN_END}" step="300" value="${OPEN_BEGIN}">
      </label>
      <label class="set-row">
        <div class="set-text"><b>预约结束</b><p>最晚 ${OPEN_END}</p></div>
        <input type="time" id="jobEnd" min="${OPEN_BEGIN}" max="${OPEN_END}" step="300" value="${OPEN_END}">
      </label>
    </div>
    <div class="sheet-actions">
      <button class="btn btn-primary" id="jobCreateBtn">创建计划任务</button>
    </div>`;
  $("#jobCreateBtn").onclick = () => submitCreate(controller);
}

async function submitCreate(controller: AppController): Promise<void> {
  const runDate = ($("#jobRunDate") as HTMLInputElement).value;
  const runTime = ($("#jobRunTime") as HTMLInputElement).value;
  const b = ($("#jobBegin") as HTMLInputElement).value;
  const en = ($("#jobEnd") as HTMLInputElement).value;
  if (!runDate || !runTime) return toast("请选择执行日期和时间", "error");
  if (!b || !en) return toast("请选择预约开始和结束时间", "error");

  const trigger = new Date(`${runDate.replace(/-/g, "/")} ${runTime}:00`);
  if (Number.isNaN(trigger.getTime()) || trigger <= new Date())
    return toast("执行时间必须晚于当前时间", "error");

  const reserveBegin = new Date(`${runDate.replace(/-/g, "/")} ${b}:00`);
  const reserveEnd = new Date(`${runDate.replace(/-/g, "/")} ${en}:00`);
  if (!controller.validateWindow(reserveBegin, reserveEnd)) return;

  const result = await controller.app.scheduled.create({
    runDate: runDate.replace(/-/g, ""),
    runTime,
    beginTime: b,
    endTime: en,
    status: "pending",
  });
  if (result.code === 0) {
    controller.state.job = result.data;
    toast("计划任务已创建（应用运行期间到点自动执行）", "ok");
    renderJobBody(controller);
  } else {
    toast(result.message || "创建失败", "error");
  }
}

async function submitCancel(controller: AppController): Promise<void> {
  if (!window.confirm("确定取消该计划任务吗？")) return;
  await controller.app.scheduled.cancel();
  controller.state.job = null;
  toast("计划任务已取消", "ok");
  renderJobBody(controller);
}

/** 绑定定时选座弹窗（仅一次） */
export function bindJobDialog(_controller: AppController): void {
  $("#jobClose").onclick = () => closeSheet($("#jobMask"));
  $("#jobMask").onclick = (e) => {
    if ((e.target as HTMLElement).id === "jobMask")
      closeSheet($("#jobMask"));
  };
}
