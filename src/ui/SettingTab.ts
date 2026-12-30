import { App, Plugin, PluginSettingTab } from "obsidian";
import { createElement } from "react";
import { createRoot, Root } from "react-dom/client";

import SettingsView from "@/ui/SettingsView";

export class BeautifierSettingTab extends PluginSettingTab {
    private root: Root | null = null;

    public constructor(app: App, plugin: Plugin) {
        super(app, plugin);
    }

    public display(): void {
        const { containerEl } = this;
        containerEl.empty();
        this.root = createRoot(containerEl);
        this.root.render(createElement(SettingsView));
    }

    public hide(): void {
        if (this.root) {
            this.root.unmount();
            this.root = null;
        }
        this.containerEl.empty();
    }
}
