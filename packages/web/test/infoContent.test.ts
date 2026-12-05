import { describe, expect, it } from "vitest";
import {
  INFO_TAB_ORDER,
  getDefaultInfoCopy,
  mergeInfoCopy,
  parseInfoOverrides,
} from "../src/views/infoContent";

describe("info content", () => {
  it("提供完整默认文案", () => {
    const copy = getDefaultInfoCopy();
    expect(copy.footerNote).toContain("学校图书馆座位系统");
    for (const id of INFO_TAB_ORDER) {
      expect(copy.tabs[id].label).toBeTruthy();
      expect(copy.tabs[id].title).toBeTruthy();
      expect(copy.tabs[id].body).toBeTruthy();
    }
  });

  it("软件信息页展示项目主页链接", () => {
    const copy = getDefaultInfoCopy();
    expect(copy.tabs.about.body).toContain(
      "https://github.com/Brocat2000/EasyLibrary",
    );
  });

  it("合并页脚和标签页自定义文案", () => {
    const raw = JSON.stringify({
      footerNote: "自定义页脚说明",
      tabs: {
        about: {
          title: "自定义标题",
          body: "自定义正文",
        },
      },
    });
    const copy = mergeInfoCopy(parseInfoOverrides(raw));
    expect(copy.footerNote).toBe("自定义页脚说明");
    expect(copy.tabs.about.title).toBe("自定义标题");
    expect(copy.tabs.about.body).toBe("自定义正文");
    expect(copy.tabs.guide.label).toBe("使用指南");
  });

  it("无效 JSON 或非法字段回退到默认口径", () => {
    const copy = mergeInfoCopy(
      parseInfoOverrides(
        JSON.stringify({
          footerNote: "",
          tabs: {
            unknown: { label: "未知标签" },
            guide: { title: 123 },
          },
        }),
      ),
    );
    expect(copy).toEqual(getDefaultInfoCopy());
    expect(mergeInfoCopy(parseInfoOverrides("not-json"))).toEqual(
      getDefaultInfoCopy(),
    );
  });
});
