import { App } from "obsidian";

import { HIGHLIGHT_PRESETS } from "@/data/presets";
import { BeautifierSettings, FontPresetId } from "@/data/types";

const DYNAMIC_STYLE_ID = "mb-dynamic-theme-vars";

const FONT_STACKS: Record<Exclude<FontPresetId, "default" | "custom">, string> = {
    "modern-sans":
        '"Inter", "SF Pro Text", "PingFang SC", "HarmonyOS Sans SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
    "editorial-serif":
        '"Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", "Georgia", serif',
    "kai-book":
        '"LXGW WenKai", "LXGW WenKai Screen", "Kaiti SC", "STKaiti", "KaiTi", serif',
};

const BODY_FEATURE_CLASSES = [
    "mb-enabled",
    "mb-h-colorful",
    "mb-h-left-bar",
    "mb-h-badge",
    "mb-h-divider",
    "mb-h-soft-bg",
    "mb-h-autonum",
    "mb-h-autonum-from-h2",
    "mb-inline-code",
    "mb-highlight",
    "mb-bold-accent",
    "mb-italic-accent",
    "mb-rainbow-indent",
    "mb-pretty-checkbox",
    "mb-modern-table",
    "mb-mac-codeblock",
    "mb-card-blockquote",
    "mb-gradient-divider",
    "mb-image-polish",
    "mb-ui-floating-workspace",
    "mb-ui-floating-tabs",
    "mb-ui-file-explorer",
    "mb-ui-floating-statusbar",
    "mb-ui-frosted-modals",
    "mb-ui-typography-breath",
    "mb-ui-active-line",
    "mb-ui-paper-canvas",
    "mb-ui-properties-card",
    "mb-aurora-glow",
    "mb-paper-tex-dots",
    "mb-paper-tex-grid",
    "mb-paper-tex-lines",
    "mb-font-override",
    "mb-colorful-tags",
    "mb-animated-links",
    "mb-designer-callouts",
    "mb-focus-dimming",
    "mb-file-icons",
    "mb-tab-icons",
    "mb-title-icons",
] as const;

function resolveFontStack(settings: BeautifierSettings): string | null {
    if (settings.fontPreset === "default") return null;
    if (settings.fontPreset === "custom") {
        const cleaned = settings.customFontFamily.trim();
        if (!cleaned) return null;
        return `${cleaned}, "PingFang SC", -apple-system, BlinkMacSystemFont, sans-serif`;
    }
    return FONT_STACKS[settings.fontPreset] ?? null;
}

/**
 * Collects all live `Document` instances managed by Obsidian's workspace, including:
 * - Main `window.document`
 * - Desktop popout windows
 * - Obsidian iOS / Android separate child WebViews (`is-sidebar-web-view` for left/right mobile drawers)
 */
export function collectAllWorkspaceDocuments(
    app?: App,
    extraDocs?: Iterable<Document>
): Set<Document> {
    const docs = new Set<Document>();
    if (typeof document !== "undefined") {
        docs.add(document);
    }
    if (extraDocs) {
        for (const d of extraDocs) {
            if (d?.body && d?.head) docs.add(d);
        }
    }
    const ws = app?.workspace as any;
    if (!ws) return docs;

    for (const split of [ws.leftSplit, ws.rightSplit, ws.rootSplit, ws.floatingSplit]) {
        const doc = split?.containerEl?.ownerDocument as Document | undefined;
        if (doc?.body && doc?.head) {
            docs.add(doc);
        }
    }

    if (typeof ws.iterateAllLeaves === "function") {
        ws.iterateAllLeaves((leaf: any) => {
            const leafDoc = leaf?.containerEl?.ownerDocument as Document | undefined;
            if (leafDoc?.body && leafDoc?.head) docs.add(leafDoc);
            const viewDoc = leaf?.view?.containerEl?.ownerDocument as Document | undefined;
            if (viewDoc?.body && viewDoc?.head) docs.add(viewDoc);
        });
    }

    return docs;
}

export function buildDynamicCssVariables(settings: BeautifierSettings): string {
    const hl = HIGHLIGHT_PRESETS[settings.highlightPreset] ?? HIGHLIGHT_PRESETS["warm-gold"];
    const bgAlpha = Math.max(3, Math.min(28, settings.headingBgOpacity));
    const auroraAlpha = Math.max(3, Math.min(28, settings.auroraIntensity));
    const customFont = resolveFontStack(settings);
    const fontVarLine = customFont ? `--mb-custom-font: ${customFont};` : "";

    const [l1, l2, l3, l4, l5, l6] = settings.headingColorsLight;
    const [d1, d2, d3, d4, d5, d6] = settings.headingColorsDark;

    return `
body.theme-light, .theme-light {
    --mb-h1: ${l1};
    --mb-h2: ${l2};
    --mb-h3: ${l3};
    --mb-h4: ${l4};
    --mb-h5: ${l5};
    --mb-h6: ${l6};
    --mb-inline-code-fg: ${settings.inlineCodeColorLight};
    --mb-bold-fg: ${settings.boldColorLight};
    --mb-italic-fg: ${settings.italicColorLight};
    --mb-hl-start: ${hl.lightStart};
    --mb-hl-end: ${hl.lightEnd};
    --mb-h-bg-alpha: ${bgAlpha}%;
    --mb-aurora-alpha: ${auroraAlpha}%;
    ${fontVarLine}
}

body.theme-dark, .theme-dark {
    --mb-h1: ${d1};
    --mb-h2: ${d2};
    --mb-h3: ${d3};
    --mb-h4: ${d4};
    --mb-h5: ${d5};
    --mb-h6: ${d6};
    --mb-inline-code-fg: ${settings.inlineCodeColorDark};
    --mb-bold-fg: ${settings.boldColorDark};
    --mb-italic-fg: ${settings.italicColorDark};
    --mb-hl-start: ${hl.darkStart};
    --mb-hl-end: ${hl.darkEnd};
    --mb-h-bg-alpha: ${Math.min(32, bgAlpha + 5)}%;
    --mb-aurora-alpha: ${Math.min(30, auroraAlpha + 4)}%;
    ${fontVarLine}
}
`.trim();
}

export class StyleManager {
    public applyToDocument(settings: BeautifierSettings, doc: Document = document): void {
        if (!doc?.head || !doc?.body) return;

        const nextCss = buildDynamicCssVariables(settings);
        const existingEl = doc.getElementById(DYNAMIC_STYLE_ID) as HTMLStyleElement | null;

        // Replace the <style> node when content changes so Obsidian Mobile's WeakMap-based
        // child WebView style cloner (`is-sidebar-web-view` / `is-native-sheet`) re-clones fresh vars
        if (!existingEl) {
            const freshEl = doc.createElement("style");
            freshEl.id = DYNAMIC_STYLE_ID;
            freshEl.textContent = nextCss;
            doc.head.appendChild(freshEl);
        } else if (existingEl.textContent !== nextCss) {
            const freshEl = doc.createElement("style");
            freshEl.id = DYNAMIC_STYLE_ID;
            freshEl.textContent = nextCss;
            existingEl.replaceWith(freshEl);
        }

        const body = doc.body;
        body.classList.remove(...BODY_FEATURE_CLASSES);

        if (!settings.enabled) {
            return;
        }

        body.classList.add("mb-enabled");

        if (settings.enableColorfulHeadings) body.classList.add("mb-h-colorful");
        if (settings.headingLeftBar) body.classList.add("mb-h-left-bar");
        if (settings.headingLevelBadge) body.classList.add("mb-h-badge");
        if (settings.headingBottomBorder) body.classList.add("mb-h-divider");
        if (settings.headingSoftBackground) body.classList.add("mb-h-soft-bg");
        if (settings.headingAutoNumber) {
            body.classList.add("mb-h-autonum");
            if (settings.headingNumberStartAtH2) {
                body.classList.add("mb-h-autonum-from-h2");
            }
        }

        if (settings.enableInlineCodeStyle) body.classList.add("mb-inline-code");
        if (settings.enableHighlightStyle) body.classList.add("mb-highlight");
        if (settings.enableBoldAccent) body.classList.add("mb-bold-accent");
        if (settings.enableItalicAccent) body.classList.add("mb-italic-accent");

        if (settings.enableRainbowIndent) body.classList.add("mb-rainbow-indent");
        if (settings.enablePrettyCheckbox) body.classList.add("mb-pretty-checkbox");

        if (settings.enableModernTable) body.classList.add("mb-modern-table");
        if (settings.enableMacCodeBlock) body.classList.add("mb-mac-codeblock");

        if (settings.enableCardBlockquote) body.classList.add("mb-card-blockquote");
        if (settings.enableGradientDivider) body.classList.add("mb-gradient-divider");
        if (settings.enableImagePolish) body.classList.add("mb-image-polish");

        // Workspace UI classes
        if (settings.uiFloatingWorkspace) body.classList.add("mb-ui-floating-workspace");
        if (settings.uiFloatingTabs) body.classList.add("mb-ui-floating-tabs");
        if (settings.uiFileExplorer) body.classList.add("mb-ui-file-explorer");
        if (settings.uiFloatingStatusBar) body.classList.add("mb-ui-floating-statusbar");
        if (settings.uiFrostedModals) body.classList.add("mb-ui-frosted-modals");
        if (settings.uiTypographyBreath) body.classList.add("mb-ui-typography-breath");
        if (settings.uiActiveLineGlow) body.classList.add("mb-ui-active-line");
        if (settings.uiPaperCanvas) body.classList.add("mb-ui-paper-canvas");
        if (settings.uiPropertiesCard) body.classList.add("mb-ui-properties-card");

        // v0.3.0 Personal Studio & Atmosphere classes
        if (settings.ambientAuroraGlow) body.classList.add("mb-aurora-glow");
        if (settings.paperTexture === "dots") body.classList.add("mb-paper-tex-dots");
        if (settings.paperTexture === "grid") body.classList.add("mb-paper-tex-grid");
        if (settings.paperTexture === "lines") body.classList.add("mb-paper-tex-lines");
        if (resolveFontStack(settings)) body.classList.add("mb-font-override");
        if (settings.enableColorfulTags) body.classList.add("mb-colorful-tags");
        if (settings.enableAnimatedLinks) body.classList.add("mb-animated-links");
        if (settings.enableDesignerCallouts) body.classList.add("mb-designer-callouts");
        if (settings.enableFocusDimming) body.classList.add("mb-focus-dimming");

        // v0.4.0+ Native File, Folder, Tab & Title Icon System classes
        if (settings.enableFileIcons) {
            body.classList.add("mb-file-icons");
            if (settings.enableTabIcons) body.classList.add("mb-tab-icons");
            if (settings.enableTitleIcon) body.classList.add("mb-title-icons");
        }
    }

    public cleanup(doc: Document = document): void {
        if (!doc?.head || !doc?.body) return;
        doc.getElementById(DYNAMIC_STYLE_ID)?.remove();
        doc.body.classList.remove(...BODY_FEATURE_CLASSES);
    }
}
