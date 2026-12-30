import { Plugin } from "obsidian";
import { create } from "zustand";

import { DEFAULT_BEAUTIFIER_SETTINGS, HEADING_PALETTE_PRESETS } from "@/data/presets";
import { BeautifierSettings, CustomFileIconRule, SixColors } from "@/data/types";

export interface BeautifierStoreState {
    plugin: Plugin | null;
    settings: BeautifierSettings;
    listeners: Set<(settings: BeautifierSettings) => void>;
    setPlugin: (plugin: Plugin) => void;
    initialize: () => Promise<void>;
    updateSettings: (patch: Partial<BeautifierSettings>) => Promise<void>;
    setCustomFileIcon: (path: string, rule: CustomFileIconRule | null) => Promise<void>;
    renameCustomFileIconPath: (oldPath: string, newPath: string) => Promise<void>;
    applyPalettePreset: (presetId: string) => Promise<void>;
    updateSingleHeadingColor: (
        mode: "light" | "dark",
        levelIndex: number,
        hexColor: string
    ) => Promise<void>;
    resetToDefaults: () => Promise<void>;
    onChange: (cb: (settings: BeautifierSettings) => void) => () => void;
}

export const useBeautifierStore = create<BeautifierStoreState>((set, get) => ({
    plugin: null,
    settings: { ...DEFAULT_BEAUTIFIER_SETTINGS },
    listeners: new Set(),

    setPlugin: (plugin: Plugin) => {
        set({ plugin });
    },

    initialize: async () => {
        const plugin = get().plugin;
        if (!plugin) return;
        const saved = (await plugin.loadData()) as Partial<BeautifierSettings> | null;
        const merged: BeautifierSettings = {
            ...DEFAULT_BEAUTIFIER_SETTINGS,
            ...(saved ?? {}),
            headingColorsLight: (saved?.headingColorsLight ?? [
                ...DEFAULT_BEAUTIFIER_SETTINGS.headingColorsLight,
            ]) as SixColors,
            headingColorsDark: (saved?.headingColorsDark ?? [
                ...DEFAULT_BEAUTIFIER_SETTINGS.headingColorsDark,
            ]) as SixColors,
            customFileIcons: { ...(saved?.customFileIcons ?? {}) },
        };
        set({ settings: merged });
        get().listeners.forEach((cb) => cb(merged));
    },

    updateSettings: async (patch: Partial<BeautifierSettings>) => {
        const next: BeautifierSettings = {
            ...get().settings,
            ...patch,
        };
        set({ settings: next });
        get().listeners.forEach((cb) => cb(next));
        const plugin = get().plugin;
        if (plugin) {
            await plugin.saveData(next);
        }
    },

    setCustomFileIcon: async (path: string, rule: CustomFileIconRule | null) => {
        const nextMap = { ...get().settings.customFileIcons };
        if (!rule || !rule.icon.trim()) {
            delete nextMap[path];
        } else {
            nextMap[path] = {
                icon: rule.icon.trim(),
                ...(rule.color ? { color: rule.color } : {}),
            };
        }
        await get().updateSettings({ customFileIcons: nextMap });
    },

    renameCustomFileIconPath: async (oldPath: string, newPath: string) => {
        const current = get().settings.customFileIcons;
        const prefix = `${oldPath}/`;
        let changed = false;
        const nextMap: Record<string, CustomFileIconRule> = {};

        for (const [key, val] of Object.entries(current)) {
            if (key === oldPath) {
                nextMap[newPath] = val;
                changed = true;
            } else if (key.startsWith(prefix)) {
                nextMap[`${newPath}/${key.slice(prefix.length)}`] = val;
                changed = true;
            } else {
                nextMap[key] = val;
            }
        }

        if (changed) {
            await get().updateSettings({ customFileIcons: nextMap });
        }
    },

    applyPalettePreset: async (presetId: string) => {
        const found = HEADING_PALETTE_PRESETS.find((p) => p.id === presetId);
        if (!found) return;
        await get().updateSettings({
            palettePreset: found.id,
            headingColorsLight: [...found.light],
            headingColorsDark: [...found.dark],
        });
    },

    updateSingleHeadingColor: async (
        mode: "light" | "dark",
        levelIndex: number,
        hexColor: string
    ) => {
        if (levelIndex < 0 || levelIndex > 5) return;
        if (mode === "light") {
            const nextLight = [...get().settings.headingColorsLight] as SixColors;
            nextLight[levelIndex] = hexColor;
            await get().updateSettings({
                palettePreset: "custom",
                headingColorsLight: nextLight,
            });
        } else {
            const nextDark = [...get().settings.headingColorsDark] as SixColors;
            nextDark[levelIndex] = hexColor;
            await get().updateSettings({
                palettePreset: "custom",
                headingColorsDark: nextDark,
            });
        }
    },

    resetToDefaults: async () => {
        const existingCustomIcons = get().settings.customFileIcons;
        const migrated = get().settings.migratedFromIconic;
        const fresh: BeautifierSettings = {
            ...DEFAULT_BEAUTIFIER_SETTINGS,
            headingColorsLight: [...DEFAULT_BEAUTIFIER_SETTINGS.headingColorsLight],
            headingColorsDark: [...DEFAULT_BEAUTIFIER_SETTINGS.headingColorsDark],
            customFileIcons: { ...existingCustomIcons },
            migratedFromIconic: migrated,
        };
        set({ settings: fresh });
        get().listeners.forEach((cb) => cb(fresh));
        const plugin = get().plugin;
        if (plugin) {
            await plugin.saveData(fresh);
        }
    },

    onChange: (cb) => {
        get().listeners.add(cb);
        return () => {
            get().listeners.delete(cb);
        };
    },
}));
