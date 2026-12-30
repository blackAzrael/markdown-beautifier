import { App } from "obsidian";

import { useBeautifierStore } from "@/data/store";

const WEEKDAYS = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];

export function buildGreetingInfo(
    now: Date,
    nickname: string
): {
    timeText: string;
    dateMetaText: string;
    greetingText: string;
} {
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const timeText = `${hh}:${mm}`;

    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const weekday = WEEKDAYS[now.getDay()];

    const startOfYear = new Date(year, 0, 1).getTime();
    const endOfYear = new Date(year + 1, 0, 1).getTime();
    const yearPct = Math.min(
        100,
        Math.max(1, Math.round(((now.getTime() - startOfYear) / (endOfYear - startOfYear)) * 100))
    );
    const dateMetaText = `${year}年${month}月${day}日 · ${weekday} · 年度已走过 ${yearPct}%`;

    const hourFloat = now.getHours() + now.getMinutes() / 60;
    const cleanName = nickname.trim();
    const suffix = cleanName ? `，${cleanName}` : "";

    let greetingText: string;
    if (hourFloat >= 5 && hourFloat < 11.5) {
        greetingText = `早安${suffix} ☀️ 开启灵感满满的一天`;
    } else if (hourFloat >= 11.5 && hourFloat < 14) {
        greetingText = `午安${suffix} ☕ 稍作小憩，保持从容`;
    } else if (hourFloat >= 14 && hourFloat < 18.5) {
        greetingText = `下午好${suffix} 🌿 沉浸专注，稳步推进`;
    } else if (hourFloat >= 18.5 && hourFloat < 23.5) {
        greetingText = `晚上好${suffix} 🌙 沉淀今日的思考与收获`;
    } else {
        greetingText = `夜深了${suffix} ✨ 记录完这一刻就早点休息吧`;
    }

    return { timeText, dateMetaText, greetingText };
}

export class PersonalHomeManager {
    private app: App;
    private timerId: number | null = null;

    constructor(app: App) {
        this.app = app;
    }

    public start(): void {
        this.refreshAllEmptyLeaves();
        if (this.timerId === null && typeof window !== "undefined") {
            this.timerId = window.setInterval(() => {
                this.refreshAllEmptyLeaves();
            }, 15000);
        }
    }

    public refreshAllEmptyLeaves(): void {
        const { settings } = useBeautifierStore.getState();
        const shouldShow = settings.enabled && settings.enablePersonalHome;

        const emptyLeaves = document.querySelectorAll<HTMLElement>(
            '.workspace-leaf-content[data-type="empty"] .empty-state-container'
        );

        emptyLeaves.forEach((container) => {
            const existing = container.querySelector<HTMLElement>(".mb-personal-hero");
            if (!shouldShow) {
                existing?.remove();
                container.classList.remove("mb-has-personal-hero");
                return;
            }

            container.classList.add("mb-has-personal-hero");
            const hero = existing ?? this.createHeroElement(container);
            this.populateHero(hero, settings.userNickname, settings.personalMotto);
        });
    }

    private createHeroElement(container: HTMLElement): HTMLElement {
        const hero = document.createElement("div");
        hero.className = "mb-personal-hero";
        hero.innerHTML = `
            <div class="mb-hero-clock"></div>
            <div class="mb-hero-date-pill"></div>
            <div class="mb-hero-greeting"></div>
            <div class="mb-hero-motto"></div>
        `;
        container.prepend(hero);
        return hero;
    }

    private populateHero(hero: HTMLElement, nickname: string, motto: string): void {
        const { timeText, dateMetaText, greetingText } = buildGreetingInfo(new Date(), nickname);

        const clockEl = hero.querySelector<HTMLElement>(".mb-hero-clock");
        const dateEl = hero.querySelector<HTMLElement>(".mb-hero-date-pill");
        const greetEl = hero.querySelector<HTMLElement>(".mb-hero-greeting");
        const mottoEl = hero.querySelector<HTMLElement>(".mb-hero-motto");

        if (clockEl && clockEl.textContent !== timeText) clockEl.textContent = timeText;
        if (dateEl && dateEl.textContent !== dateMetaText) dateEl.textContent = dateMetaText;
        if (greetEl && greetEl.textContent !== greetingText) greetEl.textContent = greetingText;

        if (mottoEl) {
            const cleanMotto = motto.trim();
            if (cleanMotto) {
                mottoEl.style.display = "";
                const formatted = `“ ${cleanMotto} ”`;
                if (mottoEl.textContent !== formatted) mottoEl.textContent = formatted;
            } else {
                mottoEl.style.display = "none";
            }
        }
    }

    public destroy(): void {
        if (this.timerId !== null && typeof window !== "undefined") {
            window.clearInterval(this.timerId);
            this.timerId = null;
        }
        document.querySelectorAll(".mb-personal-hero").forEach((el) => el.remove());
        document
            .querySelectorAll(".mb-has-personal-hero")
            .forEach((el) => el.classList.remove("mb-has-personal-hero"));
    }
}
