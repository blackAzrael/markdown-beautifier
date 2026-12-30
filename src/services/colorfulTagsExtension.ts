import { Extension, RangeSetBuilder } from "@codemirror/state";
import { Decoration, DecorationSet, EditorView, ViewPlugin, ViewUpdate } from "@codemirror/view";

import { useBeautifierStore } from "@/data/store";
import { refreshBeautifierEffect } from "@/services/headingNumberingExtension";

/**
 * Deterministically maps any hashtag string (e.g. "#项目/进行中" or "灵感") to color slot 1..6.
 */
export function hashTagToColorSlot(rawTag: string): 1 | 2 | 3 | 4 | 5 | 6 {
    const clean = rawTag.replace(/^#+/, "").trim().toLowerCase();
    if (!clean) return 1;
    let hash = 5381;
    for (let i = 0; i < clean.length; i++) {
        hash = (hash * 33) ^ clean.charCodeAt(i);
    }
    return ((Math.abs(hash) % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6;
}

const HASHTAG_LINE_REGEX = /(?:^|[\s([{\u3000])(#[\p{L}\p{N}_\-/]+)/gu;

function isValidObsidianTag(tagWithHash: string): boolean {
    const body = tagWithHash.slice(1);
    // Obsidian ignores pure numeric tokens like #123
    return body.length > 0 && !/^\d+$/.test(body);
}

function buildTagDecorations(view: EditorView): DecorationSet {
    const { settings } = useBeautifierStore.getState();
    if (!settings.enabled || !settings.enableColorfulTags) {
        return Decoration.none;
    }

    const doc = view.state.doc;
    const maxScanLine = Math.min(doc.lines, 4000);

    // Pre-detect YAML frontmatter end line & fenced code block lines up to max visible line
    let maxVisibleLine = 1;
    for (const r of view.visibleRanges) {
        maxVisibleLine = Math.max(maxVisibleLine, doc.lineAt(r.to).number);
    }
    const limitLine = Math.min(maxScanLine, maxVisibleLine);

    const excludedLines = new Set<number>();
    let ln = 1;
    if (doc.lines >= 1 && doc.line(1).text.trim() === "---") {
        excludedLines.add(1);
        ln = 2;
        while (ln <= limitLine) {
            excludedLines.add(ln);
            const t = doc.line(ln).text.trim();
            if (t === "---" || t === "...") {
                ln++;
                break;
            }
            ln++;
        }
    }

    let inFence = false;
    let fenceChar = "";
    for (; ln <= limitLine; ln++) {
        const text = doc.line(ln).text.trimStart();
        const fm = text.match(/^(`{3,}|~{3,})/);
        if (fm) {
            excludedLines.add(ln);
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
        if (inFence) {
            excludedLines.add(ln);
        }
    }

    const builder = new RangeSetBuilder<Decoration>();

    for (const { from, to } of view.visibleRanges) {
        const startLine = doc.lineAt(from).number;
        const endLine = Math.min(limitLine, doc.lineAt(to).number);

        for (let lineNo = startLine; lineNo <= endLine; lineNo++) {
            if (excludedLines.has(lineNo)) continue;
            const lineObj = doc.line(lineNo);
            // Skip ATX headings (`# Heading`) which start with `# `
            const lineText = lineObj.text;

            HASHTAG_LINE_REGEX.lastIndex = 0;
            let match: RegExpExecArray | null;
            while ((match = HASHTAG_LINE_REGEX.exec(lineText)) !== null) {
                const tagToken = match[1];
                if (!isValidObsidianTag(tagToken)) continue;
                const prefixLen = match[0].length - tagToken.length;
                const tagStart = lineObj.from + match.index + prefixLen;
                const tagEnd = tagStart + tagToken.length;
                const slot = hashTagToColorSlot(tagToken);
                builder.add(
                    tagStart,
                    tagEnd,
                    Decoration.mark({
                        class: `mb-live-tag-pill mb-tag-slot-${slot}`,
                    })
                );
            }
        }
    }

    return builder.finish();
}

export function createColorfulTagsExtension(): Extension {
    return ViewPlugin.fromClass(
        class {
            public decorations: DecorationSet;

            constructor(view: EditorView) {
                this.decorations = buildTagDecorations(view);
            }

            public update(update: ViewUpdate): void {
                const hasRefresh = update.transactions.some((tr) =>
                    tr.effects.some((e) => e.is(refreshBeautifierEffect))
                );
                if (update.docChanged || update.viewportChanged || hasRefresh) {
                    this.decorations = buildTagDecorations(update.view);
                }
            }
        },
        {
            decorations: (v) => v.decorations,
        }
    );
}

/**
 * Post-processor helper for Reading View `<a class="tag">` elements.
 */
export function decorateReadingViewTags(rootEl: HTMLElement): void {
    const tagAnchors = rootEl.querySelectorAll<HTMLAnchorElement>("a.tag");
    tagAnchors.forEach((anchor) => {
        const slot = hashTagToColorSlot(anchor.textContent ?? "");
        anchor.dataset.mbSlot = String(slot);
    });
}
