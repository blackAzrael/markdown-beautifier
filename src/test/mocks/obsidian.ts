export function setIcon(parent: HTMLElement, iconId: string): void {
    parent.innerHTML = `<svg class="svg-icon lucide-${iconId}" data-icon="${iconId}"></svg>`;
}

export class TAbstractFile {
    path = "";
    name = "";
}

export class TFile extends TAbstractFile {
    basename = "";
    extension = "md";
}

export class TFolder extends TAbstractFile {
    children: TAbstractFile[] = [];
}

export class MarkdownView {
    file: TFile | null = null;
    containerEl: HTMLElement = document.createElement("div");
    getViewData(): string {
        return "";
    }
}

export class Modal {
    app: any;
    containerEl: HTMLElement;
    modalEl: HTMLElement;
    titleEl: HTMLElement;
    contentEl: HTMLElement;

    constructor(app: any) {
        this.app = app;
        this.containerEl = document.createElement("div");
        this.modalEl = document.createElement("div");
        this.titleEl = document.createElement("div");
        this.contentEl = document.createElement("div");
        this.modalEl.appendChild(this.titleEl);
        this.modalEl.appendChild(this.contentEl);
        this.containerEl.appendChild(this.modalEl);
    }

    open(): void {
        this.onOpen();
    }

    close(): void {
        this.onClose();
    }

    onOpen(): void {}
    onClose(): void {}
}

export class Plugin {
    app: any;
    manifest: any;
    constructor(app?: any, manifest?: any) {
        this.app = app ?? {};
        this.manifest = manifest ?? {};
    }
    addSettingTab(): void {}
    addCommand(): void {}
    registerEditorExtension(): void {}
    registerMarkdownPostProcessor(): void {}
    registerEvent(): void {}
    async loadData(): Promise<any> {
        return {};
    }
    async saveData(): Promise<void> {}
}

export class PluginSettingTab {
    app: any;
    plugin: any;
    containerEl: HTMLElement;
    constructor(app: any, plugin: any) {
        this.app = app;
        this.plugin = plugin;
        this.containerEl = document.createElement("div");
    }
    display(): void {}
    hide(): void {}
}

export class Notice {
    message: string;
    constructor(message: string) {
        this.message = message;
    }
}
