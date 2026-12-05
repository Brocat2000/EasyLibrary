export type InfoTabId =
  | "about"
  | "guide"
  | "android"
  | "privacy"
  | "licenses"
  | "changelog";

export interface InfoTabCopy {
  label: string;
  title: string;
  body: string;
}

export interface InfoCopy {
  footerNote: string;
  tabs: Record<InfoTabId, InfoTabCopy>;
}

export interface InfoOverrides {
  footerNote?: string;
  tabs?: Partial<Record<InfoTabId, Partial<InfoTabCopy>>>;
}

export const INFO_TAB_ORDER: InfoTabId[] = [
  "about",
  "guide",
  "android",
  "privacy",
  "licenses",
  "changelog",
];

export const CURRENT_VERSION = "v2.4.4";

export const OPEN_SOURCE_ITEMS = [
  {
    name: "Electron",
    purpose: "桌面应用运行框架",
    license: "MIT",
    url: "https://www.electronjs.org/",
  },
  {
    name: "electron-builder",
    purpose: "安装包构建",
    license: "MIT",
    url: "https://www.electron.build/",
  },
  {
    name: "electron-updater",
    purpose: "GitHub Releases 自动更新",
    license: "MIT",
    url: "https://github.com/electron-userland/electron-builder",
  },
  {
    name: "electron-vite",
    purpose: "Electron 构建工具",
    license: "MIT",
    url: "https://electron-vite.org/",
  },
  {
    name: "electron-log",
    purpose: "本地日志",
    license: "MIT",
    url: "https://github.com/megahertz/electron-log",
  },
  {
    name: "better-sqlite3",
    purpose: "本地 SQLite 数据库",
    license: "MIT",
    url: "https://github.com/WiseLibs/better-sqlite3",
  },
  {
    name: "TypeScript",
    purpose: "类型系统与编译",
    license: "Apache-2.0",
    url: "https://www.typescriptlang.org/",
  },
  {
    name: "Vite",
    purpose: "开发与构建工具",
    license: "MIT",
    url: "https://vite.dev/",
  },
  {
    name: "Vitest",
    purpose: "单元测试框架",
    license: "MIT",
    url: "https://vitest.dev/",
  },
  {
    name: "png-to-ico",
    purpose: "Windows 图标生成",
    license: "MIT",
    url: "https://github.com/stevemao/png-to-ico",
  },
] as const;

const DEFAULT_COPY: InfoCopy = {
  footerNote:
    "插座数据由学校平面图自动识别并写入本机数据库；座位空余与预约状态来自学校图书馆座位系统，结果以学校系统为准。",
  tabs: {
    about: {
      label: "软件信息",
      title: "EasyLibrary",
      body:
        "简介\n" +
        "EasyLibrary 是一款面向图书馆座位查询与预约辅助的桌面工具，支持座位状态查看、平面图选座、收藏、插座标注、一键选座和定时选座。\n\n" +
        "项目初衷\n" +
        "EasyLibrary 由 Brocat2000 与伙伴共同开发，希望让选座更方便，把时间留给更有意义的事。\n\n" +
        "数据来源\n" +
        "座位空余、预约状态和房间信息来自学校图书馆座位系统。\n" +
        "插座标注、收藏、设置和定时任务保存在本机数据库。\n" +
        "所有预约结果以学校系统返回结果为准。\n\n" +
        "非官方声明\n" +
        "本软件为个人学习项目，与学校及图书馆无官方关联，不提供学校系统之外的座位保证。\n\n" +
        "使用约定\n" +
        "当前版本及以后由 Brocat2000 维护的所有版本，对图书馆系统的访问频率与正常人类访问频率一致，不会给图书馆系统造成额外负担。\n" +
        "为保证资源平等，任何人不得以本项目源码为基础制作任何自动化抢座或占座脚本。学校凭证隔日过期，本身也不支持此类操作；违者后果自行承担。\n\n" +
        "项目主页\n" +
        "https://github.com/Brocat2000/EasyLibrary\n\n" +
        "主要技术栈\n" +
        "TypeScript、Electron、Vite、pnpm、better-sqlite3、electron-log。",
    },
    guide: {
      label: "使用指南",
      title: "使用指南",
      body:
        "基本流程\n" +
        "1. 点击“登录”，在弹出的登录窗口中完成学校账号登录。\n" +
        "2. 选择日期、开始时间、结束时间和区域。\n" +
        "3. 在窗格视图或平面图视图中查看座位状态。\n" +
        "4. 点击空闲座位，按提示完成预约。\n" +
        "5. 可收藏常用座位，并使用一键选座自动选择可用座位。\n" +
        "6. 可手动标记座位是否带插座，标注结果保存在本机。\n" +
        "7. 可创建定时选座任务，由软件在指定时间自动执行。\n\n" +
        "状态说明\n" +
        "空闲：当前所选时段内可以预约。\n" +
        "正在使用：座位当前已签到使用。\n" +
        "已预约：当前时段已被预约，但使用人可能尚未签到。\n" +
        "不可选：座位关闭、不可预约或当前条件下无法选择。\n\n" +
        "时间规则\n" +
        "可预约时间为每天 07:00–22:15。\n" +
        "最短预约时长为 30 分钟。\n" +
        "22:15 至次日 06:00 期间，系统会显示闭馆提示。\n\n" +
        "常见问题\n" +
        "提示“用户未登录”或 code=300：登录状态已过期，请重新登录。\n" +
        "提示“请求频繁”：学校接口限制了请求频率，请稍后再试。\n" +
        "房间没有背景图：可能是本地背景资源缺失，不影响座位数据查询。\n" +
        "软件运行异常：可查看 %APPDATA%\\EasyLibrary\\logs\\main.log。",
    },
    android: {
      label: "Android版",
      title: "Android 版",
      body:
        "正在开发中。\n\n" +
        "Android 版尚未发布，开发完成后会在这里提供下载方式与安装说明。",
    },
    privacy: {
      label: "隐私与数据",
      title: "隐私与数据",
      body:
        "本地保存的数据\n" +
        "软件会在本机保存座位插座标注、收藏座位、软件设置、定时选座任务和运行日志。\n\n" +
        "登录凭证\n" +
        "登录凭证通过 Electron safeStorage 加密后保存在本机。\n" +
        "退出登录时会清除本地保存的登录凭证。\n" +
        "软件不会主动向第三方上传账号、密码或 Cookie。\n\n" +
        "网络请求\n" +
        "座位和预约相关请求仅发送至学校图书馆系统。\n" +
        "Cookie 由桌面主进程自动注入，渲染层不手动透传 Cookie。\n" +
        "桌面生产环境通过 el:// 本地协议转发请求。\n\n" +
        "日志安全\n" +
        "日志会对 Cookie、token、密码、凭证等敏感信息进行脱敏处理，不记录敏感原文。\n\n" +
        "第三方统计\n" +
        "本软件不包含广告、第三方统计脚本或后台追踪服务。",
    },
    licenses: {
      label: "开源许可",
      title: "开源项目与许可证",
      body:
        "本项目自身以 MIT 许可证开源，全文见仓库根目录 LICENSE 文件；复用代码时请保留版权声明与许可声明。\n" +
        "EasyLibrary 使用了以下开源项目。感谢相关开发者和开源社区。\n" +
        "下方许可证信息已按各依赖包 package.json 的 license 字段核对。",
    },
    changelog: {
      label: "更新日志",
      title: "更新日志",
      body:
        "v2.4.4\n" +
        "新增：仓库补充 MIT 许可证文件（LICENSE）。\n" +
        "优化：软件信息页“开源许可”标签说明本项目自身采用 MIT 许可证。\n\n" +
        "v2.4.3\n" +
        "新增：软件信息页与 README 增加项目初衷、访问频率承诺与禁止抢座声明。\n\n" +
        "v2.4.2\n" +
        "新增：软件信息页展示项目主页链接。\n" +
        "优化：信息页正文中的网址可直接点击打开。\n" +
        "验证：2.4.0 客户端通过内置更新升级到 2.4.1 成功。\n\n" +
        "v2.4.1\n" +
        "新增：软件信息页新增“Android版”标签，当前显示正在开发中。\n\n" +
        "v2.4.0\n" +
        "新增：软件信息页与软件更新面板。\n" +
        "新增：通过 GitHub Releases 检查、下载并安装新版本。\n" +
        "新增：闭馆提示，并支持永久关闭。\n" +
        "新增：楼层可约带插座数量统计与条件高亮。\n" +
        "新增：定时选座任务管理。\n" +
        "新增：极简应用图标、开屏图和品牌标识。\n" +
        "优化：统一预约时间规则为 07:00–22:15。\n" +
        "优化：校准平面图座位点位，使格点中心与桌位对齐。\n" +
        "优化：界面升级为清爽薄荷青风格。\n" +
        "优化：完善本地日志、凭证加密和生产环境请求协议。\n\n" +
        "已知限制\n" +
        "实时数据可用性取决于学校图书馆系统。\n" +
        "自动更新仅在安装版中可用，免安装版请手动下载。\n" +
        "Android 版正在开发中，可查看“Android版”标签了解进展。",
    },
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringField(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0
    ? value
    : undefined;
}

function parseTabOverride(value: unknown): Partial<InfoTabCopy> | undefined {
  if (!isRecord(value)) return undefined;
  const out: Partial<InfoTabCopy> = {};
  const label = stringField(value.label);
  const title = stringField(value.title);
  const body = stringField(value.body);
  if (label) out.label = label;
  if (title) out.title = title;
  if (body) out.body = body;
  return Object.keys(out).length ? out : undefined;
}

export function parseInfoOverrides(raw: string | null): InfoOverrides {
  if (!raw) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!isRecord(parsed)) return {};

  const out: InfoOverrides = {};
  const footerNote = stringField(parsed.footerNote);
  if (footerNote) out.footerNote = footerNote;

  if (isRecord(parsed.tabs)) {
    for (const id of INFO_TAB_ORDER) {
      const tab = parseTabOverride(parsed.tabs[id]);
      if (tab) {
        out.tabs ??= {};
        out.tabs[id] = tab;
      }
    }
  }
  return out;
}

export function mergeInfoCopy(overrides: InfoOverrides = {}): InfoCopy {
  const merged = structuredClone(DEFAULT_COPY);
  if (overrides.footerNote) merged.footerNote = overrides.footerNote;
  if (overrides.tabs) {
    for (const id of INFO_TAB_ORDER) {
      const patch = overrides.tabs[id];
      if (!patch) continue;
      merged.tabs[id] = { ...merged.tabs[id], ...patch };
    }
  }
  return merged;
}

export function getDefaultInfoCopy(): InfoCopy {
  return structuredClone(DEFAULT_COPY);
}
