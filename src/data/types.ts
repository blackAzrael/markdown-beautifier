export type SixColors = [string, string, string, string, string, string];

export type HighlightPresetId = "warm-gold" | "mint-green" | "sakura-pink" | "sky-blue";

export type PaperTextureId = "plain" | "dots" | "grid" | "lines";

export type FontPresetId = "default" | "modern-sans" | "editorial-serif" | "kai-book" | "custom";

export type FileIconModeId = "semantic-color" | "morandi-folders" | "monochrome";

export interface CustomFileIconRule {
    /** Obsidian Lucide icon name (e.g. "briefcase") or Emoji character (e.g. "🚀") */
    icon: string;
    /** Optional hex color or palette slot ("slot-1" .. "slot-6") */
    color?: string;
}

export interface HeadingPalettePreset {
    id: string;
    name: string;
    description: string;
    light: SixColors;
    dark: SixColors;
}

export interface BeautifierSettings {
    enabled: boolean;

    // 1. Headings (H1 ~ H6)
    enableColorfulHeadings: boolean;
    palettePreset: string;
    headingColorsLight: SixColors;
    headingColorsDark: SixColors;
    headingLeftBar: boolean;
    headingLevelBadge: boolean;
    headingBottomBorder: boolean;
    headingSoftBackground: boolean;
    /** Percentage 4..24 */
    headingBgOpacity: number;
    headingAutoNumber: boolean;
    /** If true, H1 is treated as document title (unnumbered) and numbering starts at H2 (1. / 1.1) */
    headingNumberStartAtH2: boolean;

    // 2. Inline Typography
    enableInlineCodeStyle: boolean;
    inlineCodeColorLight: string;
    inlineCodeColorDark: string;
    enableHighlightStyle: boolean;
    highlightPreset: HighlightPresetId;
    enableBoldAccent: boolean;
    boldColorLight: string;
    boldColorDark: string;
    enableItalicAccent: boolean;
    italicColorLight: string;
    italicColorDark: string;

    // 3. Lists & Tasks
    enableRainbowIndent: boolean;
    enablePrettyCheckbox: boolean;

    // 4. Tables & Code Blocks
    enableModernTable: boolean;
    enableMacCodeBlock: boolean;

    // 5. Quotes, Dividers & Images
    enableCardBlockquote: boolean;
    enableGradientDivider: boolean;
    enableImagePolish: boolean;

    // 6. Workspace UI & Interface Beautification
    uiFloatingWorkspace: boolean;
    uiFloatingTabs: boolean;
    uiFileExplorer: boolean;
    uiFloatingStatusBar: boolean;
    uiFrostedModals: boolean;
    uiTypographyBreath: boolean;
    uiActiveLineGlow: boolean;
    uiPaperCanvas: boolean;
    uiPropertiesCard: boolean;

    // 7. v0.3.0 Personal Studio, Atmosphere & Micro-Refinements
    /** Soft Aurora mesh ambient glow in workspace corners */
    ambientAuroraGlow: boolean;
    /** Percentage 4..24 */
    auroraIntensity: number;
    /** Paper sheet texture pattern */
    paperTexture: PaperTextureId;
    /** Smooth fade-in animation when switching notes */
    pageTransitionAnim: boolean;
    /** Quick typography font personality preset */
    fontPreset: FontPresetId;
    /** Custom local font family string when fontPreset === "custom" */
    customFontFamily: string;

    /** Multi-color hash-assigned Morandi capsule #tags */
    enableColorfulTags: boolean;
    /** Animated underline & soft hover pill for [[wikilinks]] & external links */
    enableAnimatedLinks: boolean;
    /** Designer gradient card Callouts */
    enableDesignerCallouts: boolean;

    /** Personal clock, greeting & motto hero widget on empty New Tab (Cmd+T) */
    enablePersonalHome: boolean;
    userNickname: string;
    personalMotto: string;

    /** Editorial reading stats & quick focus button bar right below note title */
    enableReadingMetaBar: boolean;
    /** Zen spotlight mode: gently dims non-active lines while typing */
    enableFocusDimming: boolean;

    // 8. v0.4.0 Native Smart File, Folder, Tab & Title Icon System (Replaces Iconic)
    /** Master toggle for File Explorer folder & file vector/emoji icons */
    enableFileIcons: boolean;
    /** Auto icon matching & coloring strategy */
    fileIconMode: FileIconModeId;
    /** Sync resolved file icon & color to open note top tabs */
    enableTabIcons: boolean;
    /** Show resolved file icon cleanly beside the note's top inline title */
    enableTitleIcon: boolean;
    /** Per-path user overrides set via right-click menu or title icon click */
    customFileIcons: Record<string, CustomFileIconRule>;
    /** One-time flag after migrating rules from Iconic & auto-disabling Iconic */
    migratedFromIconic: boolean;
}
