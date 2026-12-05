import Database from "better-sqlite3";
import type {
  FavoriteSeat,
  PlugValue,
  ScheduledJob,
  SettingKey,
  StoragePort,
  TagUpsertMeta,
} from "@easylibary/shared";

interface PlugRow {
  dev_id: string;
  plug: number;
  dev_name: string | null;
  room_id: string | null;
  source: string | null;
  updated_at: string | null;
}

interface FavRow {
  dev_id: string;
  dev_name: string | null;
  room_id: string | null;
  room_name: string | null;
  sort_no: number | null;
  added_at: string | null;
}

interface JobRow {
  id: number;
  task_name: string | null;
  run_date: string;
  run_time: string;
  begin_time: string;
  end_time: string;
  status: string;
  seat_name: string | null;
  message: string | null;
  notified: number | null;
  created_at: string | null;
  updated_at: string | null;
}

const JOB_COLUMN_MAP: Record<string, string> = {
  taskName: "task_name",
  runDate: "run_date",
  runTime: "run_time",
  beginTime: "begin_time",
  endTime: "end_time",
  status: "status",
  seatName: "seat_name",
  message: "message",
  notified: "notified",
  createdAt: "created_at",
  updatedAt: "updated_at",
};

function nowStamp(): string {
  const d = new Date();
  const p = (n: number): string => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(
    d.getHours(),
  )}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** better-sqlite3 版 StoragePort，沿用现有四张表，snake_case 落库、camelCase 出参 */
export class SqliteStorageAdapter implements StoragePort {
  private readonly db: Database.Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS plug_tags (
        dev_id      TEXT PRIMARY KEY,
        plug        INTEGER NOT NULL,
        dev_name    TEXT,
        room_id     TEXT,
        source      TEXT,
        updated_at  TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_plug_tags_room ON plug_tags(room_id);
      CREATE TABLE IF NOT EXISTS fav_seats (
        dev_id      TEXT PRIMARY KEY,
        dev_name    TEXT,
        room_id     TEXT,
        room_name   TEXT,
        sort_no     INTEGER,
        added_at    TEXT
      );
      CREATE TABLE IF NOT EXISTS settings (
        key     TEXT PRIMARY KEY,
        value   TEXT
      );
      CREATE TABLE IF NOT EXISTS scheduled_jobs (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        task_name   TEXT UNIQUE,
        run_date    TEXT,
        run_time    TEXT,
        begin_time  TEXT,
        end_time    TEXT,
        status      TEXT,
        seat_name   TEXT,
        message     TEXT,
        notified    INTEGER DEFAULT 0,
        created_at  TEXT,
        updated_at  TEXT
      );
    `);
  }

  close(): void {
    this.db.close();
  }

  // ---- 标签 ----------------------------------------------------------------
  async getTags(): Promise<Record<string, PlugValue>> {
    const rows = this.db
      .prepare("SELECT dev_id, plug FROM plug_tags")
      .all() as Array<Pick<PlugRow, "dev_id" | "plug">>;
    return Object.fromEntries(
      rows.map((r) => [r.dev_id, r.plug as PlugValue]),
    );
  }

  async upsertTags(
    tags: Record<string, PlugValue>,
    meta?: TagUpsertMeta,
  ): Promise<void> {
    const entries = Object.entries(tags);
    if (!entries.length) return;
    const stamp = nowStamp();
    const roomId = meta?.roomId ?? null;
    const source = meta?.source ?? "user";
    const names = meta?.names ?? {};

    const stmt = this.db.prepare(`
      INSERT INTO plug_tags (dev_id, plug, dev_name, room_id, source, updated_at)
      VALUES (@dev_id, @plug, @dev_name, @room_id, @source, @updated_at)
      ON CONFLICT(dev_id) DO UPDATE SET
        plug = excluded.plug,
        dev_name = COALESCE(excluded.dev_name, plug_tags.dev_name),
        room_id = COALESCE(excluded.room_id, plug_tags.room_id),
        source = excluded.source,
        updated_at = excluded.updated_at
    `);

    const writeAll = this.db.transaction(
      (rows: Array<Record<string, unknown>>): void => {
        for (const row of rows) stmt.run(row);
      },
    );
    writeAll(
      entries.map(([devId, plug]) => ({
        dev_id: String(devId),
        plug,
        dev_name: names[devId] ?? null,
        room_id: roomId ? String(roomId) : null,
        source,
        updated_at: stamp,
      })),
    );
  }

  async resetTags(): Promise<void> {
    this.db.prepare("DELETE FROM plug_tags").run();
  }

  // ---- 收藏 ----------------------------------------------------------------
  async getFavorites(): Promise<FavoriteSeat[]> {
    const rows = this.db
      .prepare(
        `SELECT dev_id, dev_name, room_id, room_name, sort_no, added_at
         FROM fav_seats ORDER BY sort_no, added_at`,
      )
      .all() as FavRow[];
    return rows.map((r) => ({
      devId: r.dev_id,
      devName: r.dev_name ?? "",
      roomId: r.room_id ?? "",
      roomName: r.room_name ?? "",
      sortNo: r.sort_no ?? 0,
      addedAt: r.added_at ?? "",
    }));
  }

  async addFavorite(seat: FavoriteSeat): Promise<void> {
    this.db
      .prepare(
        `INSERT INTO fav_seats (dev_id, dev_name, room_id, room_name, sort_no, added_at)
         VALUES (@dev_id, @dev_name, @room_id, @room_name, @sort_no, @added_at)
         ON CONFLICT(dev_id) DO UPDATE SET
           dev_name = COALESCE(excluded.dev_name, fav_seats.dev_name),
           room_id = COALESCE(excluded.room_id, fav_seats.room_id),
           room_name = COALESCE(excluded.room_name, fav_seats.room_name)`,
      )
      .run({
        dev_id: seat.devId,
        dev_name: seat.devName ?? null,
        room_id: seat.roomId ?? null,
        room_name: seat.roomName ?? null,
        sort_no: seat.sortNo,
        added_at: seat.addedAt ?? nowStamp(),
      });
  }

  async removeFavorite(devId: string): Promise<void> {
    this.db.prepare("DELETE FROM fav_seats WHERE dev_id = ?").run(
      String(devId),
    );
  }

  async reorderFavorites(orderedIds: string[]): Promise<void> {
    const stmt = this.db.prepare(
      "UPDATE fav_seats SET sort_no = ? WHERE dev_id = ?",
    );
    const reorder = this.db.transaction((ids: string[]): void => {
      ids.forEach((id, index) => stmt.run(index + 1, String(id)));
    });
    reorder(orderedIds);
  }

  // ---- 设置 ----------------------------------------------------------------
  async getSetting(key: SettingKey): Promise<string | null> {
    const row = this.db
      .prepare("SELECT value FROM settings WHERE key = ?")
      .get(key) as { value: string } | undefined;
    return row ? row.value : null;
  }

  async setSetting(key: SettingKey, value: string): Promise<void> {
    this.db
      .prepare(
        `INSERT INTO settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      )
      .run(key, value);
  }

  // ---- 定时任务记录 --------------------------------------------------------
  async getScheduledJob(): Promise<ScheduledJob | null> {
    const row = this.db
      .prepare("SELECT * FROM scheduled_jobs ORDER BY id DESC LIMIT 1")
      .get() as JobRow | undefined;
    return row ? this.toJob(row) : null;
  }

  async createScheduledJob(job: ScheduledJob): Promise<ScheduledJob> {
    const info = this.db
      .prepare(
        `INSERT INTO scheduled_jobs
           (task_name, run_date, run_time, begin_time, end_time,
            status, seat_name, message, notified, created_at, updated_at)
         VALUES
           (@task_name, @run_date, @run_time, @begin_time, @end_time,
            @status, @seat_name, @message, @notified, @created_at, @updated_at)`,
      )
      .run({
        task_name: job.taskName ?? null,
        run_date: job.runDate,
        run_time: job.runTime,
        begin_time: job.beginTime,
        end_time: job.endTime,
        status: job.status,
        seat_name: job.seatName ?? null,
        message: job.message ?? null,
        notified: job.notified ?? 0,
        created_at: job.createdAt ?? nowStamp(),
        updated_at: job.updatedAt ?? nowStamp(),
      });
    return { ...job, id: Number(info.lastInsertRowid) };
  }

  async updateScheduledJob(
    id: number,
    patch: Partial<ScheduledJob>,
  ): Promise<void> {
    const camelKeys = Object.keys(patch).filter((k) => k in JOB_COLUMN_MAP);
    if (!camelKeys.length) return;
    const params: Record<string, unknown> = { id };
    const setClauses: string[] = [];
    for (const camel of camelKeys) {
      const column = JOB_COLUMN_MAP[camel];
      params[column] = (patch as Record<string, unknown>)[camel];
      setClauses.push(`${column} = @${column}`);
    }
    this.db
      .prepare(
        `UPDATE scheduled_jobs SET ${setClauses.join(", ")} WHERE id = @id`,
      )
      .run(params);
  }

  async clearScheduledJobHistory(): Promise<void> {
    this.db.prepare("DELETE FROM scheduled_jobs").run();
  }

  private toJob(r: JobRow): ScheduledJob {
    return {
      id: r.id,
      taskName: r.task_name ?? undefined,
      runDate: r.run_date,
      runTime: r.run_time,
      beginTime: r.begin_time,
      endTime: r.end_time,
      status: r.status as ScheduledJob["status"],
      seatName: r.seat_name ?? undefined,
      message: r.message ?? undefined,
      notified: (r.notified ?? 0) as 0 | 1,
      createdAt: r.created_at ?? undefined,
      updatedAt: r.updated_at ?? undefined,
    };
  }
}
