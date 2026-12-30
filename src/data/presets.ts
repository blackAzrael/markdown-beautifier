import {
    BeautifierSettings,
    FileIconModeId,
    FontPresetId,
    HeadingPalettePreset,
    HighlightPresetId,
    PaperTextureId,
} from "@/data/types";

export const HEADING_PALETTE_PRESETS: HeadingPalettePreset[] = [
    {
        id: "morandi-cloud",
        name: "清新现代云文档",
        description: "柔和莫兰迪多巴胺六色（宝石蓝 / 青碧 / 翡翠 / 琥珀 / 珊瑚 / 鸢尾紫），久看不累",
        light: ["#2b5aed", "#0d9488", "#259b56", "#d97706", "#e04f5f", "#7c4dff"],
        dark: ["#73a4ff", "#4fd1c5", "#68d391", "#f6ad55", "#fc8181", "#b794f4"],
    },
    {
        id: "vivid-rainbow",
        name: "鲜明彩虹高对比",
        description: "红 / 橙 / 金 / 绿 / 蓝 / 紫六级分明，长文结构一眼锁定",
        light: ["#e11d48", "#ea580c", "#ca8a04", "#16a34a", "#0284c7", "#7c3aed"],
        dark: ["#fb7185", "#fb923c", "#facc15", "#4ade80", "#38bdf8", "#a78bfa"],
    },
    {
        id: "ocean-forest",
        name: "深海森系渐进",
        description: "由深海蓝平滑过渡至森林翠绿，沉稳冷静的知识库色调",
        light: ["#1d4ed8", "#0369a1", "#0f766e", "#15803d", "#4d7c0f", "#6d28d9"],
        dark: ["#93c5fd", "#67e8f9", "#5eead4", "#86efac", "#bef264", "#c4b5fd"],
    },
    {
        id: "berry-sunset",
        name: "晚霞浆果极客",
        description: "紫罗兰至暖橙落日色系，富有现代杂志与极客呼吸感",
        light: ["#5b21b6", "#7e22ce", "#a21caf", "#be185d", "#dc2626", "#d97706"],
        dark: ["#c4b5fd", "#e9d5ff", "#f5d0fe", "#fbcfe8", "#fca5a5", "#fcd34d"],
    },
];

export const HIGHLIGHT_PRESETS: Record<
    HighlightPresetId,
    { label: string; lightStart: string; lightEnd: string; darkStart: string; darkEnd: string }
> = {
    "warm-gold": {
        label: "暖阳荧光黄",
        lightStart: "rgba(253, 224, 71, 0.55)",
        lightEnd: "rgba(250, 204, 21, 0.38)",
        darkStart: "rgba(234, 179, 8, 0.34)",
        darkEnd: "rgba(202, 138, 4, 0.24)",
    },
    "mint-green": {
        label: "薄荷清爽绿",
        lightStart: "rgba(110, 231, 183, 0.48)",
        lightEnd: "rgba(52, 211, 153, 0.32)",
        darkStart: "rgba(16, 185, 129, 0.32)",
        darkEnd: "rgba(5, 150, 105, 0.22)",
    },
    "sakura-pink": {
        label: "樱花柔和粉",
        lightStart: "rgba(249, 168, 212, 0.48)",
        lightEnd: "rgba(244, 114, 182, 0.3)",
        darkStart: "rgba(236, 72, 153, 0.32)",
        darkEnd: "rgba(219, 39, 119, 0.22)",
    },
    "sky-blue": {
        label: "晴空冰川蓝",
        lightStart: "rgba(125, 211, 252, 0.48)",
        lightEnd: "rgba(56, 189, 248, 0.3)",
        darkStart: "rgba(14, 165, 233, 0.34)",
        darkEnd: "rgba(2, 132, 199, 0.24)",
    },
};

const defaultPreset = HEADING_PALETTE_PRESETS[0];

export const DEFAULT_BEAUTIFIER_SETTINGS: BeautifierSettings = {
    enabled: true,

    enableColorfulHeadings: true,
    palettePreset: defaultPreset.id,
    headingColorsLight: [...defaultPreset.light],
    headingColorsDark: [...defaultPreset.dark],
    headingLeftBar: true,
    headingLevelBadge: true,
    headingBottomBorder: true,
    headingSoftBackground: true,
    headingBgOpacity: 9,
    headingAutoNumber: true,
    headingNumberStartAtH2: false,

    enableInlineCodeStyle: true,
    inlineCodeColorLight: "#d6336c",
    inlineCodeColorDark: "#ff85a2",
    enableHighlightStyle: true,
    highlightPreset: "warm-gold",
    enableBoldAccent: true,
    boldColorLight: "#1e40af",
    boldColorDark: "#93c5fd",
    enableItalicAccent: true,
    italicColorLight: "#0f766e",
    italicColorDark: "#5eead4",

    enableRainbowIndent: true,
    enablePrettyCheckbox: true,

    enableModernTable: true,
    enableMacCodeBlock: true,

    enableCardBlockquote: true,
    enableGradientDivider: true,
    enableImagePolish: true,

    uiFloatingWorkspace: true,
    uiFloatingTabs: true,
    uiFileExplorer: true,
    uiFloatingStatusBar: true,
    uiFrostedModals: true,
    uiTypographyBreath: true,
    uiActiveLineGlow: true,
    uiPaperCanvas: true,
    uiPropertiesCard: true,

    ambientAuroraGlow: true,
    auroraIntensity: 11,
    paperTexture: "dots",
    pageTransitionAnim: true,
    fontPreset: "modern-sans",
    customFontFamily: "",

    enableColorfulTags: true,
    enableAnimatedLinks: true,
    enableDesignerCallouts: true,

    enablePersonalHome: true,
    userNickname: "",
    personalMotto: "保持热爱，专注于当下每一行思考与创造。",

    enableReadingMetaBar: true,
    enableFocusDimming: false,

    enableFileIcons: true,
    fileIconMode: "semantic-color",
    enableTabIcons: true,
    enableTitleIcon: true,
    customFileIcons: {},
    migratedFromIconic: false,
};

export const PAPER_TEXTURE_LABELS: Record<PaperTextureId, string> = {
    plain: "纯净空白信纸",
    dots: "极淡手账点阵 (Dot Grid)",
    grid: "设计师细方格 (Graph)",
    lines: "经典手稿横线 (Ruled)",
};

export const FONT_PRESET_LABELS: Record<FontPresetId, string> = {
    default: "跟随系统 / Obsidian 原生字体",
    "modern-sans": "现代无衬线清晰风 (Inter / 苹方)",
    "editorial-serif": "杂志书卷宋体风 (屏显宋体 / 思源宋体)",
    "kai-book": "人文手稿楷体风 (霞鹜文楷 / 楷体)",
    custom: "自定义本机字体名称...",
};

export const FILE_ICON_MODE_LABELS: Record<FileIconModeId, string> = {
    "semantic-color": "智能语义识别 + 莫兰迪多彩文件夹（推荐）",
    "morandi-folders": "经典多巴胺彩色文件夹 + 简约文档图标",
    monochrome: "极简克制单色线性图标（跟随文字色调）",
};

export interface IconCatalogCategory {
    category: string;
    items: Array<{ icon: string; label: string }>;
}

export const ICON_PICKER_CATALOG: IconCatalogCategory[] = [
    {
        category: "常用工作与文件夹",
        items: [
            { icon: "folder", label: "文件夹" },
            { icon: "briefcase", label: "工作商务" },
            { icon: "inbox", label: "收件收集" },
            { icon: "archive", label: "归档历史" },
            { icon: "bookmark", label: "备忘书签" },
            { icon: "clipboard-list", label: "周报纪要" },
            { icon: "list-todo", label: "待办清单" },
            { icon: "check-square", label: "完成事项" },
            { icon: "calendar-days", label: "日程排班" },
            { icon: "clock", label: "时间提醒" },
            { icon: "layout-template", label: "模板规范" },
            { icon: "layout-dashboard", label: "看板画布" },
        ],
    },
    {
        category: "研发技术与运维安全",
        items: [
            { icon: "code-2", label: "代码开发" },
            { icon: "terminal", label: "终端脚本" },
            { icon: "database", label: "数据存储" },
            { icon: "server", label: "服务器" },
            { icon: "shield-check", label: "安全巡检" },
            { icon: "shield", label: "防护网关" },
            { icon: "cpu", label: "架构核心" },
            { icon: "git-branch", label: "版本分支" },
            { icon: "bug", label: "问题排查" },
            { icon: "wrench", label: "工具配置" },
            { icon: "lock", label: "私密凭证" },
            { icon: "globe", label: "网络服务" },
        ],
    },
    {
        category: "笔记知识与灵感标记",
        items: [
            { icon: "file-text", label: "通用文档" },
            { icon: "book-open", label: "读书笔记" },
            { icon: "graduation-cap", label: "学习课程" },
            { icon: "lightbulb", label: "灵感思考" },
            { icon: "sparkles", label: "精选闪耀" },
            { icon: "star", label: "星标重点" },
            { icon: "flame", label: "高优热门" },
            { icon: "rocket", label: "启动发布" },
            { icon: "target", label: "目标规划" },
            { icon: "heart", label: "个人喜爱" },
            { icon: "compass", label: "指南导航" },
            { icon: "palette", label: "设计美学" },
        ],
    },
];

export const ICON_COLOR_SWATCHES: Array<{ id: string; label: string; cssColor: string }> = [
    { id: "slot-1", label: "主题色 1（宝石蓝）", cssColor: "var(--mb-h1)" },
    { id: "slot-2", label: "主题色 2（青碧绿）", cssColor: "var(--mb-h2)" },
    { id: "slot-3", label: "主题色 3（翡翠绿）", cssColor: "var(--mb-h3)" },
    { id: "slot-4", label: "主题色 4（暖琥珀）", cssColor: "var(--mb-h4)" },
    { id: "slot-5", label: "主题色 5（珊瑚红）", cssColor: "var(--mb-h5)" },
    { id: "slot-6", label: "主题色 6（鸢尾紫）", cssColor: "var(--mb-h6)" },
    { id: "#64748b", label: "极简岩灰", cssColor: "#64748b" },
    { id: "#ec4899", label: "樱花粉紫", cssColor: "#ec4899" },
];
