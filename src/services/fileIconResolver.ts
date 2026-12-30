import { BeautifierSettings } from "@/data/types";

export interface ResolvedItemIcon {
    /** Obsidian Lucide icon ID (e.g. "briefcase") or Emoji string */
    icon: string;
    /** True when `icon` is an Emoji / non-ASCII glyph rather than a Lucide icon ID */
    isEmoji: boolean;
    /** CSS color expression (`var(--mb-h1)` .. `var(--mb-h6)`, hex, or `var(--text-muted)`) */
    cssColor: string;
    /** True when resolved from a user's manual custom override */
    isCustom: boolean;
}

const ASCII_ICON_NAME_RE = /^[a-z0-9-]+$/i;

export function isEmojiOrGlyph(value: string): boolean {
    const trimmed = value.trim();
    if (!trimmed) return false;
    return !ASCII_ICON_NAME_RE.test(trimmed);
}

export function hashNameToSlot(name: string): 1 | 2 | 3 | 4 | 5 | 6 {
    let hash = 5381;
    const normalized = name.trim().toLowerCase();
    for (let i = 0; i < normalized.length; i++) {
        hash = (hash * 33) ^ normalized.charCodeAt(i);
    }
    return ((Math.abs(hash) % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6;
}

export function slotToCssVar(slot: 1 | 2 | 3 | 4 | 5 | 6): string {
    return `var(--mb-h${slot})`;
}

export function normalizeStoredColor(color?: string, fallbackSlot: 1 | 2 | 3 | 4 | 5 | 6 = 1): string {
    if (!color) return slotToCssVar(fallbackSlot);
    const match = color.match(/^slot-([1-6])$/);
    if (match) {
        return `var(--mb-h${match[1]})`;
    }
    return color;
}

interface SemanticRule {
    pattern: RegExp;
    icon: string;
    slot: 1 | 2 | 3 | 4 | 5 | 6;
}

const FOLDER_SEMANTIC_RULES: SemanticRule[] = [
    { pattern: /工作|办公|职场|业务|项目|客户|work|office|project|biz/i, icon: "briefcase", slot: 1 },
    { pattern: /waf|安全|防护|巡检|风控|漏洞|防火墙|sec|security|guard/i, icon: "shield-check", slot: 3 },
    { pattern: /开发|代码|编程|研发|技术|架构|前端|后端|运维|脚本|dev|code|tech|git|api|server/i, icon: "code-2", slot: 6 },
    { pattern: /数据|数据库|备份|拷贝|存储|data|db|sql|backup/i, icon: "database", slot: 2 },
    { pattern: /备忘|速记|便签|收件|收集|草稿|memo|inbox|draft|scratch/i, icon: "bookmark", slot: 4 },
    { pattern: /日记|日常|每日|日程|排班|月报|周报|年终|daily|journal|diary|calendar|\d{4}[-年]\d{1,2}/i, icon: "calendar-days", slot: 5 },
    { pattern: /待办|清单|计划|目标|任务|todo|task|plan|okr/i, icon: "list-todo", slot: 3 },
    { pattern: /模板|规范|标准|template|tpl/i, icon: "layout-template", slot: 2 },
    { pattern: /归档|历史|旧版|封存|archive|history|old/i, icon: "archive", slot: 4 },
    { pattern: /读书|阅读|学习|课程|知识|笔记|文献|论文|note|notes|book|study|wiki|doc/i, icon: "book-open", slot: 2 },
    { pattern: /灵感|想法|创意|思考|设计|idea|think|design/i, icon: "lightbulb", slot: 4 },
    { pattern: /个人|生活|健康|财务|旅行|life|personal|home/i, icon: "heart", slot: 5 },
];

const FILE_SEMANTIC_RULES: SemanticRule[] = [
    // Date-named daily notes: 2026-12-28, 2026_12_28, 2026年12月28日
    { pattern: /^\d{4}[-_/.年]\d{1,2}([-_/.月]\d{1,2}日?)?/, icon: "calendar-days", slot: 5 },
    { pattern: /排班|日程|日历|课表|schedule|roster|timeline/i, icon: "calendar", slot: 4 },
    { pattern: /待办|清单|任务|计划|目标|todo|task|checklist|plan/i, icon: "list-todo", slot: 3 },
    { pattern: /巡检|安全|防护|监控|告警|waf|应急|审计|security|audit|inspect/i, icon: "shield-check", slot: 1 },
    { pattern: /数据|数据库|拷贝|迁移|备份|sql|redis|mysql|mongo|data|backup/i, icon: "database", slot: 2 },
    { pattern: /开发|代码|接口|脚本|部署|配置|架构|组件|插件|调试|dev|code|api|deploy|config|plugin/i, icon: "terminal", slot: 6 },
    { pattern: /周报|日报|月报|纪要|会议|复盘|总结|汇报|meeting|report|review|summary/i, icon: "clipboard-list", slot: 4 },
    { pattern: /模板|范文|示例|演示|说明|指南|手册|readme|guide|demo|template/i, icon: "sparkles", slot: 4 },
    { pattern: /读书|阅读|书单|摘录|学习|笔记|教程|book|study|course/i, icon: "book-open", slot: 2 },
    { pattern: /密码|账号|密钥|凭证|私密|secret|token|key|account/i, icon: "lock", slot: 5 },
];

function extractBaseNameAndExt(vaultPath: string, isFolder: boolean): {
    baseName: string;
    ext: string;
    topSegment: string;
} {
    const clean = vaultPath.replace(/^\/+|\/+$/g, "");
    const parts = clean.split("/");
    const last = parts[parts.length - 1] ?? clean;
    const topSegment = parts[0] ?? last;

    if (isFolder) {
        return { baseName: last, ext: "", topSegment };
    }

    const dotIdx = last.lastIndexOf(".");
    if (dotIdx <= 0) {
        return { baseName: last, ext: "", topSegment };
    }

    return {
        baseName: last.slice(0, dotIdx),
        ext: last.slice(dotIdx + 1).toLowerCase(),
        topSegment,
    };
}

function resolveExtensionRule(ext: string): { icon: string; slot: 1 | 2 | 3 | 4 | 5 | 6 } | null {
    if (!ext || ext === "md") return null;
    if (ext === "canvas") return { icon: "layout-dashboard", slot: 6 };
    if (ext === "pdf") return { icon: "file-text", slot: 5 };
    if (["png", "jpg", "jpeg", "gif", "svg", "webp", "bmp", "avif"].includes(ext)) {
        return { icon: "image", slot: 4 };
    }
    if (["csv", "tsv", "xls", "xlsx"].includes(ext)) {
        return { icon: "table", slot: 3 };
    }
    if (["js", "ts", "tsx", "jsx", "py", "go", "rs", "java", "c", "cpp", "sh", "json", "yaml", "yml", "toml", "sql", "html", "css", "scss"].includes(ext)) {
        return { icon: "file-code", slot: 2 };
    }
    if (["zip", "tar", "gz", "7z", "rar"].includes(ext)) {
        return { icon: "archive", slot: 4 };
    }
    if (["mp3", "wav", "m4a", "flac", "ogg"].includes(ext)) {
        return { icon: "music", slot: 5 };
    }
    if (["mp4", "mov", "webm", "mkv"].includes(ext)) {
        return { icon: "film", slot: 6 };
    }
    return null;
}

/**
 * Resolves the icon & color for any folder or file path in the vault.
 */
export function resolveFileOrFolderIcon(
    vaultPath: string,
    isFolder: boolean,
    isExpanded: boolean,
    settings: Pick<BeautifierSettings, "fileIconMode" | "customFileIcons">
): ResolvedItemIcon {
    const normalizedPath = vaultPath.replace(/^\/+|\/+$/g, "");
    const { baseName, ext, topSegment } = extractBaseNameAndExt(normalizedPath, isFolder);

    // 1. User's explicit right-click custom icon override always wins
    const custom = settings.customFileIcons?.[normalizedPath];
    if (custom && custom.icon.trim()) {
        const rawIcon = custom.icon.trim().replace(/^lucide-/, "");
        const fallbackSlot = hashNameToSlot(baseName || topSegment);
        return {
            icon: rawIcon,
            isEmoji: isEmojiOrGlyph(rawIcon),
            cssColor:
                settings.fileIconMode === "monochrome" && !custom.color
                    ? "var(--text-muted)"
                    : normalizeStoredColor(custom.color, fallbackSlot),
            isCustom: true,
        };
    }

    const mode = settings.fileIconMode ?? "semantic-color";
    const monochromeColor = "var(--text-muted)";

    // 2. Folder resolution
    if (isFolder) {
        const fallbackSlot = hashNameToSlot(baseName || normalizedPath);
        if (mode === "semantic-color") {
            for (const rule of FOLDER_SEMANTIC_RULES) {
                if (rule.pattern.test(baseName)) {
                    return {
                        icon: rule.icon,
                        isEmoji: false,
                        cssColor: slotToCssVar(rule.slot),
                        isCustom: false,
                    };
                }
            }
        }

        return {
            icon: isExpanded ? "folder-open" : "folder",
            isEmoji: false,
            cssColor: mode === "monochrome" ? monochromeColor : slotToCssVar(fallbackSlot),
            isCustom: false,
        };
    }

    // 3. Non-Markdown file extensions (.canvas, .pdf, images, code, spreadsheets...)
    const extRule = resolveExtensionRule(ext);
    if (extRule) {
        return {
            icon: extRule.icon,
            isEmoji: false,
            cssColor: mode === "monochrome" ? monochromeColor : slotToCssVar(extRule.slot),
            isCustom: false,
        };
    }

    // 4. Markdown note semantic filename matching
    if (mode === "semantic-color") {
        for (const rule of FILE_SEMANTIC_RULES) {
            if (rule.pattern.test(baseName)) {
                return {
                    icon: rule.icon,
                    isEmoji: false,
                    cssColor: slotToCssVar(rule.slot),
                    isCustom: false,
                };
            }
        }
    }

    // 5. Clean harmonious fallback for general Markdown notes:
    // Tinted gently with its parent folder's color slot (in semantic mode) or soft muted tone
    const parentName = normalizedPath.includes("/")
        ? normalizedPath.split("/").slice(-2, -1)[0] ?? topSegment
        : baseName;
    const inheritedSlot = hashNameToSlot(parentName);

    return {
        icon: "file-text",
        isEmoji: false,
        cssColor:
            mode === "semantic-color"
                ? `color-mix(in srgb, ${slotToCssVar(inheritedSlot)} 74%, var(--text-muted))`
                : monochromeColor,
        isCustom: false,
    };
}
