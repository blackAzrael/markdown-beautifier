import { App, Modal, Notice, setIcon } from "obsidian";
import { type ReactElement, useEffect, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";

import { ICON_COLOR_SWATCHES, ICON_PICKER_CATALOG } from "@/data/presets";
import { useBeautifierStore } from "@/data/store";
import {
    isEmojiOrGlyph,
    normalizeStoredColor,
    resolveFileOrFolderIcon,
} from "@/services/fileIconResolver";
import { StyleManager } from "@/services/styleManager";

const QUICK_EMOJIS = [
    "📌",
    "🚀",
    "💼",
    "💻",
    "🛡️",
    "📅",
    "✅",
    "📝",
    "📂",
    "💡",
    "⭐",
    "🔥",
    "📚",
    "🎯",
    "📊",
    "🌿",
];

function LucidePreviewSpan({
    icon,
    cssColor,
    size = 18,
}: {
    icon: string;
    cssColor?: string;
    size?: number;
}): ReactElement {
    const ref = useRef<HTMLSpanElement | null>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const trimmed = icon.trim().replace(/^lucide-/, "");
        if (!trimmed) {
            el.textContent = "";
            return;
        }
        if (isEmojiOrGlyph(trimmed)) {
            el.innerHTML = `<span class="mb-emoji-glyph">${trimmed}</span>`;
        } else {
            el.innerHTML = "";
            setIcon(el, trimmed);
            if (!el.innerHTML) {
                setIcon(el, "sparkles");
            }
        }
    }, [icon]);

    return (
        <span
            ref={ref}
            className="mb-picker-lucide-span"
            style={{
                color: cssColor ?? "currentColor",
                width: `${size}px`,
                height: `${size}px`,
            }}
        />
    );
}

interface IconPickerViewProps {
    targetPath: string;
    isFolder: boolean;
    onClose: () => void;
}

function IconPickerView({ targetPath, isFolder, onClose }: IconPickerViewProps): ReactElement {
    const settings = useBeautifierStore((s) => s.settings);
    const setCustomFileIcon = useBeautifierStore((s) => s.setCustomFileIcon);

    const existingCustom = settings.customFileIcons[targetPath];
    const autoResolved = resolveFileOrFolderIcon(targetPath, isFolder, true, {
        ...settings,
        customFileIcons: {},
    });

    const [selectedIcon, setSelectedIcon] = useState<string>(
        existingCustom?.icon ?? autoResolved.icon
    );
    const [selectedColor, setSelectedColor] = useState<string>(
        existingCustom?.color ?? "slot-1"
    );
    const [searchQuery, setSearchQuery] = useState<string>("");

    const displayName = targetPath.split("/").pop() || targetPath;
    const previewCssColor = normalizeStoredColor(selectedColor, 1);

    const filteredCategories = ICON_PICKER_CATALOG.map((cat) => ({
        ...cat,
        items: cat.items.filter((item) => {
            if (!searchQuery.trim()) return true;
            const q = searchQuery.trim().toLowerCase();
            return item.icon.toLowerCase().includes(q) || item.label.toLowerCase().includes(q);
        }),
    })).filter((cat) => cat.items.length > 0);

    const handleSave = async (): Promise<void> => {
        const cleaned = selectedIcon.trim();
        if (!cleaned) {
            new Notice("请先选择一个图标或输入 Emoji");
            return;
        }
        await setCustomFileIcon(targetPath, {
            icon: cleaned,
            color: selectedColor,
        });
        new Notice(`已为「${displayName}」设置专属图标`);
        onClose();
    };

    const handleResetAuto = async (): Promise<void> => {
        await setCustomFileIcon(targetPath, null);
        new Notice(`已恢复「${displayName}」的智能语义图标`);
        onClose();
    };

    return (
        <div className="mb-icon-picker-modal">
            {/* Live Preview Header */}
            <div className="mb-picker-preview-banner">
                <div
                    className="mb-picker-preview-badge"
                    style={{
                        color: previewCssColor,
                        backgroundColor: `color-mix(in srgb, ${previewCssColor} 14%, transparent)`,
                        borderColor: `color-mix(in srgb, ${previewCssColor} 32%, transparent)`,
                    }}
                >
                    <LucidePreviewSpan icon={selectedIcon} cssColor={previewCssColor} size={22} />
                </div>
                <div className="mb-picker-preview-meta">
                    <div className="mb-picker-preview-name">{displayName}</div>
                    <div className="mb-picker-preview-path">
                        {isFolder ? "📁 文件夹" : "📄 笔记 / 文件"} · {targetPath}
                    </div>
                </div>
            </div>

            {/* Color Swatches + Custom Color */}
            <div className="mb-picker-section">
                <div className="mb-picker-label">图标专属色彩（自动同步亮/暗色主题色盘）</div>
                <div className="mb-picker-color-row">
                    {ICON_COLOR_SWATCHES.map((sw) => {
                        const active = selectedColor === sw.id;
                        return (
                            <button
                                key={sw.id}
                                type="button"
                                title={sw.label}
                                className={`mb-picker-color-dot ${active ? "is-active" : ""}`}
                                style={{ backgroundColor: sw.cssColor }}
                                onClick={() => setSelectedColor(sw.id)}
                            />
                        );
                    })}
                    <label className="mb-picker-custom-hex" title="自选任意颜色">
                        <span>自选色</span>
                        <input
                            type="color"
                            value={selectedColor.startsWith("#") ? selectedColor : "#2b5aed"}
                            onChange={(e) => setSelectedColor(e.target.value)}
                        />
                    </label>
                </div>
            </div>

            {/* Search / Direct Emoji or Lucide Icon Input */}
            <div className="mb-picker-inputs-row">
                <input
                    type="text"
                    placeholder="🔍 搜索图标（如：工作、安全、代码...）"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ flex: 1 }}
                />
                <input
                    type="text"
                    placeholder="直接输入任意 Emoji 或 Lucide 名称"
                    value={selectedIcon}
                    onChange={(e) => setSelectedIcon(e.target.value)}
                    style={{ width: "210px" }}
                />
            </div>

            {/* Quick Emoji Strip */}
            <div className="mb-picker-section">
                <div className="mb-picker-label">精选常用 Emoji</div>
                <div className="mb-picker-emoji-row">
                    {QUICK_EMOJIS.map((em) => (
                        <button
                            key={em}
                            type="button"
                            className={`mb-picker-emoji-btn ${selectedIcon === em ? "is-active" : ""}`}
                            onClick={() => setSelectedIcon(em)}
                        >
                            {em}
                        </button>
                    ))}
                </div>
            </div>

            {/* Vector Icon Grid */}
            <div className="mb-picker-catalog-scroll">
                {filteredCategories.map((cat) => (
                    <div key={cat.category} className="mb-picker-cat-block">
                        <div className="mb-picker-label">{cat.category}</div>
                        <div className="mb-picker-icon-grid">
                            {cat.items.map((item) => {
                                const active = selectedIcon === item.icon;
                                return (
                                    <button
                                        key={item.icon}
                                        type="button"
                                        className={`mb-picker-icon-cell ${active ? "is-active" : ""}`}
                                        onClick={() => setSelectedIcon(item.icon)}
                                    >
                                        <LucidePreviewSpan
                                            icon={item.icon}
                                            cssColor={active ? previewCssColor : undefined}
                                            size={17}
                                        />
                                        <span>{item.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>

            {/* Footer Actions */}
            <div className="mb-picker-footer">
                <div>
                    {existingCustom && (
                        <button type="button" onClick={() => void handleResetAuto()}>
                            ↺ 恢复智能默认图标
                        </button>
                    )}
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                    <button type="button" onClick={onClose}>
                        取消
                    </button>
                    <button type="button" className="mod-cta" onClick={() => void handleSave()}>
                        保存应用
                    </button>
                </div>
            </div>
        </div>
    );
}

export class IconPickerModal extends Modal {
    private targetPath: string;
    private isFolder: boolean;
    private root: Root | null = null;

    constructor(app: App, targetPath: string, isFolder: boolean) {
        super(app);
        this.targetPath = targetPath;
        this.isFolder = isFolder;
    }

    public onOpen(): void {
        // Ensure iOS `is-native-sheet` child WebView document receives `--mb-h1..h6` theme variables
        const modalDoc = this.modalEl.ownerDocument || document;
        if (modalDoc !== document) {
            new StyleManager().applyToDocument(useBeautifierStore.getState().settings, modalDoc);
        }
        this.titleEl.setText("🎨 设置专属图标与配色");
        this.modalEl.addClass("mb-icon-picker-dialog");
        this.contentEl.empty();

        this.root = createRoot(this.contentEl);
        this.root.render(
            <IconPickerView
                targetPath={this.targetPath}
                isFolder={this.isFolder}
                onClose={() => this.close()}
            />
        );
    }

    public onClose(): void {
        this.root?.unmount();
        this.root = null;
        this.contentEl.empty();
    }
}
