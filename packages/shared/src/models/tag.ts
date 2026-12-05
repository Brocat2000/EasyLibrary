/** 插座标记值：1 有，0 无 */
export type PlugValue = 0 | 1;

/** 插座标注记录（对齐 plug_tags 表） */
export interface PlugTag {
  devId: string;
  plug: PlugValue;
  devName?: string;
  roomId?: string;
  source?: string;
  updatedAt?: string;
}

/** 标签批量写入的附加信息 */
export interface TagUpsertMeta {
  roomId?: string | null;
  source?: string;
  names?: Record<string, string>;
}
