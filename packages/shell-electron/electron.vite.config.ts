import { defineConfig, externalizeDepsPlugin } from "electron-vite";

// 仅外部化原生模块 better-sqlite3；core/shared 的入口是 TS 源码，
// 让 electron-vite 直接打包进输出，避免 Node 运行时无法 require .ts。
const corePlugin = externalizeDepsPlugin({
  exclude: ["@easylibary/core", "@easylibary/shared"],
});

export default defineConfig({
  main: {
    plugins: [corePlugin],
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
  },
});
