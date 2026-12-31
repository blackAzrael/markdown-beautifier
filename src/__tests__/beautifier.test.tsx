import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DEFAULT_BEAUTIFIER_SETTINGS } from "@/data/presets";
import { hashTagToColorSlot } from "@/services/colorfulTagsExtension";
import { FileIconManager } from "@/services/fileIconManager";
import { resolveFileOrFolderIcon } from "@/services/fileIconResolver";
import { computeDocumentHeadingNumbers } from "@/services/headingNumberingExtension";
import { buildGreetingInfo } from "@/services/personalHomeManager";
import { computeNoteStats } from "@/services/readingMetaBarManager";
import { buildDynamicCssVariables, StyleManager } from "@/services/styleManager";
import SettingsView from "@/ui/SettingsView";

describe("computeDocumentHeadingNumbers (纯视觉自动章节编号引擎)", () => {
    it("numbers H1~H4 hierarchically and ignores YAML frontmatter & `#` inside fenced code blocks", () => {
        const doc = [
            "---",
            "title: 测试文档",
            "# yaml comment",
            "---",
            "# 第一章",
            "## 第一节",
            "```python",
            "# python comment should NOT be numbered",
            "print('hello')",
            "```",
            "### 子小节 A",
            "## 第二节",
            "# 第二章",
            "### 跳过二级直接三级",
        ];

        const map = computeDocumentHeadingNumbers(doc, false);
        expect(map.get(2)).toBeUndefined();
        expect(map.get(7)).toBeUndefined();

        expect(map.get(4)?.label).toBe("1.");
        expect(map.get(5)?.label).toBe("1.1");
        expect(map.get(10)?.label).toBe("1.1.1");
        expect(map.get(11)?.label).toBe("1.2");
        expect(map.get(12)?.label).toBe("2.");
        expect(map.get(13)?.label).toBe("2.1.1");
    });

    it("supports starting section numbers from H2 while keeping H1 unnumbered as document title", () => {
        const doc = ["# 文章主标题", "## 背景", "### 现状", "## 方案"];
        const map = computeDocumentHeadingNumbers(doc, true);
        expect(map.get(0)).toBeUndefined();
        expect(map.get(1)?.label).toBe("1.");
        expect(map.get(2)?.label).toBe("1.1");
        expect(map.get(3)?.label).toBe("2.");
    });
});

describe("v0.3.0 Personal Studio Widgets & Multi-Color Tags", () => {
    it("deterministically hashes tags to color slots 1..6", () => {
        const slotA = hashTagToColorSlot("#知识库/设计");
        const slotB = hashTagToColorSlot("知识库/设计");
        expect(slotA).toBe(slotB);
        expect(slotA).toBeGreaterThanOrEqual(1);
        expect(slotA).toBeLessThanOrEqual(6);
    });

    it("computes accurate CJK + English word count, sections, and task completion stats", () => {
        const md = [
            "---",
            "tags: [work]",
            "---",
            "# 年度复盘",
            "这是一段包含 English words 的正文。",
            "- [x] 完成架构设计",
            "- [ ] 补充体验细节",
            "```ts",
            "# code comment ignored",
            "- [x] ignored task in code",
            "```",
            "## 下一阶段",
        ].join("\n");

        const stats = computeNoteStats(md);
        expect(stats.sectionCount).toBe(2);
        expect(stats.totalTasks).toBe(2);
        expect(stats.doneTasks).toBe(1);
        expect(stats.wordCount).toBeGreaterThan(15);
        expect(stats.readingMinutes).toBe(1);
    });

    it("builds time-of-day personalized greeting and clock info", () => {
        const morning = new Date(2026, 11, 29, 8, 45, 0);
        const info = buildGreetingInfo(morning, "Dengli");
        expect(info.timeText).toBe("08:45");
        expect(info.greetingText).toContain("早安，Dengli");
        expect(info.dateMetaText).toContain("2026年12月29日");
    });
});

describe("v0.4.0 Native Smart File, Folder, Tab & Title Icon System", () => {
    it("semantically resolves folders, daily notes, tasks, security notes, extensions, and custom overrides", () => {
        const baseCfg = {
            fileIconMode: "semantic-color" as const,
            customFileIcons: {
                "插件演示.md": { icon: "🚀", color: "slot-4" },
                "备忘录/专属目录": { icon: "lucide-star", color: "#ec4899" },
            },
        };

        // Semantic folders
        expect(resolveFileOrFolderIcon("备忘录/工作", true, true, baseCfg).icon).toBe("briefcase");
        expect(resolveFileOrFolderIcon("开发笔记", true, false, baseCfg).icon).toBe("code-2");
        expect(resolveFileOrFolderIcon("开发笔记/note/waf", true, true, baseCfg).icon).toBe(
            "shield-check"
        );

        // Generic folders reflect open vs closed state
        expect(resolveFileOrFolderIcon("杂项合集", true, true, baseCfg).icon).toBe("folder-open");
        expect(resolveFileOrFolderIcon("杂项合集", true, false, baseCfg).icon).toBe("folder");

        // Semantic Markdown notes & non-md extensions
        expect(resolveFileOrFolderIcon("备忘录/工作/2026-12-28.md", false, false, baseCfg).icon).toBe(
            "calendar-days"
        );
        expect(resolveFileOrFolderIcon("备忘录/工作/待办事项.md", false, false, baseCfg).icon).toBe(
            "list-todo"
        );
        expect(resolveFileOrFolderIcon("每日巡检.md", false, false, baseCfg).icon).toBe(
            "shield-check"
        );
        expect(resolveFileOrFolderIcon("架构图.canvas", false, false, baseCfg).icon).toBe(
            "layout-dashboard"
        );

        // Explicit user overrides (Emoji & Lucide)
        const emojiCustom = resolveFileOrFolderIcon("插件演示.md", false, false, baseCfg);
        expect(emojiCustom.isCustom).toBe(true);
        expect(emojiCustom.isEmoji).toBe(true);
        expect(emojiCustom.icon).toBe("🚀");
        expect(emojiCustom.cssColor).toBe("var(--mb-h4)");

        const lucideCustom = resolveFileOrFolderIcon("备忘录/专属目录", true, false, baseCfg);
        expect(lucideCustom.isCustom).toBe(true);
        expect(lucideCustom.isEmoji).toBe(false);
        expect(lucideCustom.icon).toBe("star");
        expect(lucideCustom.cssColor).toBe("#ec4899");
    });

    it("decorates File Explorer folders & files in DOM and cleans up cleanly on destroy", () => {
        const explorer = document.createElement("div");
        explorer.className = "workspace-leaf-content";
        explorer.setAttribute("data-type", "file-explorer");
        explorer.innerHTML = `
            <div class="nav-folder">
                <div class="nav-folder-title" data-path="备忘录/工作">
                    <div class="tree-item-icon collapse-icon"><svg></svg></div>
                    <div class="nav-folder-title-content">工作</div>
                </div>
                <div class="nav-folder-children">
                    <div class="nav-file">
                        <div class="nav-file-title" data-path="备忘录/工作/2026-12-28.md">
                            <div class="nav-file-title-content">2026-12-28</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(explorer);

        const manager = new FileIconManager({ workspace: {} } as any);
        manager.refreshAll();

        const folderIcon = explorer.querySelector(".mb-tree-folder-icon");
        const fileIcon = explorer.querySelector(".mb-tree-file-icon");
        expect(folderIcon?.innerHTML).toContain('data-icon="briefcase"');
        expect(fileIcon?.innerHTML).toContain('data-icon="calendar-days"');

        manager.destroy();
        expect(explorer.querySelector(".mb-tree-file-icon")).toBeNull();
        explorer.remove();
    });

    it("decorates File Explorer inside an isolated iOS mobile sidebar Document (is-sidebar-web-view)", () => {
        const iosSidebarDoc = document.implementation.createHTMLDocument("sidebar-left");
        iosSidebarDoc.body.classList.add("is-mobile", "is-phone", "is-sidebar-web-view");

        const mobileDrawerRoot = iosSidebarDoc.createElement("div");
        mobileDrawerRoot.innerHTML = `
            <div class="workspace-leaf-content" data-type="file-explorer">
                <div class="nav-folder">
                    <div class="nav-folder-title" data-path="开发笔记/note/waf">
                        <div class="tree-item-icon collapse-icon"><svg></svg></div>
                        <div class="nav-folder-title-content">waf</div>
                    </div>
                </div>
                <div class="nav-file">
                    <div class="nav-file-title" data-path="备忘录/工作/季度巡检.md">
                        <div class="nav-file-title-content">季度巡检</div>
                    </div>
                </div>
            </div>
        `;
        iosSidebarDoc.body.appendChild(mobileDrawerRoot);

        const mobileExplorerLeaf = {
            getViewState: () => ({ type: "file-explorer" }),
            containerEl: mobileDrawerRoot,
            view: {
                containerEl: mobileDrawerRoot.querySelector(
                    '.workspace-leaf-content[data-type="file-explorer"]'
                ),
            },
        };

        const mockMobileApp = {
            workspace: {
                leftSplit: { containerEl: mobileDrawerRoot },
                getLeavesOfType: (t: string) =>
                    t === "file-explorer" ? [mobileExplorerLeaf] : [],
                iterateAllLeaves: (cb: (leaf: any) => void) => cb(mobileExplorerLeaf),
            },
        };

        const manager = new FileIconManager(mockMobileApp as any);
        manager.refreshAll();

        // Both CSS variables/classes and icons must be injected into the child iOS sidebar Document
        expect(iosSidebarDoc.body.classList.contains("mb-file-icons")).toBe(true);
        expect(iosSidebarDoc.getElementById("mb-dynamic-theme-vars")).not.toBeNull();
        expect(
            iosSidebarDoc.querySelector(".mb-tree-folder-icon")?.innerHTML
        ).toContain('data-icon="shield-check"');
        expect(
            iosSidebarDoc.querySelector(".mb-tree-file-icon")?.innerHTML
        ).toContain('data-icon="shield-check"');

        manager.destroy();
        expect(iosSidebarDoc.querySelector(".mb-tree-file-icon")).toBeNull();
    });
});

describe("StyleManager & Four-Tab SettingsView", () => {
    it("builds CSS custom properties and syncs Markdown, Workspace UI, Studio & Icon classes", () => {
        const css = buildDynamicCssVariables(DEFAULT_BEAUTIFIER_SETTINGS);
        expect(css).toContain("--mb-h1: #2b5aed;");
        expect(css).toContain("--mb-aurora-alpha: 11%;");
        expect(css).toContain("--mb-custom-font:");

        const mgr = new StyleManager();
        mgr.applyToDocument(DEFAULT_BEAUTIFIER_SETTINGS, document);
        expect(document.body.classList.contains("mb-aurora-glow")).toBe(true);
        expect(document.body.classList.contains("mb-file-icons")).toBe(true);
        expect(document.body.classList.contains("mb-tab-icons")).toBe(true);
        expect(document.body.classList.contains("mb-title-icons")).toBe(true);

        mgr.cleanup(document);
        expect(document.body.classList.contains("mb-file-icons")).toBe(false);
    });

    it("switches cleanly across Personal Studio, Workspace UI (with native icon system), Headings, and Markdown tabs", () => {
        render(<SettingsView />);
        expect(screen.getByText(/启用新标签页渐变大时钟与动态问候主页/)).toBeTruthy();

        fireEvent.click(screen.getByText(/工作区与界面颜值/));
        expect(screen.getByText(/悬浮卡片岛屿工作区/)).toBeTruthy();
        expect(screen.getByText(/原生智能文件与文件夹图标系统/)).toBeTruthy();

        fireEvent.click(screen.getByText(/标题配色与装饰/));
        expect(screen.getByText("清新现代云文档")).toBeTruthy();

        fireEvent.click(screen.getByText(/正文、标签与组件/));
        expect(screen.getByText(/智能多色胶囊标签/)).toBeTruthy();
    });
});
