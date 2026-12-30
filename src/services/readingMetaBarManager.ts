import { App, MarkdownView } from "obsidian";

import { useBeautifierStore } from "@/data/store";

export interface NoteReadingStats {
    wordCount: number;
    readingMinutes: number;
    sectionCount: number;
    totalTasks: number;
    doneTasks: number;
}

const CJK_CHAR_REGEX = /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g;
const LATIN_WORD_REGEX = /[A-Za-z0-9_]+(?:['’-][A-Za-z0-9_]+)*/g;

/**
 * Pure stats calculator for Markdown notes: strips YAML frontmatter, counts CJK + Latin words,
 * estimates reading minutes (~380 words/min), and counts headings & tasks outside code fences.
 */
export function computeNoteStats(rawMarkdown: string): NoteReadingStats {
    if (!rawMarkdown) {
        return { wordCount: 0, readingMinutes: 0, sectionCount: 0, totalTasks: 0, doneTasks: 0 };
    }

    const lines = rawMarkdown.split(/\r?\n/);
    let idx = 0;

    if (lines[0]?.trim() === "---") {
        idx = 1;
        while (idx < lines.length && lines[idx].trim() !== "---" && lines[idx].trim() !== "...") {
            idx++;
        }
        idx++;
    }

    const bodyLines = lines.slice(idx);
    const bodyText = bodyLines.join("\n");

    const cjkMatches = bodyText.match(CJK_CHAR_REGEX);
    const withoutCjk = bodyText.replace(CJK_CHAR_REGEX, " ");
    const latinMatches = withoutCjk.match(LATIN_WORD_REGEX);

    const wordCount = (cjkMatches?.length ?? 0) + (latinMatches?.length ?? 0);
    const readingMinutes = wordCount === 0 ? 0 : Math.max(1, Math.ceil(wordCount / 380));

    let inFence = false;
    let fenceChar = "";
    let sectionCount = 0;
    let totalTasks = 0;
    let doneTasks = 0;

    for (const line of bodyLines) {
        const trimmed = line.trimStart();
        const fm = trimmed.match(/^(`{3,}|~{3,})/);
        if (fm) {
            const c = fm[1][0];
            if (!inFence) {
                inFence = true;
                fenceChar = c;
            } else if (c === fenceChar) {
                inFence = false;
                fenceChar = "";
            }
            continue;
        }
        if (inFence) continue;

        if (/^#{1,6}\s+\S/.test(line)) {
            sectionCount++;
        }

        const taskMatch = line.match(/^\s*[-*+]\s+\[([ xX])\]\s+/);
        if (taskMatch) {
            totalTasks++;
            if (taskMatch[1].toLowerCase() === "x") {
                doneTasks++;
            }
        }
    }

    return {
        wordCount,
        readingMinutes,
        sectionCount,
        totalTasks,
        doneTasks,
    };
}

export class ReadingMetaBarManager {
    private app: App;
    private debounceTimer: number | null = null;
    private lastAnimatedPath: string | null = null;

    constructor(app: App) {
        this.app = app;
    }

    public scheduleUpdate(): void {
        if (this.debounceTimer !== null && typeof window !== "undefined") {
            window.clearTimeout(this.debounceTimer);
        }
        if (typeof window !== "undefined") {
            this.debounceTimer = window.setTimeout(() => {
                this.refreshActiveMarkdownLeaves();
            }, 200);
        } else {
            this.refreshActiveMarkdownLeaves();
        }
    }

    public triggerPageTransitionIfEnabled(): void {
        const { settings } = useBeautifierStore.getState();
        if (!settings.enabled || !settings.pageTransitionAnim) return;

        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (!view) return;
        const currentPath = view.file?.path ?? null;
        if (currentPath && currentPath === this.lastAnimatedPath) return;
        this.lastAnimatedPath = currentPath;

        const contentEl = view.containerEl.querySelector<HTMLElement>(".view-content");
        if (!contentEl) return;

        contentEl.classList.remove("mb-page-fade-enter");
        // Force reflow to restart animation cleanly
        void contentEl.offsetWidth;
        contentEl.classList.add("mb-page-fade-enter");
        window.setTimeout(() => {
            contentEl.classList.remove("mb-page-fade-enter");
        }, 220);
    }

    public refreshActiveMarkdownLeaves(): void {
        const { settings } = useBeautifierStore.getState();
        const shouldShow = settings.enabled && settings.enableReadingMetaBar;

        if (!shouldShow) {
            document.querySelectorAll(".mb-reading-meta-bar").forEach((el) => el.remove());
            return;
        }

        const leaves = this.app.workspace.getLeavesOfType("markdown");
        leaves.forEach((leaf) => {
            const view = leaf.view as MarkdownView | undefined;
            if (!view || typeof view.getViewData !== "function") return;

            const stats = computeNoteStats(view.getViewData());
            const modeRoots = view.containerEl.querySelectorAll<HTMLElement>(
                ".markdown-source-view, .markdown-reading-view"
            );

            modeRoots.forEach((modeRoot) => {
                const titleEl = modeRoot.querySelector<HTMLElement>(".inline-title");
                if (!titleEl) {
                    modeRoot.querySelectorAll(".mb-reading-meta-bar").forEach((el) => el.remove());
                    return;
                }

                // Step outside Iconic's horizontal `.iconic-title-wrapper` flex container when present
                const anchorEl = titleEl.closest<HTMLElement>(".iconic-title-wrapper") ?? titleEl;

                // Strictly deduplicate: remove any stray or stale bars anywhere inside this view mode
                const existingBars = Array.from(
                    modeRoot.querySelectorAll<HTMLElement>(".mb-reading-meta-bar")
                );
                let validBar: HTMLElement | null = null;

                for (const candidate of existingBars) {
                    if (
                        candidate === anchorEl.nextElementSibling &&
                        !candidate.closest(".iconic-title-wrapper") &&
                        !validBar
                    ) {
                        validBar = candidate;
                    } else {
                        candidate.remove();
                    }
                }

                if (!validBar) {
                    validBar = document.createElement("div");
                    validBar.className = "mb-reading-meta-bar";
                    validBar.setAttribute("contenteditable", "false");
                    anchorEl.insertAdjacentElement("afterend", validBar);
                }

                this.renderBarContents(validBar, stats, settings.enableFocusDimming);
            });
        });

        // Re-check once after 90ms in case Iconic asynchronously wraps `.inline-title` right after leaf mount
        if (typeof window !== "undefined") {
            window.setTimeout(() => {
                document
                    .querySelectorAll(".iconic-title-wrapper > .mb-reading-meta-bar")
                    .forEach((staleBar) => {
                        const wrapper = staleBar.closest<HTMLElement>(".iconic-title-wrapper");
                        staleBar.remove();
                        if (wrapper && !wrapper.nextElementSibling?.classList.contains("mb-reading-meta-bar")) {
                            this.refreshActiveMarkdownLeaves();
                        }
                    });
            }, 90);
        }
    }

    private renderBarContents(
        bar: HTMLElement,
        stats: NoteReadingStats,
        focusActive: boolean
    ): void {
        const formattedWords = stats.wordCount.toLocaleString("en-US");
        const readLabel =
            stats.wordCount === 0
                ? "空白新篇 · 等待落笔"
                : `约 ${stats.readingMinutes} 分钟阅读 · ${formattedWords} 字`;

        const pills: string[] = [`<span class="mb-meta-pill">📖 ${readLabel}</span>`];

        if (stats.sectionCount > 0) {
            pills.push(`<span class="mb-meta-pill">📑 ${stats.sectionCount} 个章节</span>`);
        }

        if (stats.totalTasks > 0) {
            pills.push(
                `<span class="mb-meta-pill mb-meta-tasks">✅ 待办 ${stats.doneTasks}/${stats.totalTasks}</span>`
            );
        }

        const focusClass = focusActive ? "mb-meta-focus-btn is-active" : "mb-meta-focus-btn";
        const focusText = focusActive ? "🎯 专注聚光中" : "🎯 专注模式";

        const nextHtml = `
            <div class="mb-meta-left">${pills.join("")}</div>
            <div class="${focusClass}" role="button" tabindex="-1" title="一键切换专注打字机聚光灯模式">${focusText}</div>
        `.trim();

        if (bar.dataset.lastHtml === nextHtml) return;
        bar.dataset.lastHtml = nextHtml;
        bar.innerHTML = nextHtml;

        const focusBtn = bar.querySelector<HTMLElement>(".mb-meta-focus-btn");
        focusBtn?.addEventListener("mousedown", (e) => {
            e.preventDefault();
            e.stopPropagation();
            const cur = useBeautifierStore.getState().settings.enableFocusDimming;
            void useBeautifierStore.getState().updateSettings({ enableFocusDimming: !cur });
        });
    }

    public destroy(): void {
        if (this.debounceTimer !== null && typeof window !== "undefined") {
            window.clearTimeout(this.debounceTimer);
            this.debounceTimer = null;
        }
        document.querySelectorAll(".mb-reading-meta-bar").forEach((el) => el.remove());
    }
}
