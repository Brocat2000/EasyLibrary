import type { FavoriteSeat, StoragePort } from "@easylibary/shared";

/** 收藏（偏好）应用服务 */
export class FavoriteService {
  constructor(private readonly storage: StoragePort) {}

  all(): Promise<FavoriteSeat[]> {
    return this.storage.getFavorites();
  }

  add(seat: FavoriteSeat): Promise<void> {
    return this.storage.addFavorite(seat);
  }

  remove(devId: string): Promise<void> {
    return this.storage.removeFavorite(devId);
  }

  reorder(orderedIds: string[]): Promise<void> {
    return this.storage.reorderFavorites(orderedIds);
  }
}
