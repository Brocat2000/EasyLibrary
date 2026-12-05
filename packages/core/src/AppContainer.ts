import type {
  AuthPort,
  Credential,
  LoggerPort,
  NotificationInput,
  NotificationPort,
  Result,
  SchedulerPort,
  StoragePort,
} from "@easylibary/shared";
import { createNullLogger } from "@easylibary/shared";
import { RemoteApiClient } from "./remote/RemoteApiClient";
import { FavoriteService } from "./services/FavoriteService";
import { ReservationService } from "./services/ReservationService";
import { ScheduledService } from "./services/ScheduledService";
import { SeatService } from "./services/SeatService";
import { SettingService } from "./services/SettingService";
import { TagService } from "./services/TagService";
import { defaultClock, type Clock } from "./services/clock";

/** 壳层注入的端口集合 */
export interface AppContainerOptions {
  storage: StoragePort;
  auth: AuthPort;
  notification: NotificationPort;
  scheduler: SchedulerPort;
  logger?: LoggerPort;
  clock?: Clock;
  maxWorkers?: number;
  gapSeconds?: number;
  apiBase?: string;
}

/** 登录状态 */
export interface AuthStatus {
  loggedIn: boolean;
  credential: Credential | null;
}

/** 应用门面：UI 只与该结构交互 */
export interface AppFacade {
  auth: {
    login(): Promise<Result<{ name?: string }>>;
    logout(): Promise<void>;
    status(): Promise<AuthStatus>;
  };
  seats: SeatService;
  reservations: ReservationService;
  tags: TagService;
  favorites: FavoriteService;
  settings: SettingService;
  scheduled: ScheduledService;
  /** 系统通知（定时任务执行结果等） */
  notify(input: NotificationInput): void;
}

/** DI 组装入口：接收壳注入的端口，组装并暴露应用门面 */
export class AppContainer implements AppFacade {
  readonly auth: AppFacade["auth"];
  readonly seats: SeatService;
  readonly reservations: ReservationService;
  readonly tags: TagService;
  readonly favorites: FavoriteService;
  readonly settings: SettingService;
  readonly scheduled: ScheduledService;
  readonly notify: AppFacade["notify"];

  constructor(options: AppContainerOptions) {
    const clock = options.clock ?? defaultClock;
    const logger = options.logger ?? createNullLogger();
    const remote = new RemoteApiClient({
      auth: options.auth,
      logger,
      maxWorkers: options.maxWorkers,
      gapSeconds: options.gapSeconds,
      apiBase: options.apiBase,
    });

    this.auth = {
      login: () => options.auth.login(),
      logout: () => options.auth.logout(),
      status: async () => ({
        loggedIn: await options.auth.isLoggedIn(),
        credential: await options.auth.getCredential(),
      }),
    };
    this.seats = new SeatService({ remote, storage: options.storage, clock, logger });
    this.reservations = new ReservationService(remote);
    this.tags = new TagService(options.storage);
    this.favorites = new FavoriteService(options.storage);
    this.settings = new SettingService(options.storage);
    this.scheduled = new ScheduledService(
      options.storage,
      options.scheduler,
      logger,
    );
    this.notify = (input) => options.notification.show(input);
  }
}
