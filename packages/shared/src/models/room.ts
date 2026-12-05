/** 区域（房间/楼层） */
export interface Room {
  roomId: string;
  name: string;
  totalCount?: number;
  remainCount?: number;
  children?: Room[];
}
