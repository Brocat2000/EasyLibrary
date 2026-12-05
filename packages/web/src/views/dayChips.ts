import type { AppController } from "../AppController";
import { ymdDash } from "@easylibary/shared";
import { $ } from "../utils/dom";

const LABELS = ["今天", "明天", "后天"];

/** 渲染今天/明天/后天三个日期快捷按钮 */
export function renderDayChips(controller: AppController): void {
  const box = $("#dayChips");
  const today = new Date();
  box.innerHTML = "";
  for (let i = 0; i < 3; i++) {
    const d = new Date(today.getTime() + i * 86400000);
    const dash = ymdDash(d);
    const b = document.createElement("button");
    b.className =
      "chip" + (dash === controller.state.selectedDate ? " active" : "");
    b.textContent = LABELS[i];
    b.onclick = () => controller.selectDate(dash);
    box.appendChild(b);
  }
}
