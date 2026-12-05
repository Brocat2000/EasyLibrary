import type {
  FavoriteSeat,
  MyReservation,
  PlugValue,
  Room,
  ScheduledJob,
  Seat,
} from "@easylibary/shared";

/** 界面侧 localStorage 键（仅存视图偏好，业务数据在 IndexedDB） */
export const FOLD_KEY = "ustb-room-folded";
export const VIEW_KEY = "ustb-view-mode";
export const LEGACY_TAG_KEY = "ustb-seat-plugs";

export type FilterMode = "all" | "nowfree" | "free" | "plug";
export type ViewMode = "grid" | "plan";

/** 界面状态（仅 UI 持有，业务规则在 core） */
export interface UiState {
  loggedIn: boolean;
  userName: string;
  rooms: Room[];
  seats: Seat[];
  tags: Record<string, PlugValue>;
  favs: FavoriteSeat[];
  myReservations: MyReservation[];
  job: ScheduledJob | null;
  filter: FilterMode;
  roomId: string;
  /** YYYY-MM-DD */
  selectedDate: string;
  begin: Date | null;
  end: Date | null;
  pendingSeat: Seat | null;
  lastRaw: unknown;
  viewMode: ViewMode;
  folded: Set<string>;
  loaded: boolean;
}

function loadFolded(): Set<string> {
  try {
    const raw = localStorage.getItem(FOLD_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function loadViewMode(): ViewMode {
  return localStorage.getItem(VIEW_KEY) === "plan" ? "plan" : "grid";
}

export function createUiState(now: Date): UiState {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return {
    loggedIn: false,
    userName: "",
    rooms: [],
    seats: [],
    tags: {},
    favs: [],
    myReservations: [],
    job: null,
    filter: "all",
    roomId: "",
    selectedDate: `${y}-${m}-${d}`,
    begin: null,
    end: null,
    pendingSeat: null,
    lastRaw: null,
    viewMode: loadViewMode(),
    folded: loadFolded(),
    loaded: false,
  };
}

export function saveFolded(folded: Set<string>): void {
  localStorage.setItem(FOLD_KEY, JSON.stringify([...folded]));
}

export function saveViewMode(mode: ViewMode): void {
  localStorage.setItem(VIEW_KEY, mode);
}
