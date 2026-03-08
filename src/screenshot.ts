import { chromium, type Browser } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

let browser: Browser | null = null;

export async function initBrowser() {
  if (!browser) {
    browser = await chromium.launch({ headless: true });
  }
  return browser;
}

export async function screenshotPost(
  forumUrl: string,
  topicId: number,
  postNumber: number,
  outDir: string
): Promise<string> {
  mkdirSync(outDir, { recursive: true });

  const b = await initBrowser();
  const page = await b.newPage({ viewport: { width: 1280, height: 900 } });

  const url = `${forumUrl}/t/${topicId}/${postNumber}`;
  await page.goto(url, { waitUntil: "domcontentloaded" });

  const postSelector = `#post_${postNumber}, [data-post-number="${postNumber}"]`;
  try {
    await page.waitForSelector(postSelector, { timeout: 10_000 });
  } catch {
    // fall through — screenshot the full page as fallback
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `topic-${topicId}_post-${postNumber}_${timestamp}.png`;
  const filepath = join(outDir, filename);

  const el = await page.$(postSelector);
  if (el) {
    await el.screenshot({ path: filepath });
  } else {
    await page.screenshot({ path: filepath, fullPage: true });
  }

  await page.close();
  return filepath;
}

export async function closeBrowser() {
  if (browser) {
    await browser.close();
    browser = null;
  }
}
