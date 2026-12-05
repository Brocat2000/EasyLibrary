import { defineConfig } from "vite";

// 浏览器开发形态：把 /ic-web 同源请求代理到学校站点，绕过浏览器 CORS 限制。
// 生产形态（Electron 主进程 / Node）无此限制，直接用绝对 URL。
export default defineConfig({
  // 相对路径，便于 Electron 打包后用 file:// 加载（dev server 下同样正常）
  base: "./",
  server: {
    port: 5173,
    proxy: {
      "/ic-web": {
        target: "https://libzw.ustb.edu.cn",
        changeOrigin: true,
        secure: true,
      },
    },
  },
  build: {
    outDir: "dist",
    sourcemap: true,
  },
});
