import { App, MarkdownView, setIcon } from "obsidian";

import { useBeautifierStore } from "@/data/store";
import { CustomFileIconRule } from "@/data/types";
import { ResolvedItemIcon, resolveFileOrFolderIcon } from "@/services/fileIconResolver";
import { collectAllWorkspaceDocuments, StyleManager } from "@/services/styleManager";
import { IconPickerModal } from "@/ui/IconPickerModal";

const ICONIC_COLOR_TO_SLOT: Record<string, string> = {
    blue: "slot-1",
    cyan: "slot-2",
    green: "slot-3",
    orange: "slot-4",
    yellow: "slot-4",
    red: "slot-5",
    pink: "#ec4899",
    purple: "slot-6",
    gray: "#64748b",
};

function renderIconIntoElement(
    el: HTMLElement,
    resolved: ResolvedItemIcon,
    fallbackLucide: string
): void {
    const sig = `${resolved.icon}|${resolved.cssColor}`;
    if (el.dataset.mbIconSig === sig) {
        return;
    }
    el.dataset.mbIconSig = sig;
    el.style.setProperty("--mb-item-icon-color", resolved.cssColor);

    if (resolved.isEmoji) {
        el.innerHTML = `<span class="mb-emoji-glyph">${resolved.icon}</span>`;
        return;
    }

    el.innerHTML = "";
    setIcon(el, resolved.icon);
    if (!el.innerHTML) {
        setIcon(el, fallbackLucide);
    }
}

export class FileIconManager {
    private app: App;
    private styleManager = new StyleManager();
    private observedRoots = new Map<HTMLElement, MutationObserver>();
    private mainBodyObserver: MutationObserver | null = null;
    private rafId: number | null = null;
    private isApplyingDom = false;

    constructor(app: App) {
        this.app = app;
    }

    public start(): void {
        this.ensureMainBodySidebarWebViewObserver();
        this.refreshAll();
    }

    public scheduleRefresh(): void {
        if (typeof window === "undefined") {
            this.refreshAll();
            return;
        }
        if (this.rafId !== null) return;
        this.rafId = window.requestAnimationFrame(() => {
            this.rafId = null;
            this.refreshAll();
        });
    }

    public refreshAll(): void {
        if (this.isApplyingDom) return;
        this.isApplyingDom = true;
        try {
            this.syncStylesAcrossWorkspaceDocuments();
            this.ensureExplorerObservers();
            this.decorateFileExplorers();
            this.decorateWorkspaceTabs();
            this.decorateInlineTitles();
        } finally {
            this.isApplyingDom = false;
        }
    }

    /**
     * On Obsidian iOS (1.11+ Native Chrome), `workspace.leftSplit.containerEl` is moved
     * asynchronously into a separate child `Window` / `Document` (`body.is-sidebar-web-view`)
     * and toggles `has-sidebar-web-view` on the main `document.body`.
     * Watching `document.body` ensures we immediately sync CSS variables & decorate icons
     * the instant the mobile sidebar WebView finishes mounting.
     */
    private ensureMainBodySidebarWebViewObserver(): void {
        if (this.mainBodyObserver || typeof document === "undefined" || !document.body) {
            return;
        }
        let hadSidebarWebView = document.body.classList.contains("has-sidebar-web-view");
        this.mainBodyObserver = new MutationObserver(() => {
            if (this.isApplyingDom) return;
            const hasNow = document.body.classList.contains("has-sidebar-web-view");
            if (hasNow !== hadSidebarWebView) {
                hadSidebarWebView = hasNow;
                this.scheduleRefresh();
            }
        });
        this.mainBodyObserver.observe(document.body, {
            attributes: true,
            attributeFilter: ["class"],
        });
    }

    private syncStylesAcrossWorkspaceDocuments(): void {
        const { settings } = useBeautifierStore.getState();
        const docs = collectAllWorkspaceDocuments(this.app);
        for (const doc of docs) {
            if (doc !== document) {
                this.styleManager.applyToDocument(settings, doc);
            }
        }
    }

    /**
     * Collects all File Explorer DOM containers across BOTH desktop main/popout documents
     * AND iPhone/iPad separate mobile drawer WebViews (`is-sidebar-web-view`),
     * via `workspace.getLeavesOfType("file-explorer")`, `iterateAllLeaves`, and multi-doc queries.
     */
    private getFileExplorerContainers(): HTMLElement[] {
        const found = new Set<HTMLElement>();
        const ws = this.app.workspace as any;

        if (typeof ws?.getLeavesOfType === "function") {
            const leaves = ws.getLeavesOfType("file-explorer") as any[];
            for (const leaf of leaves) {
                const viewContainer = leaf?.view?.containerEl as HTMLElement | undefined;
                if (viewContainer) found.add(viewContainer);
                const leafEl = leaf?.containerEl as HTMLElement | undefined;
                const inner = leafEl?.querySelector?.<HTMLElement>(
                    '.workspace-leaf-content[data-type="file-explorer"]'
                );
                if (inner) found.add(inner);
            }
        }

        if (typeof ws?.iterateAllLeaves === "function") {
            ws.iterateAllLeaves((leaf: any) => {
                if (leaf?.getViewState?.()?.type === "file-explorer") {
                    const viewContainer = leaf?.view?.containerEl as HTMLElement | undefined;
                    if (viewContainer) found.add(viewContainer);
                    const leafEl = leaf?.containerEl as HTMLElement | undefined;
                    const inner = leafEl?.querySelector?.<HTMLElement>(
                        '.workspace-leaf-content[data-type="file-explorer"]'
                    );
                    if (inner) found.add(inner);
                }
            });
        }

        for (const doc of collectAllWorkspaceDocuments(this.app)) {
            doc.querySelectorAll<HTMLElement>(
                '.workspace-leaf-content[data-type="file-explorer"]'
            ).forEach((el) => found.add(el));
        }

        return Array.from(found);
    }

    /**
     * Collects roots to watch with `MutationObserver`, including:
     * - Each File Explorer container itself
     * - Mobile / desktop `leftSplit.containerEl` and `file-explorer` `leaf.containerEl`
     *   so deferred views (`isDeferred`) or mobile drawer tab switches trigger decoration immediately.
     */
    private getObservableExplorerRoots(): HTMLElement[] {
        const roots = new Set<HTMLElement>(this.getFileExplorerContainers());
        const ws = this.app.workspace as any;

        const leftSplitEl = ws?.leftSplit?.containerEl as HTMLElement | undefined;
        if (leftSplitEl) {
            roots.add(leftSplitEl);
        }

        if (typeof ws?.iterateAllLeaves === "function") {
            ws.iterateAllLeaves((leaf: any) => {
                if (leaf?.getViewState?.()?.type === "file-explorer") {
                    const leafEl = leaf?.containerEl as HTMLElement | undefined;
                    if (leafEl) roots.add(leafEl);
                }
            });
        }

        return Array.from(roots);
    }

    /**
     * One-time migration from third-party `iconic` plugin:
     * Imports user's custom file/folder icons from `.obsidian/plugins/iconic/data.json`,
     * cleanly unwraps any `.iconic-title-wrapper` in active views, and disables `iconic`.
     */
    public async migrateAndDisableIconicIfNeeded(): Promise<void> {
        const store = useBeautifierStore.getState();
        const { settings } = store;

        const pluginsMgr = (this.app as any).plugins;
        const isIconicCurrentlyEnabled = Boolean(pluginsMgr?.enabledPlugins?.has?.("iconic"));

        if (settings.migratedFromIconic && !isIconicCurrentlyEnabled) {
            return;
        }

        const mergedCustom: Record<string, CustomFileIconRule> = {
            ...settings.customFileIcons,
        };

        try {
            const configDir = this.app.vault?.configDir || ".obsidian";
            const iconicDataPath = `${configDir}/plugins/iconic/data.json`;
            const adapter = this.app.vault?.adapter;
            if (adapter && (await adapter.exists(iconicDataPath))) {
                const raw = await adapter.read(iconicDataPath);
                const parsed = JSON.parse(raw) as {
                    fileIcons?: Record<string, { icon?: string; color?: string } | string>;
                };
                if (parsed?.fileIcons && typeof parsed.fileIcons === "object") {
                    for (const [itemPath, entry] of Object.entries(parsed.fileIcons)) {
                        if (mergedCustom[itemPath]) continue;
                        const iconVal =
                            typeof entry === "string" ? entry : entry?.icon ?? "";
                        const colorVal =
                            typeof entry === "object" && entry?.color
                                ? ICONIC_COLOR_TO_SLOT[entry.color] ?? entry.color
                                : undefined;
                        const cleanedIcon = iconVal.trim().replace(/^lucide-/, "");
                        if (cleanedIcon) {
                            mergedCustom[itemPath] = {
                                icon: cleanedIcon,
                                ...(colorVal ? { color: colorVal } : {}),
                            };
                        }
                    }
                }
            }
        } catch {
            // Ignore missing or unreadable iconic config
        }

        try {
            if (isIconicCurrentlyEnabled && typeof pluginsMgr?.disablePluginAndSave === "function") {
                await pluginsMgr.disablePluginAndSave("iconic");
            }
        } catch {
            // Ignore if plugin manager is unavailable in test mocks
        }

        for (const doc of collectAllWorkspaceDocuments(this.app)) {
            doc.querySelectorAll<HTMLElement>(".iconic-title-wrapper").forEach((wrapper) => {
                const titleEl = wrapper.querySelector<HTMLElement>(".inline-title");
                if (titleEl && wrapper.parentElement) {
                    wrapper.parentElement.insertBefore(titleEl, wrapper);
                }
                wrapper.remove();
            });
        }

        await store.updateSettings({
            customFileIcons: mergedCustom,
            migratedFromIconic: true,
        });
    }

    private ensureExplorerObservers(): void {
        const targetRoots = this.getObservableExplorerRoots();

        for (const [el, obs] of this.observedRoots.entries()) {
            if (!targetRoots.includes(el) || !el.isConnected) {
                obs.disconnect();
                this.observedRoots.delete(el);
            }
        }

        for (const rootEl of targetRoots) {
            if (this.observedRoots.has(rootEl)) continue;

            const observer = new MutationObserver((mutations) => {
                if (this.isApplyingDom) return;
                let relevant = false;
                for (const m of mutations) {
                    const target = m.target as HTMLElement | null;
                    if (
                        target?.classList?.contains("mb-tree-file-icon") ||
                        target?.classList?.contains("mb-tree-folder-icon") ||
                        target?.closest?.(".mb-tree-file-icon")
                    ) {
                        continue;
                    }
                    relevant = true;
                    break;
                }
                if (relevant) {
                    this.scheduleRefresh();
                }
            });

            observer.observe(rootEl, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ["class", "data-path"],
            });

            this.observedRoots.set(rootEl, observer);
        }
    }

    private decorateFileExplorers(): void {
        const { settings } = useBeautifierStore.getState();
        const active = settings.enabled && settings.enableFileIcons;

        if (!active) {
            this.cleanupFileExplorers();
            return;
        }

        const explorerEls = this.getFileExplorerContainers();

        explorerEls.forEach((explorerEl) => {
            const ownerDoc = explorerEl.ownerDocument || document;
            if (ownerDoc !== document && !ownerDoc.body.classList.contains("mb-file-icons")) {
                this.styleManager.applyToDocument(settings, ownerDoc);
            }

            // 1. Decorate non-root folders
            const folderTitles = explorerEl.querySelectorAll<HTMLElement>(
                ".nav-folder:not(.mod-root) > .nav-folder-title[data-path]"
            );

            folderTitles.forEach((titleEl) => {
                const folderPath = titleEl.getAttribute("data-path");
                if (!folderPath) return;

                const folderContainer = titleEl.parentElement;
                const isExpanded = !folderContainer?.classList.contains("is-collapsed");
                const collapseIconEl = titleEl.querySelector<HTMLElement>(
                    ".tree-item-icon.collapse-icon"
                );
                if (!collapseIconEl) return;

                collapseIconEl.classList.add("mb-tree-folder-icon");
                const resolved = resolveFileOrFolderIcon(
                    folderPath,
                    true,
                    isExpanded,
                    settings
                );
                renderIconIntoElement(
                    collapseIconEl,
                    resolved,
                    isExpanded ? "folder-open" : "folder"
                );
            });

            // 2. Decorate files
            const fileTitles = explorerEl.querySelectorAll<HTMLElement>(
                ".nav-file-title[data-path]"
            );

            fileTitles.forEach((titleEl) => {
                const filePath = titleEl.getAttribute("data-path");
                if (!filePath) return;

                let iconHolder = titleEl.querySelector<HTMLElement>(
                    ":scope > .mb-tree-file-icon"
                );
                if (!iconHolder) {
                    iconHolder = ownerDoc.createElement("div");
                    iconHolder.className = "tree-item-icon mb-tree-file-icon";
                    titleEl.insertBefore(iconHolder, titleEl.firstChild);
                }

                const resolved = resolveFileOrFolderIcon(filePath, false, false, settings);
                renderIconIntoElement(iconHolder, resolved, "file-text");
            });
        });
    }

    private cleanupFileExplorers(): void {
        for (const doc of collectAllWorkspaceDocuments(this.app)) {
            doc.querySelectorAll<HTMLElement>(".mb-tree-file-icon").forEach((el) => el.remove());
            doc.querySelectorAll<HTMLElement>(
                ".tree-item-icon.collapse-icon.mb-tree-folder-icon"
            ).forEach((collapseEl) => {
                collapseEl.classList.remove("mb-tree-folder-icon");
                delete collapseEl.dataset.mbIconSig;
                collapseEl.style.removeProperty("--mb-item-icon-color");
                collapseEl.innerHTML = "";
                setIcon(collapseEl, "right-triangle");
            });
        }
    }

    private decorateWorkspaceTabs(): void {
        const { settings } = useBeautifierStore.getState();
        const active = settings.enabled && settings.enableFileIcons && settings.enableTabIcons;

        if (typeof this.app.workspace?.iterateAllLeaves !== "function") {
            return;
        }

        this.app.workspace.iterateAllLeaves((leaf) => {
            const tabHeaderEl = (leaf as any).tabHeaderEl as HTMLElement | undefined;
            const iconEl =
                ((leaf as any).tabHeaderInnerIconEl as HTMLElement | undefined) ??
                tabHeaderEl?.querySelector<HTMLElement>(".workspace-tab-header-inner-icon") ??
                undefined;
            if (!tabHeaderEl || !iconEl) return;

            const filePath = (leaf.view as any)?.file?.path as string | undefined;
            if (!active || !filePath) {
                if (tabHeaderEl.dataset.mbHasTabIcon === "true") {
                    delete tabHeaderEl.dataset.mbHasTabIcon;
                    delete iconEl.dataset.mbIconSig;
                    iconEl.style.removeProperty("--mb-item-icon-color");
                    const nativeIcon =
                        typeof leaf.view?.getIcon === "function"
                            ? leaf.view.getIcon()
                            : "lucide-file";
                    iconEl.innerHTML = "";
                    setIcon(iconEl, nativeIcon);
                }
                return;
            }

            tabHeaderEl.dataset.mbHasTabIcon = "true";
            const resolved = resolveFileOrFolderIcon(filePath, false, false, settings);
            renderIconIntoElement(iconEl, resolved, "file-text");
        });
    }

    private decorateInlineTitles(): void {
        const { settings } = useBeautifierStore.getState();
        const active = settings.enabled && settings.enableFileIcons && settings.enableTitleIcon;

        if (!active) {
            this.cleanupInlineTitles();
            return;
        }

        if (typeof this.app.workspace?.getLeavesOfType !== "function") {
            return;
        }

        const leaves = this.app.workspace.getLeavesOfType("markdown");
        leaves.forEach((leaf) => {
            const view = leaf.view as MarkdownView | undefined;
            const filePath = view?.file?.path;
            if (!view || !filePath) return;

            const ownerDoc = view.containerEl.ownerDocument || document;
            const resolved = resolveFileOrFolderIcon(filePath, false, false, settings);
            const modeRoots = view.containerEl.querySelectorAll<HTMLElement>(
                ".markdown-source-view, .markdown-reading-view"
            );

            modeRoots.forEach((modeRoot) => {
                const titleEl = modeRoot.querySelector<HTMLElement>(".inline-title");
                if (!titleEl) {
                    modeRoot
                        .querySelectorAll(".mb-title-icon-rail")
                        .forEach((el) => el.remove());
                    return;
                }

                const existingRails = Array.from(
                    modeRoot.querySelectorAll<HTMLElement>(".mb-title-icon-rail")
                );
                let validRail: HTMLElement | null = null;
                for (const candidate of existingRails) {
                    if (candidate.nextElementSibling === titleEl && !validRail) {
                        validRail = candidate;
                    } else {
                        candidate.remove();
                    }
                }

                if (!validRail) {
                    validRail = ownerDoc.createElement("div");
                    validRail.className = "mb-title-icon-rail";
                    validRail.setAttribute("contenteditable", "false");

                    const badge = ownerDoc.createElement("div");
                    badge.className = "mb-title-icon-badge";
                    badge.setAttribute("role", "button");
                    badge.setAttribute("tabindex", "-1");
                    badge.setAttribute("title", "点击自定义当前笔记专属图标与配色");
                    badge.addEventListener("click", (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const livePath = view.file?.path;
                        if (livePath) {
                            new IconPickerModal(this.app, livePath, false).open();
                        }
                    });
                    badge.addEventListener("mousedown", (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                    });

                    validRail.appendChild(badge);
                    titleEl.insertAdjacentElement("beforebegin", validRail);
                }

                titleEl.dataset.mbTitleIcon = "true";
                const badgeEl = validRail.querySelector<HTMLElement>(".mb-title-icon-badge");
                if (badgeEl) {
                    renderIconIntoElement(badgeEl, resolved, "file-text");
                }
            });
        });
    }

    private cleanupInlineTitles(): void {
        for (const doc of collectAllWorkspaceDocuments(this.app)) {
            doc.querySelectorAll<HTMLElement>(".mb-title-icon-rail").forEach((el) => el.remove());
            doc.querySelectorAll<HTMLElement>(".inline-title[data-mb-title-icon]").forEach(
                (el) => {
                    delete el.dataset.mbTitleIcon;
                }
            );
        }
    }

    public destroy(): void {
        if (this.rafId !== null && typeof window !== "undefined") {
            window.cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
        this.mainBodyObserver?.disconnect();
        this.mainBodyObserver = null;
        for (const obs of this.observedRoots.values()) {
            obs.disconnect();
        }
        this.observedRoots.clear();
        this.cleanupFileExplorers();
        this.cleanupInlineTitles();

        if (typeof this.app.workspace?.iterateAllLeaves === "function") {
            this.app.workspace.iterateAllLeaves((leaf) => {
                const tabHeaderEl = (leaf as any).tabHeaderEl as HTMLElement | undefined;
                const iconEl =
                    ((leaf as any).tabHeaderInnerIconEl as HTMLElement | undefined) ??
                    tabHeaderEl?.querySelector<HTMLElement>(".workspace-tab-header-inner-icon") ??
                    undefined;
                if (tabHeaderEl?.dataset.mbHasTabIcon === "true" && iconEl) {
                    delete tabHeaderEl.dataset.mbHasTabIcon;
                    delete iconEl.dataset.mbIconSig;
                    iconEl.style.removeProperty("--mb-item-icon-color");
                    const nativeIcon =
                        typeof leaf.view?.getIcon === "function"
                            ? leaf.view.getIcon()
                            : "lucide-file";
                    iconEl.innerHTML = "";
                    setIcon(iconEl, nativeIcon);
                }
            });
        }
    }
}
