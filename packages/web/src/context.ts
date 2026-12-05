import type { AppFacade } from "@easylibary/core";
import type { UiState } from "./uiState";

/** 视图模块共享上下文 */
export interface AppContext {
  app: AppFacade;
  state: UiState;
  /** 重新渲染主界面（数据变更后调用） */
  rerender: () => Promise<void> | void;
}
