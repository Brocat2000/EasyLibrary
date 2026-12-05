/** 可持久化的设置项键（对齐 settings 表） */
export type SettingKey =
  | "default_begin"
  | "default_end"
  | "gap_seconds"
  | "max_workers"
  | "map_extract_enabled"
  | "plugmap_room_id"
  | "plugmap_exclude_ids"
  | "plugmap_default_plug"
  /** "1" 表示永久关闭每日闭馆提示 */
  | "library_closed_notice_disabled"
  /** 信息页自定义文案，JSON 字符串；缺省时使用内置默认文案 */
  | "info_copy_overrides";
