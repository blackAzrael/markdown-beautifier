import "@/styles/styles.scss";

import { EditorView } from "@codemirror/view";
import { MarkdownView, Notice, Plugin, TFolder } from "obsidian";

import { HEADING_PALETTE_PRESETS } from "@/data/presets";
import { useBeautifierStore } from "@/data/store";
import {
    createColorfulTagsExtension,
    decorateReadingViewTags,
} from "@/services/colorfulTagsExtension";
import { FileIconManager } from "@/services/fileIconManager";
import {
    createHeadingNumberingExtension,
    refreshBeautifierEffect,
} from "@/services/headingNumberingExtension";
import { PersonalHomeManager } from "@/services/personalHomeManager";
import { ReadingMetaBarManager } from "@/services/readingMetaBarManager";
import {
    collectAllWorkspaceDocuments,
    StyleManager,
} from "@/services/styleManager";
import { IconPickerModal } from "@/ui/IconPickerModal";
import { BeautifierSettingTab } from "@/ui/SettingTab";

export default class MarkdownBeautifierPlugin extends Plugin {
    private styleManager = new StyleManager();
    private personalHome?: PersonalHomeManager;
    private readingMetaBar?: ReadingMetaBarManager;
    private fileIconManager?: FileIconManager;
    private trackedViews = new Set<EditorView>();
    private unsubscribeStore?: () => void;
    private popoutDocs = new Set<Document>();

    public async onload(): Promise<void> {
        const store = useBeautifierStore.getState();
        store.setPlugin(this);
        await store.initialize();

        this.personalHome = new PersonalHomeManager(this.app);
        this.readingMetaBar = new ReadingMetaBarManager(this.app);
        this.fileIconManager = new FileIconManager(this.app);

        // Apply styles immediately to main window
        this.applyStylesEverywhere();

        // Subscribe to live store updates
        this.unsubscribeStore = useBeautifierStore.getState().onChange(() => {
            this.applyStylesEverywhere();
            this.refreshAllEditorDecorations();
            this.personalHome?.refreshAllEmptyLeaves();
            this.readingMetaBar?.refreshActiveMarkdownLeaves();
            this.fileIconManager?.refreshAll();
        });

        // Register CodeMirror 6 extensions (Visual Heading Numbering + Multi-Color Capsule Tags)
        this.registerEditorExtension([
            createHeadingNumberingExtension(this.trackedViews),
            createColorfulTagsExtension(),
        ]);

        // Register Reading View post-processor for deterministic multi-color #tags
        if (typeof (this as any).registerMarkdownPostProcessor === "function") {
            this.registerMarkdownPostProcessor((el) => {
                decorateReadingViewTags(el);
            });
        }

        // Workspace lifecycle hooks for Empty Tab Personal Home, Reading Meta Bar, File Icons & Page Fade-in
        this.app.workspace.onLayoutReady(() => {
            void this.fileIconManager?.migrateAndDisableIconicIfNeeded().then(() => {
                this.fileIconManager?.start();
                this.readingMetaBar?.refreshActiveMarkdownLeaves();
            });
            this.personalHome?.start();
            this.readingMetaBar?.refreshActiveMarkdownLeaves();
            this.fileIconManager?.start();
        });

        this.registerEvent(
            this.app.workspace.on("layout-change", () => {
                this.personalHome?.refreshAllEmptyLeaves();
                this.readingMetaBar?.refreshActiveMarkdownLeaves();
                this.fileIconManager?.scheduleRefresh();
            })
        );

        this.registerEvent(
            this.app.workspace.on("active-leaf-change", () => {
                this.personalHome?.refreshAllEmptyLeaves();
                this.readingMetaBar?.refreshActiveMarkdownLeaves();
                this.readingMetaBar?.triggerPageTransitionIfEnabled();
                this.fileIconManager?.scheduleRefresh();
            })
        );

        this.registerEvent(
            this.app.workspace.on("file-open", () => {
                this.fileIconManager?.scheduleRefresh();
            })
        );

        this.registerEvent(
            this.app.workspace.on("editor-change", () => {
                this.readingMetaBar?.scheduleUpdate();
            })
        );

        // Right-click context menu on any folder or file in File Explorer / Tab header
        this.registerEvent(
            this.app.workspace.on("file-menu", (menu, abstractFile) => {
                const { settings } = useBeautifierStore.getState();
                if (!settings.enabled || !settings.enableFileIcons) return;
                if (!abstractFile?.path || abstractFile.path === "/") return;

                const isFolder = abstractFile instanceof TFolder || "children" in abstractFile;
                const hasCustom = Boolean(settings.customFileIcons[abstractFile.path]);

                menu.addItem((item) => {
                    item.setTitle("🎨 设置专属图标与配色")
                        .setIcon("palette")
                        .onClick(() => {
                            new IconPickerModal(this.app, abstractFile.path, isFolder).open();
                        });
                });

                if (hasCustom) {
                    menu.addItem((item) => {
                        item.setTitle("↺ 恢复智能默认图标")
                            .setIcon("rotate-ccw")
                            .onClick(async () => {
                                await useBeautifierStore
                                    .getState()
                                    .setCustomFileIcon(abstractFile.path, null);
                                new Notice(`已恢复「${abstractFile.name}」的智能默认图标`);
                            });
                    });
                }
            })
        );

        // Keep custom icon path mappings intact when files or folders are renamed/deleted
        if (this.app.vault && typeof this.app.vault.on === "function") {
            this.registerEvent(
                this.app.vault.on("rename", (file, oldPath) => {
                    void useBeautifierStore
                        .getState()
                        .renameCustomFileIconPath(oldPath, file.path)
                        .then(() => {
                            this.fileIconManager?.scheduleRefresh();
                        });
                })
            );

            this.registerEvent(
                this.app.vault.on("create", () => {
                    this.fileIconManager?.scheduleRefresh();
                })
            );

            this.registerEvent(
                this.app.vault.on("delete", (file) => {
                    if (useBeautifierStore.getState().settings.customFileIcons[file.path]) {
                        void useBeautifierStore.getState().setCustomFileIcon(file.path, null);
                    }
                    this.fileIconManager?.scheduleRefresh();
                })
            );
        }

        // Support Obsidian multi-window popouts
        this.registerEvent(
            this.app.workspace.on("window-open", (_win, windowObj) => {
                if (windowObj?.document) {
                    this.popoutDocs.add(windowObj.document);
                    this.styleManager.applyToDocument(
                        useBeautifierStore.getState().settings,
                        windowObj.document
                    );
                }
            })
        );

        this.registerEvent(
            this.app.workspace.on("window-close", (_win, windowObj) => {
                if (windowObj?.document) {
                    this.popoutDocs.delete(windowObj.document);
                }
            })
        );

        this.addSettingTab(new BeautifierSettingTab(this.app, this));

        // Register convenient hotkeyable commands
        this.addCommand({
            id: "toggle-markdown-beautifier",
            name: "开关 Markdown 全局视觉美化 (Toggle Markdown Beautifier)",
            callback: async () => {
                const cur = useBeautifierStore.getState().settings.enabled;
                await useBeautifierStore.getState().updateSettings({ enabled: !cur });
                new Notice(!cur ? "已开启 Markdown 视觉美化" : "已暂停 Markdown 视觉美化");
            },
        });

        this.addCommand({
            id: "customize-active-note-icon",
            name: "为当前笔记设置专属图标与配色 (Customize Current Note Icon)",
            callback: () => {
                const activeView = this.app.workspace.getActiveViewOfType(MarkdownView);
                if (!activeView?.file) {
                    new Notice("请先打开一篇笔记，或在左侧文件树右键点击文件夹/笔记进行设置");
                    return;
                }
                new IconPickerModal(this.app, activeView.file.path, false).open();
            },
        });

        this.addCommand({
            id: "toggle-focus-spotlight",
            name: "开关专注打字机聚光灯模式 (Toggle Focus Spotlight Mode)",
            callback: async () => {
                const cur = useBeautifierStore.getState().settings.enableFocusDimming;
                await useBeautifierStore.getState().updateSettings({ enableFocusDimming: !cur });
                new Notice(!cur ? "🎯 已进入专注聚光灯写作模式" : "已退出专注聚光灯模式");
            },
        });

        this.addCommand({
            id: "toggle-heading-auto-number",
            name: "开关标题纯视觉自动章节编号 (Toggle Heading Auto-Numbering)",
            callback: async () => {
                const cur = useBeautifierStore.getState().settings.headingAutoNumber;
                await useBeautifierStore.getState().updateSettings({ headingAutoNumber: !cur });
                new Notice(!cur ? "已开启标题自动章节编号" : "已关闭标题自动章节编号");
            },
        });

        this.addCommand({
            id: "cycle-heading-palette",
            name: "切换下一套标题六色主题预设 (Cycle Heading Color Palette)",
            callback: async () => {
                const curId = useBeautifierStore.getState().settings.palettePreset;
                const idx = HEADING_PALETTE_PRESETS.findIndex((p) => p.id === curId);
                const next =
                    HEADING_PALETTE_PRESETS[(idx + 1) % HEADING_PALETTE_PRESETS.length];
                await useBeautifierStore.getState().applyPalettePreset(next.id);
                new Notice(`已切换标题配色：${next.name}`);
            },
        });

        this.addCommand({
            id: "toggle-paper-canvas",
            name: "开关信纸卡片式文档画布 (Toggle Paper Sheet Canvas)",
            callback: async () => {
                const cur = useBeautifierStore.getState().settings.uiPaperCanvas;
                await useBeautifierStore.getState().updateSettings({ uiPaperCanvas: !cur });
                new Notice(!cur ? "已切换为信纸卡片画布" : "已切换为全宽通透画布");
            },
        });
    }

    private applyStylesEverywhere(): void {
        const { settings } = useBeautifierStore.getState();
        for (const doc of collectAllWorkspaceDocuments(this.app, this.popoutDocs)) {
            this.styleManager.applyToDocument(settings, doc);
        }
    }

    private refreshAllEditorDecorations(): void {
        this.trackedViews.forEach((view) => {
            view.dispatch({
                effects: refreshBeautifierEffect.of(null),
            });
        });
    }

    public onunload(): void {
        this.unsubscribeStore?.();
        this.personalHome?.destroy();
        this.readingMetaBar?.destroy();
        this.fileIconManager?.destroy();
        for (const doc of collectAllWorkspaceDocuments(this.app, this.popoutDocs)) {
            this.styleManager.cleanup(doc);
        }
        this.popoutDocs.clear();
        this.trackedViews.clear();
    }
}
