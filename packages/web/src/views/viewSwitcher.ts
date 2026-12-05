import type { AppController } from "../AppController";
import { saveViewMode, type ViewMode } from "../uiState";
import { $, hide, show } from "../utils/dom";
import { hidePlanFloats, renderPlanView } from "./planView";

/** 切换窗格 / 平面图视图 */
export function switchView(controller: AppController, mode: ViewMode): void {
  if (mode !== "grid" && mode !== "plan") return;
  controller.state.viewMode = mode;
  saveViewMode(mode);

  document.querySelectorAll<HTMLElement>("#viewSeg .seg-btn").forEach((b) =>
    b.classList.toggle("active", b.dataset.view === mode),
  );

  const isPlan = mode === "plan";
  if (isPlan) {
    hide($("#rooms"));
    show($("#planView"));
  } else {
    show($("#rooms"));
    hide($("#planView"));
  }
  hidePlanFloats();
  if (isPlan) void renderPlanView(controller);
}
