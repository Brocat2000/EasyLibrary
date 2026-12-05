import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";
import type { Credential, ElectronBridge, ScheduledJob, UpdateState } from "@easylibary/shared";

const bridge: ElectronBridge = {
  isDesktop: true,
  storage: {
    getTags: () => ipcRenderer.invoke("storage:getTags"),
    upsertTags: (tags, meta) =>
      ipcRenderer.invoke("storage:upsertTags", tags, meta),
    resetTags: () => ipcRenderer.invoke("storage:resetTags"),
    getFavorites: () => ipcRenderer.invoke("storage:getFavorites"),
    addFavorite: (seat) => ipcRenderer.invoke("storage:addFavorite", seat),
    removeFavorite: (devId) =>
      ipcRenderer.invoke("storage:removeFavorite", devId),
    reorderFavorites: (ids) =>
      ipcRenderer.invoke("storage:reorderFavorites", ids),
    getSetting: (key) => ipcRenderer.invoke("storage:getSetting", key),
    setSetting: (key, value) =>
      ipcRenderer.invoke("storage:setSetting", key, value),
    getScheduledJob: () => ipcRenderer.invoke("storage:getScheduledJob"),
    createScheduledJob: (job) =>
      ipcRenderer.invoke("storage:createScheduledJob", job),
    updateScheduledJob: (id, patch) =>
      ipcRenderer.invoke("storage:updateScheduledJob", id, patch),
    clearScheduledJobHistory: () =>
      ipcRenderer.invoke("storage:clearScheduledJobHistory"),
  },
  auth: {
    login: () => ipcRenderer.invoke("auth:login"),
    logout: () => ipcRenderer.invoke("auth:logout"),
    getCredential: () => ipcRenderer.invoke("auth:getCredential"),
    isLoggedIn: () => ipcRenderer.invoke("auth:isLoggedIn"),
    onCredentialChange: (cb: (c: Credential | null) => void) => {
      const listener = (_e: IpcRendererEvent, c: Credential | null): void =>
        cb(c);
      ipcRenderer.on("auth:credentialChanged", listener);
      return () =>
        ipcRenderer.removeListener("auth:credentialChanged", listener);
    },
  },
  notification: {
    show: (input) => ipcRenderer.invoke("notification:show", input),
  },
  scheduler: {
    schedule: (job) => ipcRenderer.invoke("scheduler:schedule", job),
    cancel: (taskName) => ipcRenderer.invoke("scheduler:cancel", taskName),
    exists: (taskName) => ipcRenderer.invoke("scheduler:exists", taskName),
    onTrigger: (cb) => {
      const listener = (_e: IpcRendererEvent, job: ScheduledJob): void => cb(job);
      ipcRenderer.on("scheduler:trigger", listener);
      return () => ipcRenderer.removeListener("scheduler:trigger", listener);
    },
  },
  updater: {
    check: () => ipcRenderer.invoke("update:check"),
    download: () => ipcRenderer.invoke("update:download"),
    install: () => ipcRenderer.invoke("update:install"),
    getState: () => ipcRenderer.invoke("update:getState"),
    onState: (cb: (state: UpdateState) => void) => {
      const listener = (_e: IpcRendererEvent, next: UpdateState): void =>
        cb(next);
      ipcRenderer.on("update:stateChanged", listener);
      return () =>
        ipcRenderer.removeListener("update:stateChanged", listener);
    },
  },
  logger: {
    log: (level, args) => ipcRenderer.invoke("logger:log", level, args),
  },
};

contextBridge.exposeInMainWorld("easylibary", bridge);
