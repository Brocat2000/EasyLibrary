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
  x: number;
  y: number;
  plug: "P" | "N";
}

interface PlugMapData {
  roomId: string;
  name: string;
  w: number;
  h: number;
  img: string;
  seats: PlugMapSeat[];
}

interface SummaryEntry {
  name: string;
}

const cache = new Map<string, PlugMapData>();
let summaryCache: Record<string, SummaryEntry> | null = null;

async function loadSummary(): Promise<Record<string, SummaryEntry>> {
  if (summaryCache) return summaryCache;
  try {
    const r = await fetch("/plugmap/_summary.json");
    summaryCache = r.ok
      ? ((await r.json()) as Record<string, SummaryEntry>)
      : {};
  } catch {
    summaryCache = {};
  }
  return summaryCache;
}

async function plugFileFor(
  controller: AppController,
  curRoomId: string,
): Promise<string | null> {
  const cur = controller.state.rooms.find(
    (r) => String(r.roomId) === String(curRoomId),
  );
  if (!cur) return null;
  const sum = await loadSummary();
  for (const oldId of Object.keys(sum)) {
    if (sum[oldId].name === cur.name) return oldId;
  }
  return null;
}

/** 打开插座数据弹窗 */
export async function openMap(controller: AppController): Promise<void> {
  const { state } = controller;
  if (!state.rooms.length) {
    toast("区域还没加载完，稍后再试", "error");
    return;
  }
  const sel = $("#mapRoom") as HTMLSelectElement;
  sel.innerHTML = state.rooms
    .map((r) => `<option value="${r.roomId}">${r.name}</option>`)
    .join("");
  const prefer = String(state.roomId || state.rooms[0].roomId);
  sel.value = state.rooms.some((r) => String(r.roomId) === prefer)
    ? prefer
    : String(state.rooms[0].roomId);
  openSheet($("#mapMask"));
  await loadMap(controller, sel.value);
}

async function loadMap(
  controller: AppController,
  curRoomId: string,
): Promise<void> {
  $("#mapDots").innerHTML = "";
  $("#mapCount").textContent = "识别中…";
  const plugFile = await plugFileFor(controller, curRoomId);
  if (!plugFile) {
    $("#mapCount").textContent = "这间房没有平面图数据";
    return;
  }

  let data = cache.get(plugFile);
  if (!data) {
    const res = await fetch(`/plugmap/${plugFile}.json`);
    if (!res.ok) {
      $("#mapCount").textContent = "平面图数据加载失败";
      return;
    }
    data = (await res.json()) as PlugMapData;
    cache.set(plugFile, data);
  }
  $<HTMLImageElement>("#mapImg").src = data.img.startsWith("/")
    ? data.img
    : `/${data.img}`;
  drawMap(controller, data);
}

function drawMap(controller: AppController, data: PlugMapData): void {
  const dots = $("#mapDots");
  dots.innerHTML = "";
  let p = 0;
  let n = 0;
  for (const s of data.seats) {
    const el = document.createElement("span");
    el.className = "mapdot" + (s.plug === "P" ? "" : " n");
    el.style.left = (s.x / data.w) * 100 + "%";
    el.style.top = (s.y / data.h) * 100 + "%";
    const inDb = controller.state.tags[String(s.devId)];
    el.title =
      `${s.name}｜${s.plug === "P" ? "带电源" : "普通"}` +
      (inDb !== undefined ? "（已入库）" : "（未入库）");
    if (s.plug === "P") p++;
    else n++;
  }
  const saved = data.seats.filter(
    (s) => controller.state.tags[String(s.devId)] !== undefined,
  ).length;
  $("#mapCount").textContent =
    `${data.name}：共 ${data.seats.length} 座｜带电源 ${p}、普通 ${n}｜已入库 ${saved} 座`;
}

async function applyMap(controller: AppController): Promise<void> {
  const sel = $("#mapRoom") as HTMLSelectElement;
  const data = cache.get(
    (await plugFileFor(controller, sel.value)) ?? "",
  );
  if (!data) return;
  const tags: Record<string, PlugValue> = {};
  const names: Record<string, string> = {};
  for (const s of data.seats) {
    tags[String(s.devId)] = s.plug === "P" ? 1 : 0;
    names[String(s.devId)] = s.name;
  }
  const result = await controller.app.tags.bulkUpsert(tags, {
    roomId: sel.value,
    source: "map",
    names,
  });
  controller.state.tags = await controller.app.tags.all();
  drawMap(controller, data);
  controller.hooks.grid();
  controller.hooks.favs();
  toast(`已写入数据库 ${result.written} 条（当前共 ${result.count} 条）`, "ok");
}

/** 绑定插座数据弹窗按钮（仅一次） */
export function bindMapDialog(controller: AppController): void {
  $("#mapRoom").onchange = (e) =>
    loadMap(controller, (e.target as HTMLSelectElement).value);
  $("#mapApply").onclick = () => applyMap(controller);
  $("#mapClose").onclick = () => closeSheet($("#mapMask"));
}
