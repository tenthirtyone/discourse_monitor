import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

export interface Config {
  forumUrl: string;
  topicIds: number[];
  pollIntervalMs: number;
  screenshotDir: string;
  dbPath: string;
}

const CONFIG_PATH = resolve(process.cwd(), "config.json");

export function loadConfig(): Config {
  if (!existsSync(CONFIG_PATH)) {
    throw new Error(
      `config.json not found at ${CONFIG_PATH}. Create it with: { "forumUrl": "https://forum.example.com", "topicIds": [123], "pollIntervalMs": 300000 }`
    );
  }

  const raw = JSON.parse(readFileSync(CONFIG_PATH, "utf-8"));

  return {
    forumUrl: raw.forumUrl.replace(/\/+$/, ""),
    topicIds: raw.topicIds,
    pollIntervalMs: raw.pollIntervalMs ?? 300_000,
    screenshotDir: resolve(process.cwd(), raw.screenshotDir ?? "screenshots"),
    dbPath: resolve(process.cwd(), raw.dbPath ?? "monitor.db"),
  };
}
