/** 收藏（偏好）座位，对齐 fav_seats 表 */
export interface FavoriteSeat {
  devId: string;
  devName?: string;
  roomId?: string;
  roomName?: string;
  sortNo: number;
  addedAt?: string;
}
