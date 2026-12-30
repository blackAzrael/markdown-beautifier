import { Extension, RangeSetBuilder, StateEffect } from "@codemirror/state";
import {
    Decoration,
    DecorationSet,
    EditorView,
    ViewPlugin,
    ViewUpdate,
    WidgetType,
} from "@codemirror/view";

import { useBeautifierStore } from "@/data/store";

export interface HeadingNumberEntry {
    /** 0-based line index */
    line0: number;
    /** Heading level 1..6 */
    level: number;
    /** Formatted section number such as "1." or "1.2" or "1.2.1" */
    label: string;
    /** Character offset on the line where the heading title text starts (after `## `) */
    textStartCh: number;
}

/**
 * Pure parser that computes hierarchical section numbers (`1.`, `1.1`, `1.1.1`) across a Markdown document,
 * ignoring YAML frontmatter and `#` comments inside fenced code blocks (` ``` ` / ` ~~~ `).
 */
export function computeDocumentHeadingNumbers(
    lines: string[],
    startAtH2 = false
): Map<number, HeadingNumberEntry> {
    const result = new Map<number, HeadingNumberEntry>();
    if (lines.length === 0) return result;

    let lineIdx = 0;

    // 1. Skip YAML frontmatter at start of document
    if (lines[0].trim() === "---") {
        lineIdx = 1;
        while (lineIdx < lines.length && lines[lineIdx].trim() !== "---" && lines[lineIdx].trim() !== "...") {
            lineIdx++;
        }
        lineIdx++; // Move past closing `---`
    }

    let inFence = false;
    let fenceChar = "";
    const counters = [0, 0, 0, 0, 0, 0]; // H1..H6
    const minLevel = startAtH2 ? 2 : 1;

    for (; lineIdx < lines.length; lineIdx++) {
        const line = lines[lineIdx];
        const trimmedStart = line.trimStart();

        // 2. Toggle fenced code blocks
        const fenceMatch = trimmedStart.match(/^(`{3,}|~{3,})/);
        if (fenceMatch) {
            const ch = fenceMatch[1][0];
            if (!inFence) {
                inFence = true;
                fenceChar = ch;
            } else if (ch === fenceChar) {
                inFence = false;
                fenceChar = "";
            }
            continue;
        }

        if (inFence) continue;

        // 3. Match ATX heading `^#{1,6}\s+\S`
        const headingMatch = line.match(/^(#{1,6})(\s+)(.+)$/);
        if (!headingMatch) continue;

        const level = headingMatch[1].length;
        const textStartCh = headingMatch[1].length + headingMatch[2].length;

        if (startAtH2 && level === 1) {
            // H1 acts as document title: unnumbered, and resets H2..H6 section counters
            counters.fill(0);
            continue;
        }

        if (level < minLevel) continue;

        // Increment current level counter & reset deeper levels
        counters[level - 1] += 1;
        for (let deeper = level; deeper < 6; deeper++) {
            counters[deeper] = 0;
        }

        // Ensure any skipped intermediate parent levels between minLevel..level-1 default to 1 instead of 0
        for (let anc = minLevel - 1; anc < level - 1; anc++) {
            if (counters[anc] === 0) {
                counters[anc] = 1;
            }
        }

        const activeParts = counters.slice(minLevel - 1, level);
        const label = activeParts.length === 1 ? `${activeParts[0]}.` : activeParts.join(".");

        result.set(lineIdx, {
            line0: lineIdx,
            level,
            label,
            textStartCh,
        });
    }

    return result;
}

class HeadingNumberWidget extends WidgetType {
    constructor(
        private readonly label: string,
        private readonly level: number
    ) {
        super();
    }

    public eq(other: HeadingNumberWidget): boolean {
        return this.label === other.label && this.level === other.level;
    }

    public toDOM(): HTMLElement {
        const span = document.createElement("span");
        span.className = `mb-heading-num-widget mb-heading-num-l${this.level}`;
        span.textContent = `${this.label} `;
        span.setAttribute("aria-hidden", "true");
        return span;
    }

    public ignoreEvent(): boolean {
        return true;
    }
}

export const refreshBeautifierEffect = StateEffect.define<null>();

function buildHeadingDecorations(view: EditorView): DecorationSet {
    const { settings } = useBeautifierStore.getState();
    if (!settings.enabled || !settings.headingAutoNumber) {
        return Decoration.none;
    }

    const doc = view.state.doc;
    // Cap at 6000 lines for instant responsiveness on huge files
    const maxLines = Math.min(doc.lines, 6000);
    const rawLines: string[] = [];
    for (let i = 1; i <= maxLines; i++) {
        rawLines.push(doc.line(i).text);
    }

    const headingMap = computeDocumentHeadingNumbers(rawLines, settings.headingNumberStartAtH2);
    if (headingMap.size === 0) return Decoration.none;

    const builder = new RangeSetBuilder<Decoration>();

    for (const { from, to } of view.visibleRanges) {
        const startLine = doc.lineAt(from).number;
        const endLine = Math.min(maxLines, doc.lineAt(to).number);

        for (let ln = startLine; ln <= endLine; ln++) {
            const entry = headingMap.get(ln - 1);
            if (!entry) continue;
            const lineObj = doc.line(ln);
            const widgetPos = Math.min(lineObj.to, lineObj.from + entry.textStartCh);
            builder.add(
                widgetPos,
                widgetPos,
                Decoration.widget({
                    widget: new HeadingNumberWidget(entry.label, entry.level),
                    side: 1,
                })
            );
        }
    }

    return builder.finish();
}

export function createHeadingNumberingExtension(trackedViews: Set<EditorView>): Extension {
    return ViewPlugin.fromClass(
        class {
            public decorations: DecorationSet;
            private view: EditorView;

            constructor(view: EditorView) {
                this.view = view;
                trackedViews.add(view);
                this.decorations = buildHeadingDecorations(view);
            }

            public update(update: ViewUpdate): void {
                const hasRefresh = update.transactions.some((tr) =>
                    tr.effects.some((e) => e.is(refreshBeautifierEffect))
                );
                if (update.docChanged || update.viewportChanged || hasRefresh) {
                    this.decorations = buildHeadingDecorations(update.view);
                }
            }

            public destroy(): void {
                trackedViews.delete(this.view);
            }
        },
        {
            decorations: (v) => v.decorations,
        }
    );
}
