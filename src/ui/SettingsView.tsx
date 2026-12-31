import { Notice } from "obsidian";
import { type ReactElement, useState } from "react";

import {
    FILE_ICON_MODE_LABELS,
    FONT_PRESET_LABELS,
    HEADING_PALETTE_PRESETS,
    HIGHLIGHT_PRESETS,
    PAPER_TEXTURE_LABELS,
} from "@/data/presets";
import { useBeautifierStore } from "@/data/store";
import { FileIconModeId, FontPresetId, HighlightPresetId, PaperTextureId } from "@/data/types";

const SAMPLE_HEADINGS = [
    { level: 1, numAll: "1. ", numH2: "", text: "一级标题 · 章节总览", size: "17px" },
    { level: 2, numAll: "1.1 ", numH2: "1. ", text: "二级标题 · 核心模块", size: "15.5px" },
    { level: 3, numAll: "1.1.1 ", numH2: "1.1 ", text: "三级标题 · 方案细节", size: "14.5px" },
    { level: 4, numAll: "1.1.1.1 ", numH2: "1.1.1 ", text: "四级标题 · 关键要点", size: "13.5px" },
    { level: 5, numAll: "1.1.1.1.1 ", numH2: "1.1.1.1 ", text: "五级标题 · 补充说明", size: "13px" },
    { level: 6, numAll: "1.1.1.1.1.1 ", numH2: "1.1.1.1.1 ", text: "六级标题 · 细微注解", size: "12.5px" },
];

export default function SettingsView(): ReactElement {
    const settings = useBeautifierStore((s) => s.settings);
    const updateSettings = useBeautifierStore((s) => s.updateSettings);
    const applyPalettePreset = useBeautifierStore((s) => s.applyPalettePreset);
    const updateSingleHeadingColor = useBeautifierStore((s) => s.updateSingleHeadingColor);
    const resetToDefaults = useBeautifierStore((s) => s.resetToDefaults);

    const isDarkNow =
        typeof document !== "undefined" && document.body.classList.contains("theme-dark");
    const [editingThemeMode, setEditingThemeMode] = useState<"light" | "dark">(
        isDarkNow ? "dark" : "light"
    );
    const [activeTab, setActiveTab] = useState<
        "personal" | "workspace" | "headings" | "markdown"
    >("personal");

    const activePalette =
        editingThemeMode === "dark" ? settings.headingColorsDark : settings.headingColorsLight;
    const activeHl = HIGHLIGHT_PRESETS[settings.highlightPreset] ?? HIGHLIGHT_PRESETS["warm-gold"];

    const toggleAllWorkspaceUi = (enableAll: boolean): void => {
        void updateSettings({
            uiFloatingWorkspace: enableAll,
            uiFloatingTabs: enableAll,
            uiFileExplorer: enableAll,
            uiFloatingStatusBar: enableAll,
            uiFrostedModals: enableAll,
            uiTypographyBreath: enableAll,
            uiActiveLineGlow: enableAll,
            uiPaperCanvas: enableAll,
            uiPropertiesCard: enableAll,
            enableFileIcons: enableAll,
            enableTabIcons: enableAll,
            enableTitleIcon: enableAll,
        });
        new Notice(enableAll ? "已开启全套界面颜值增强" : "已关闭界面外框改造（仅保留笔记内容美化）");
    };

    return (
        <div className="mb-settings-root">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                    <h2 style={{ margin: "0 0 4px 0" }}>
                        Markdown Beautifier v0.4.1（个人专属高颜值工作室）
                    </h2>
                    <div className="mb-row-desc">
                        集炫彩排版、原生智能多彩文件图标、手账信纸、极光氛围与仪式感挂件于一体，零第三方图标插件依赖。
                    </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <label
                        style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 600 }}
                    >
                        <span>总开关</span>
                        <input
                            type="checkbox"
                            checked={settings.enabled}
                            onChange={(e) => void updateSettings({ enabled: e.target.checked })}
                        />
                    </label>
                    <button
                        type="button"
                        className="mod-warning"
                        onClick={() => {
                            void resetToDefaults();
                            new Notice("已恢复全部默认美化配置");
                        }}
                    >
                        恢复默认
                    </button>
                </div>
            </div>

            {/* Top Navigation Tabs */}
            <div className="mb-tabs-bar" style={{ flexWrap: "wrap" }}>
                <button
                    type="button"
                    className={`mb-tab-pill ${activeTab === "personal" ? "is-active" : ""}`}
                    onClick={() => setActiveTab("personal")}
                >
                    ✨ 专属个性与仪式感
                </button>
                <button
                    type="button"
                    className={`mb-tab-pill ${activeTab === "workspace" ? "is-active" : ""}`}
                    onClick={() => setActiveTab("workspace")}
                >
                    🪟 工作区与界面颜值
                </button>
                <button
                    type="button"
                    className={`mb-tab-pill ${activeTab === "headings" ? "is-active" : ""}`}
                    onClick={() => setActiveTab("headings")}
                >
                    🎨 标题配色与装饰
                </button>
                <button
                    type="button"
                    className={`mb-tab-pill ${activeTab === "markdown" ? "is-active" : ""}`}
                    onClick={() => setActiveTab("markdown")}
                >
                    ✍️ 正文、标签与组件
                </button>
            </div>

            {/* ==================== TAB 1: PERSONAL STUDIO & ATMOSPHERE ==================== */}
            {activeTab === "personal" && (
                <>
                    <div className="mb-section-card">
                        <h3 className="mb-section-title">空白新标签页（Cmd+T）专属个性化主页</h3>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">启用新标签页渐变大时钟与动态问候主页</div>
                                <div className="mb-row-desc">
                                    按 Cmd+T 新建空白标签页时展示渐变时钟、年度进度、早午晚动态问候与你的专属座右铭
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.enablePersonalHome}
                                onChange={(e) =>
                                    void updateSettings({ enablePersonalHome: e.target.checked })
                                }
                            />
                        </div>

                        {settings.enablePersonalHome && (
                            <>
                                <div className="mb-row">
                                    <div className="mb-row-info">
                                        <div className="mb-row-title">你的专属称呼 / 昵称</div>
                                        <div className="mb-row-desc">
                                            例如填写名字后，新标签页会显示「早安，你的名字 ☀️」
                                        </div>
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="留空则显示通用问候"
                                        value={settings.userNickname}
                                        style={{ width: "200px" }}
                                        onChange={(e) =>
                                            void updateSettings({ userNickname: e.target.value })
                                        }
                                    />
                                </div>

                                <div className="mb-row">
                                    <div className="mb-row-info">
                                        <div className="mb-row-title">个人座右铭 / 每日一言签名</div>
                                        <div className="mb-row-desc">
                                            展示在时钟问候语下方的柔和磨砂引言卡片中
                                        </div>
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="输入一句你喜欢的话..."
                                        value={settings.personalMotto}
                                        style={{ width: "290px" }}
                                        onChange={(e) =>
                                            void updateSettings({ personalMotto: e.target.value })
                                        }
                                    />
                                </div>
                            </>
                        )}
                    </div>

                    <div className="mb-section-card">
                        <h3 className="mb-section-title">极光光晕、手账信纸底纹与字体气质</h3>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">弥散极光氛围光晕（Arc / Linear 风格）</div>
                                <div className="mb-row-desc">
                                    在工作区边角铺设一层跟随当前主题色盘的柔和渐变微光（当前强度：{settings.auroraIntensity}%）
                                </div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                {settings.ambientAuroraGlow && (
                                    <input
                                        type="range"
                                        min={4}
                                        max={24}
                                        step={1}
                                        value={settings.auroraIntensity}
                                        onChange={(e) =>
                                            void updateSettings({
                                                auroraIntensity: Number(e.target.value),
                                            })
                                        }
                                    />
                                )}
                                <input
                                    type="checkbox"
                                    checked={settings.ambientAuroraGlow}
                                    onChange={(e) =>
                                        void updateSettings({
                                            ambientAuroraGlow: e.target.checked,
                                        })
                                    }
                                />
                            </div>
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">编辑区信纸手账底纹</div>
                                <div className="mb-row-desc">
                                    为笔记纸张切换 Moleskine 手账点阵、设计师细方格或经典横线肌理
                                </div>
                            </div>
                            <select
                                value={settings.paperTexture}
                                onChange={(e) =>
                                    void updateSettings({
                                        paperTexture: e.target.value as PaperTextureId,
                                    })
                                }
                            >
                                {Object.entries(PAPER_TEXTURE_LABELS).map(([key, label]) => (
                                    <option key={key} value={key}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">正文字体气质预设</div>
                                <div className="mb-row-desc">
                                    一键切换现代无衬线、杂志书卷宋体或人文楷体（代码块保持等宽字体不受影响）
                                </div>
                            </div>
                            <select
                                value={settings.fontPreset}
                                onChange={(e) =>
                                    void updateSettings({
                                        fontPreset: e.target.value as FontPresetId,
                                    })
                                }
                            >
                                {Object.entries(FONT_PRESET_LABELS).map(([key, label]) => (
                                    <option key={key} value={key}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {settings.fontPreset === "custom" && (
                            <div className="mb-row">
                                <div className="mb-row-info">
                                    <div className="mb-row-title">自定义本机字体名称</div>
                                    <div className="mb-row-desc">
                                        可填入多个已安装字体，用英文逗号分隔，如：LXGW WenKai, PingFang SC
                                    </div>
                                </div>
                                <input
                                    type="text"
                                    placeholder="例如: LXGW WenKai, PingFang SC"
                                    value={settings.customFontFamily}
                                    style={{ width: "250px" }}
                                    onChange={(e) =>
                                        void updateSettings({ customFontFamily: e.target.value })
                                    }
                                />
                            </div>
                        )}

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">笔记切换丝滑渐入微动效</div>
                                <div className="mb-row-desc">
                                    切换不同笔记页面时呈现轻盈自然的 190ms 呼吸上浮过渡
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.pageTransitionAnim}
                                onChange={(e) =>
                                    void updateSettings({
                                        pageTransitionAnim: e.target.checked,
                                    })
                                }
                            />
                        </div>
                    </div>

                    <div className="mb-section-card">
                        <h3 className="mb-section-title">阅读仪式感挂件与沉浸心流</h3>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">
                                    笔记标题下方「杂志风阅读信息条」
                                </div>
                                <div className="mb-row-desc">
                                    实时展示本篇字数、预计阅读分钟数、章节数与待办进度，并附带「🎯 专注模式」快捷开关（纯视觉挂载，不写入文件）
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.enableReadingMetaBar}
                                onChange={(e) =>
                                    void updateSettings({
                                        enableReadingMetaBar: e.target.checked,
                                    })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">专注打字机聚光灯模式</div>
                                <div className="mb-row-desc">
                                    打字时柔和淡化非当前光标所在行，让你完全沉浸在当前句子中（也可点击笔记顶部的「🎯 专注模式」胶囊随时一键开关）
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.enableFocusDimming}
                                onChange={(e) =>
                                    void updateSettings({
                                        enableFocusDimming: e.target.checked,
                                    })
                                }
                            />
                        </div>
                    </div>
                </>
            )}

            {/* ==================== TAB 2: WORKSPACE & UI ==================== */}
            {activeTab === "workspace" && (
                <>
                    <div className="mb-section-card">
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                            }}
                        >
                            <h3 className="mb-section-title">软件外框、毛玻璃与导航颜值</h3>
                            <div style={{ display: "flex", gap: "6px" }}>
                                <button
                                    type="button"
                                    className="mod-cta"
                                    onClick={() => toggleAllWorkspaceUi(true)}
                                >
                                    一键全开界面美化
                                </button>
                                <button
                                    type="button"
                                    onClick={() => toggleAllWorkspaceUi(false)}
                                >
                                    仅保留正文美化
                                </button>
                            </div>
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">
                                    悬浮卡片岛屿工作区（Arc / Craft 悬浮布局）
                                </div>
                                <div className="mb-row-desc">
                                    将左侧边栏、主编辑区、右侧面板化作带柔和微阴影的独立圆角悬浮卡片，隐去生硬分割线
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.uiFloatingWorkspace}
                                onChange={(e) =>
                                    void updateSettings({ uiFloatingWorkspace: e.target.checked })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">现代悬浮胶囊标签页（Safari / Arc 风格）</div>
                                <div className="mb-row-desc">
                                    去除传统浏览器反向弯角，当前激活标签呈圆角高光悬浮卡片并跟随主标题主题色点缀
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.uiFloatingTabs}
                                onChange={(e) =>
                                    void updateSettings({ uiFloatingTabs: e.target.checked })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">
                                    文件树圆角胶囊高亮 + 多级目录彩虹引导线
                                </div>
                                <div className="mb-row-desc">
                                    左侧文件夹与笔记列表采用渐变胶囊选中态，多级子目录带同色系彩色引导竖线
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.uiFileExplorer}
                                onChange={(e) =>
                                    void updateSettings({ uiFileExplorer: e.target.checked })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">右下角毛玻璃悬浮胶囊状态栏</div>
                                <div className="mb-row-desc">
                                    告别横跨底部的死板灰条，收纳为右下角半透明磨砂小胶囊，释放底部写作视野，悬停自动浮现
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.uiFloatingStatusBar}
                                onChange={(e) =>
                                    void updateSettings({ uiFloatingStatusBar: e.target.checked })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">
                                    Spotlight 毛玻璃弹窗、命令面板与超细胶囊滚动条
                                </div>
                                <div className="mb-row-desc">
                                    为 Cmd+P 命令面板、设置弹窗、右键菜单与斜杠菜单赋予细腻背景模糊，并将粗滚动条替换为 6px 半隐细条
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.uiFrostedModals}
                                onChange={(e) =>
                                    void updateSettings({ uiFrostedModals: e.target.checked })
                                }
                            />
                        </div>
                    </div>

                    <div className="mb-section-card">
                        <h3 className="mb-section-title">
                            原生智能文件与文件夹图标系统（内置替代第三方图标插件）
                        </h3>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">
                                    启用左侧文件树多彩语义矢量图标 + 右键自定义图标/Emoji
                                </div>
                                <div className="mb-row-desc">
                                    按目录/笔记名智能匹配公文包、代码、巡检盾牌、日历、清单等精致图标；在任意文件夹或文件上右键点击「🎨 设置专属图标与配色」即可单独定制
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.enableFileIcons}
                                onChange={(e) =>
                                    void updateSettings({ enableFileIcons: e.target.checked })
                                }
                            />
                        </div>

                        {settings.enableFileIcons && (
                            <>
                                <div className="mb-row">
                                    <div className="mb-row-info">
                                        <div className="mb-row-title">默认图标配色与匹配风格</div>
                                        <div className="mb-row-desc">
                                            图标色彩会自动跟随你当前所选的 H1~H6 亮/暗色六色主题色盘
                                        </div>
                                    </div>
                                    <select
                                        value={settings.fileIconMode}
                                        onChange={(e) =>
                                            void updateSettings({
                                                fileIconMode: e.target.value as FileIconModeId,
                                            })
                                        }
                                    >
                                        {Object.entries(FILE_ICON_MODE_LABELS).map(
                                            ([key, label]) => (
                                                <option key={key} value={key}>
                                                    {label}
                                                </option>
                                            )
                                        )}
                                    </select>
                                </div>

                                <div className="mb-row">
                                    <div className="mb-row-info">
                                        <div className="mb-row-title">
                                            同步图标至顶部已打开的笔记标签页（Tabs）
                                        </div>
                                        <div className="mb-row-desc">
                                            在顶部悬浮胶囊标签页左侧展示该笔记对应的彩色图标，多标签切换一眼定位
                                        </div>
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={settings.enableTabIcons}
                                        onChange={(e) =>
                                            void updateSettings({
                                                enableTabIcons: e.target.checked,
                                            })
                                        }
                                    />
                                </div>

                                <div className="mb-row">
                                    <div className="mb-row-info">
                                        <div className="mb-row-title">
                                            同步图标至笔记顶部大标题左侧（点击图标可直接换图改色）
                                        </div>
                                        <div className="mb-row-desc">
                                            采用零包裹层悬浮锚点渲染在主标题左侧，绝不破坏排版或阅读统计栏
                                        </div>
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={settings.enableTitleIcon}
                                        onChange={(e) =>
                                            void updateSettings({
                                                enableTitleIcon: e.target.checked,
                                            })
                                        }
                                    />
                                </div>

                                <div className="mb-row">
                                    <div className="mb-row-info">
                                        <div className="mb-row-title">
                                            已单独定制的专属文件/文件夹图标（共{" "}
                                            {Object.keys(settings.customFileIcons).length} 项）
                                        </div>
                                        <div className="mb-row-desc">
                                            重命名或移动文件时专属图标会自动跟随路径更新
                                        </div>
                                    </div>
                                    {Object.keys(settings.customFileIcons).length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                void updateSettings({ customFileIcons: {} });
                                                new Notice("已清空所有手动定制图标，全部恢复智能语义匹配");
                                            }}
                                        >
                                            清空手动定制
                                        </button>
                                    )}
                                </div>
                            </>
                        )}
                    </div>

                    <div className="mb-section-card">
                        <h3 className="mb-section-title">中间写作画布与沉浸呼吸感</h3>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">信纸卡片式文档画布（Paper Sheet 模式）</div>
                                <div className="mb-row-desc">
                                    让中间编辑区像一张带微阴影的圆角纯净信纸铺在柔和底布上；关闭后则为通透全宽岛屿画布
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.uiPaperCanvas}
                                onChange={(e) =>
                                    void updateSettings({ uiPaperCanvas: e.target.checked })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">
                                    黄金排版呼吸感优化（1.76 行高 + 笔记主标题精致底线）
                                </div>
                                <div className="mb-row-desc">
                                    优化中文阅读最舒适的行距与段距，并美化顶部笔记大标题（Inline Title）
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.uiTypographyBreath}
                                onChange={(e) =>
                                    void updateSettings({ uiTypographyBreath: e.target.checked })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">当前光标行微光聚焦</div>
                                <div className="mb-row-desc">
                                    正在编辑的当前正文行带有极淡的柔和主题微光底色，长文写作一眼定位光标
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.uiActiveLineGlow}
                                onChange={(e) =>
                                    void updateSettings({ uiActiveLineGlow: e.target.checked })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">顶部文档属性区（Properties）圆角微卡片</div>
                                <div className="mb-row-desc">
                                    将笔记顶部的属性区收纳进柔和圆角微卡片中（完美兼容 Pretty Properties 插件）
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.uiPropertiesCard}
                                onChange={(e) =>
                                    void updateSettings({ uiPropertiesCard: e.target.checked })
                                }
                            />
                        </div>
                    </div>
                </>
            )}

            {/* ==================== TAB 3: HEADINGS & PALETTE ==================== */}
            {activeTab === "headings" && (
                <>
                    <div className="mb-preview-card">
                        <div className="mb-preview-header">
                            <span>
                                ✨ 实时效果预览（
                                {editingThemeMode === "dark" ? "暗色模式配色" : "亮色模式配色"}）
                            </span>
                            <span>所见即所得</span>
                        </div>

                        <div className="mb-preview-headings">
                            {SAMPLE_HEADINGS.map((h, idx) => {
                                const color = settings.enableColorfulHeadings
                                    ? activePalette[idx]
                                    : "var(--text-normal)";
                                const numPrefix = settings.headingAutoNumber
                                    ? settings.headingNumberStartAtH2
                                        ? h.numH2
                                        : h.numAll
                                    : "";
                                return (
                                    <div
                                        key={h.level}
                                        className="mb-preview-h-item"
                                        style={{
                                            color,
                                            fontSize: h.size,
                                            backgroundColor: settings.headingSoftBackground
                                                ? `color-mix(in srgb, ${color} ${settings.headingBgOpacity}%, transparent)`
                                                : "transparent",
                                            borderLeft: settings.headingLeftBar
                                                ? `4px solid ${color}`
                                                : "none",
                                            borderBottom:
                                                settings.headingBottomBorder && h.level <= 2
                                                    ? `1.5px solid color-mix(in srgb, ${color} 32%, transparent)`
                                                    : "none",
                                            padding:
                                                settings.headingSoftBackground ||
                                                settings.headingLeftBar
                                                    ? "4px 10px"
                                                    : "2px 0",
                                            borderRadius: settings.headingSoftBackground
                                                ? "7px"
                                                : "2px",
                                        }}
                                    >
                                        <span style={{ flex: 1 }}>
                                            {numPrefix && (
                                                <span style={{ opacity: 0.82 }}>{numPrefix}</span>
                                            )}
                                            {h.text}
                                        </span>
                                        {settings.headingLevelBadge && (
                                            <span
                                                style={{
                                                    fontSize: "10px",
                                                    padding: "1px 6px",
                                                    borderRadius: "999px",
                                                    fontFamily: "var(--font-monospace)",
                                                    border: `1px solid color-mix(in srgb, ${color} 30%, transparent)`,
                                                    backgroundColor: `color-mix(in srgb, ${color} 14%, transparent)`,
                                                }}
                                            >
                                                H{h.level}
                                            </span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="mb-section-card">
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                            }}
                        >
                            <h3 className="mb-section-title">H1 ~ H6 六级标题配色方案</h3>
                            <div style={{ display: "flex", gap: "6px" }}>
                                <button
                                    type="button"
                                    className={editingThemeMode === "light" ? "mod-cta" : ""}
                                    onClick={() => setEditingThemeMode("light")}
                                >
                                    ☀️ 亮色主题色值
                                </button>
                                <button
                                    type="button"
                                    className={editingThemeMode === "dark" ? "mod-cta" : ""}
                                    onClick={() => setEditingThemeMode("dark")}
                                >
                                    🌙 暗色主题色值
                                </button>
                            </div>
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">启用 H1 ~ H6 分级独立颜色</div>
                                <div className="mb-row-desc">让每一级标题拥有专属识别色</div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.enableColorfulHeadings}
                                onChange={(e) =>
                                    void updateSettings({
                                        enableColorfulHeadings: e.target.checked,
                                    })
                                }
                            />
                        </div>

                        <div className="mb-preset-grid">
                            {HEADING_PALETTE_PRESETS.map((preset) => {
                                const colors =
                                    editingThemeMode === "dark" ? preset.dark : preset.light;
                                const isSelected = settings.palettePreset === preset.id;
                                return (
                                    <div
                                        key={preset.id}
                                        role="button"
                                        tabIndex={0}
                                        className={`mb-preset-btn ${isSelected ? "is-active" : ""}`}
                                        onClick={() => void applyPalettePreset(preset.id)}
                                    >
                                        <div
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "space-between",
                                            }}
                                        >
                                            <span className="mb-preset-name">{preset.name}</span>
                                            <div className="mb-swatch-row">
                                                {colors.map((c, i) => (
                                                    <span
                                                        key={i}
                                                        className="mb-swatch-dot"
                                                        style={{ backgroundColor: c }}
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                        <div className="mb-preset-desc">{preset.description}</div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="mb-row-desc" style={{ marginTop: "4px" }}>
                            点击下方色块可针对每一级标题单独微调颜色：
                        </div>
                        <div className="mb-color-pickers-grid">
                            {activePalette.map((hex, idx) => (
                                <div key={idx} className="mb-color-cell">
                                    <span style={{ color: hex }}>H{idx + 1} 标题颜色</span>
                                    <input
                                        type="color"
                                        value={hex}
                                        onChange={(e) =>
                                            void updateSingleHeadingColor(
                                                editingThemeMode,
                                                idx,
                                                e.target.value
                                            )
                                        }
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="mb-section-card">
                        <h3 className="mb-section-title">标题视觉装饰与自动章节编号</h3>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">左侧彩色小竖条指示器</div>
                                <div className="mb-row-desc">在标题左侧绘制与当前标题同色的圆润竖线</div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.headingLeftBar}
                                onChange={(e) =>
                                    void updateSettings({ headingLeftBar: e.target.checked })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">右侧 H1 ~ H6 迷你胶囊角标</div>
                                <div className="mb-row-desc">
                                    在标题末尾显示精致的 H1~H6 层级徽章，一眼识别标题级别
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.headingLevelBadge}
                                onChange={(e) =>
                                    void updateSettings({ headingLevelBadge: e.target.checked })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">H1 / H2 底部柔和分割细线</div>
                                <div className="mb-row-desc">为一级与二级标题添加半透明同色系章节底线</div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.headingBottomBorder}
                                onChange={(e) =>
                                    void updateSettings({ headingBottomBorder: e.target.checked })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">标题柔和背景色块衬底</div>
                                <div className="mb-row-desc">
                                    使用同色系浅底通栏衬托标题（当前浓淡：{settings.headingBgOpacity}%）
                                </div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                {settings.headingSoftBackground && (
                                    <input
                                        type="range"
                                        min={4}
                                        max={22}
                                        step={1}
                                        value={settings.headingBgOpacity}
                                        onChange={(e) =>
                                            void updateSettings({
                                                headingBgOpacity: Number(e.target.value),
                                            })
                                        }
                                    />
                                )}
                                <input
                                    type="checkbox"
                                    checked={settings.headingSoftBackground}
                                    onChange={(e) =>
                                        void updateSettings({
                                            headingSoftBackground: e.target.checked,
                                        })
                                    }
                                />
                            </div>
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">
                                    纯视觉自动章节编号（1. / 1.1 / 1.1.1）
                                </div>
                                <div className="mb-row-desc">
                                    自动跳过 YAML 属性区与代码块内的 # 注释，仅视觉渲染编号，不改动源文件
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.headingAutoNumber}
                                onChange={(e) =>
                                    void updateSettings({ headingAutoNumber: e.target.checked })
                                }
                            />
                        </div>

                        {settings.headingAutoNumber && (
                            <div className="mb-row">
                                <div className="mb-row-info">
                                    <div className="mb-row-title">
                                        H1 作为文章主标题不编号，从 H2 开始计 1.
                                    </div>
                                    <div className="mb-row-desc">
                                        适合每篇笔记顶部只有一个 H1 大标题、正文小节从 H2 起步的排版习惯
                                    </div>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={settings.headingNumberStartAtH2}
                                    onChange={(e) =>
                                        void updateSettings({
                                            headingNumberStartAtH2: e.target.checked,
                                        })
                                    }
                                />
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* ==================== TAB 4: MARKDOWN, TAGS & CALLOUTS ==================== */}
            {activeTab === "markdown" && (
                <>
                    <div className="mb-section-card">
                        <h3 className="mb-section-title">标签胶囊、双链微动效与设计师高亮块</h3>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">
                                    智能多色胶囊标签（#标签 自动哈希分色）
                                </div>
                                <div className="mb-row-desc">
                                    将 #标签 渲染为精致圆润胶囊，并按标签名自动匹配莫兰迪六色，同名标签在全库保持同一专属配色
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.enableColorfulTags}
                                onChange={(e) =>
                                    void updateSettings({
                                        enableColorfulTags: e.target.checked,
                                    })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">
                                    双链（[[链接]]）与网页链接丝滑延展微动效
                                </div>
                                <div className="mb-row-desc">
                                    柔和微光圆角底色搭配鼠标悬停从左至右丝滑舒展的动态下划线，告别生硬下划线
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.enableAnimatedLinks}
                                onChange={(e) =>
                                    void updateSettings({
                                        enableAnimatedLinks: e.target.checked,
                                    })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">
                                    设计师级渐变高亮块（Callout 提示卡片精修）
                                </div>
                                <div className="mb-row-desc">
                                    为所有 Callout 赋予 135° 柔和双层微渐变、圆角图标底托与细腻色彩弥散阴影
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.enableDesignerCallouts}
                                onChange={(e) =>
                                    void updateSettings({
                                        enableDesignerCallouts: e.target.checked,
                                    })
                                }
                            />
                        </div>
                    </div>

                    <div className="mb-section-card">
                        <h3 className="mb-section-title">行内排版美化（代码、高亮、加粗与斜体）</h3>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">精致胶囊行内代码（`code`）</div>
                                <div className="mb-row-desc">圆角半透明底色 + 细腻描边与专属文字色</div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <input
                                    type="color"
                                    value={
                                        editingThemeMode === "dark"
                                            ? settings.inlineCodeColorDark
                                            : settings.inlineCodeColorLight
                                    }
                                    onChange={(e) =>
                                        void updateSettings(
                                            editingThemeMode === "dark"
                                                ? { inlineCodeColorDark: e.target.value }
                                                : { inlineCodeColorLight: e.target.value }
                                        )
                                    }
                                />
                                <input
                                    type="checkbox"
                                    checked={settings.enableInlineCodeStyle}
                                    onChange={(e) =>
                                        void updateSettings({
                                            enableInlineCodeStyle: e.target.checked,
                                        })
                                    }
                                />
                            </div>
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">圆角马克笔渐变高亮（==文字==）</div>
                                <div className="mb-row-desc">支持 4 种柔和荧光笔色调</div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <select
                                    value={settings.highlightPreset}
                                    onChange={(e) =>
                                        void updateSettings({
                                            highlightPreset: e.target.value as HighlightPresetId,
                                        })
                                    }
                                >
                                    {Object.entries(HIGHLIGHT_PRESETS).map(([key, item]) => (
                                        <option key={key} value={key}>
                                            {item.label}
                                        </option>
                                    ))}
                                </select>
                                <input
                                    type="checkbox"
                                    checked={settings.enableHighlightStyle}
                                    onChange={(e) =>
                                        void updateSettings({
                                            enableHighlightStyle: e.target.checked,
                                        })
                                    }
                                />
                            </div>
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">加粗文字（**文字**）专属强调色</div>
                                <div className="mb-row-desc">让段落中的核心加粗词在长文中更醒目</div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <input
                                    type="color"
                                    value={
                                        editingThemeMode === "dark"
                                            ? settings.boldColorDark
                                            : settings.boldColorLight
                                    }
                                    onChange={(e) =>
                                        void updateSettings(
                                            editingThemeMode === "dark"
                                                ? { boldColorDark: e.target.value }
                                                : { boldColorLight: e.target.value }
                                        )
                                    }
                                />
                                <input
                                    type="checkbox"
                                    checked={settings.enableBoldAccent}
                                    onChange={(e) =>
                                        void updateSettings({
                                            enableBoldAccent: e.target.checked,
                                        })
                                    }
                                />
                            </div>
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">斜体文字（*文字*）专属强调色</div>
                                <div className="mb-row-desc">区分旁白、批注与外文术语</div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <input
                                    type="color"
                                    value={
                                        editingThemeMode === "dark"
                                            ? settings.italicColorDark
                                            : settings.italicColorLight
                                    }
                                    onChange={(e) =>
                                        void updateSettings(
                                            editingThemeMode === "dark"
                                                ? { italicColorDark: e.target.value }
                                                : { italicColorLight: e.target.value }
                                        )
                                    }
                                />
                                <input
                                    type="checkbox"
                                    checked={settings.enableItalicAccent}
                                    onChange={(e) =>
                                        void updateSettings({
                                            enableItalicAccent: e.target.checked,
                                        })
                                    }
                                />
                            </div>
                        </div>
                    </div>

                    <div className="mb-section-card">
                        <h3 className="mb-section-title">列表大纲、表格、代码块与卡片布局</h3>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">多级列表彩虹缩进引导竖线</div>
                                <div className="mb-row-desc">
                                    列表与大纲的多级缩进线自动循环跟随六级主题色
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.enableRainbowIndent}
                                onChange={(e) =>
                                    void updateSettings({ enableRainbowIndent: e.target.checked })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">圆角弹性待办复选框与完成态淡化</div>
                                <div className="mb-row-desc">
                                    美化任务勾选框圆角过渡动画，自动淡化已完成任务行
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.enablePrettyCheckbox}
                                onChange={(e) =>
                                    void updateSettings({
                                        enablePrettyCheckbox: e.target.checked,
                                    })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">圆角斑马纹现代表格</div>
                                <div className="mb-row-desc">
                                    为表格添加外框圆角微阴影、主题色表头、奇偶斑马纹与悬停高亮行
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.enableModernTable}
                                onChange={(e) =>
                                    void updateSettings({ enableModernTable: e.target.checked })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">
                                    代码块仿 macOS 三色圆点顶栏与边框优化
                                </div>
                                <div className="mb-row-desc">
                                    在实时预览与阅读视图代码块左上角渲染红/黄/绿窗口圆点与精致卡片圆角
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.enableMacCodeBlock}
                                onChange={(e) =>
                                    void updateSettings({ enableMacCodeBlock: e.target.checked })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">卡片式圆角引用块（&gt; Quote）</div>
                                <div className="mb-row-desc">柔和卡片底色搭配左侧圆润主题色竖条</div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.enableCardBlockquote}
                                onChange={(e) =>
                                    void updateSettings({
                                        enableCardBlockquote: e.target.checked,
                                    })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">渐变水平分割线（---）</div>
                                <div className="mb-row-desc">两端自然渐隐的三色柔和渐变分隔细线</div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.enableGradientDivider}
                                onChange={(e) =>
                                    void updateSettings({
                                        enableGradientDivider: e.target.checked,
                                    })
                                }
                            />
                        </div>

                        <div className="mb-row">
                            <div className="mb-row-info">
                                <div className="mb-row-title">图片圆角微阴影与自动居中</div>
                                <div className="mb-row-desc">
                                    为笔记内嵌图片赋予精致圆角阴影并默认居中排版
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings.enableImagePolish}
                                onChange={(e) =>
                                    void updateSettings({ enableImagePolish: e.target.checked })
                                }
                            />
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
