import type { AppController } from "../AppController";
import type { PlugValue } from "@easylibary/shared";
import {
  $,
  closeSheet,
  openSheet,
  toast,
} from "../utils/dom";

interface PlugMapSeat {
  name: string;
  devId: number;
  plug: "P" | "N";
}
interface PlugMapData {
  seats: PlugMapSeat[];
}

/** 打开插座设置弹窗 */
export async function openSettings(controller: AppController): Promise<void> {
  const value = await controller.app.settings.get("map_extract_enabled");
  ($("#setMapExtract") as HTMLInputElement).checked = value === "1";
  openSheet($("#setMask"));
}

async function toggleMapExtract(
  controller: AppController,
  checked: boolean,
): Promise<void> {
  await controller.app.settings.set(
    "map_extract_enabled",
    checked ? "1" : "0",
  );
  toast("设置已保存", "ok");
}

/** 用出厂平面图数据整体重置插座标注 */
async function resetDefault(controller: AppController): Promise<void> {
  if (
    !window.confirm("将用出厂平面图数据覆盖当前全部插座标注，确定恢复默认吗？")
  )
    return;

  await controller.app.tags.reset();
  const summaryRes = await fetch("/plugmap/_summary.json");
  const summary = (await summaryRes.json()) as Record<string, unknown>;

  for (const oldId of Object.keys(summary)) {
    const res = await fetch(`/plugmap/${oldId}.json`);
    if (!res.ok) continue;
    const data = (await res.json()) as PlugMapData;
    const tags: Record<string, PlugValue> = {};
    const names: Record<string, string> = {};
    for (const s of data.seats) {
      tags[String(s.devId)] = s.plug === "P" ? 1 : 0;
      names[String(s.devId)] = s.name;
    }
    await controller.app.tags.bulkUpsert(tags, { source: "default", names });
  }

  controller.state.tags = await controller.app.tags.all();
  controller.hooks.grid();
  controller.hooks.favs();
  toast("已恢复默认插座数据", "ok");
}

/** 绑定插座设置弹窗（仅一次） */
export function bindSettingsDialog(controller: AppController): void {
  $("#setMapExtract").onchange = (e) =>
    toggleMapExtract(controller, (e.target as HTMLInputElement).checked);
  $("#btnResetDefault").onclick = () => resetDefault(controller);
  $("#setClose").onclick = () => closeSheet($("#setMask"));
  $("#setMask").onclick = (e) => {
    if ((e.target as HTMLElement).id === "setMask")
      closeSheet($("#setMask"));
  };
}
