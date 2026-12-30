import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { stdout } from "node:process";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const TARGET_DIR =
    process.env.OBSIDIAN_PLUGIN_DIR ||
    join(
        homedir(),
        "Library/Mobile Documents/iCloud~md~obsidian/Documents/我的笔记/.obsidian/plugins/markdown-beautifier"
    );

const FILES = ["manifest.json", "main.js", "styles.css"];

if (!existsSync(TARGET_DIR)) {
    mkdirSync(TARGET_DIR, { recursive: true });
}

for (const file of FILES) {
    const srcPath = join(PROJECT_ROOT, file);
    if (!existsSync(srcPath)) {
        throw new Error(`Missing build artifact: ${srcPath}. Run "pnpm build" first.`);
    }
    copyFileSync(srcPath, join(TARGET_DIR, file));
}

stdout.write(`Deployed ${FILES.join(", ")} -> ${TARGET_DIR}\n`);

const communityPluginsPath = resolve(TARGET_DIR, "../../community-plugins.json");
if (existsSync(communityPluginsPath)) {
    try {
        const list = JSON.parse(readFileSync(communityPluginsPath, "utf8"));
        if (Array.isArray(list) && list.includes("iconic")) {
            const nextList = list.filter((id) => id !== "iconic");
            writeFileSync(communityPluginsPath, `${JSON.stringify(nextList, null, 2)}\n`, "utf8");
            stdout.write(`Disabled "iconic" in ${communityPluginsPath}\n`);
        }
    } catch (err) {
        stdout.write(`Skipped community-plugins.json update: ${String(err)}\n`);
    }
}
