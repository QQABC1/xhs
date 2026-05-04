const fs = require('fs');
const path = require('path');

let playwright = null;
try { playwright = require('playwright'); } catch (_) {}

const PROFILE_DIR = path.join(__dirname, '..', 'data', 'xhs-browser-profile');

let activeContext = null;
let activeHeadless = null;

function ensureProfileDir() {
  if (!fs.existsSync(PROFILE_DIR)) fs.mkdirSync(PROFILE_DIR, { recursive: true });
}

async function closeContext() {
  if (activeContext) {
    await activeContext.close().catch(() => {});
    activeContext = null;
    activeHeadless = null;
  }
}

async function launchContext({ headless = false } = {}) {
  if (!playwright) throw new Error('Playwright未安装');
  ensureProfileDir();

  if (activeContext && activeHeadless !== headless) {
    await closeContext();
  }
  if (activeContext) return activeContext;

  for (const channel of ['msedge', 'chrome', undefined]) {
    try {
      activeContext = await playwright.chromium.launchPersistentContext(PROFILE_DIR, {
        headless,
        ...(channel ? { channel } : {}),
        acceptDownloads: true,
        viewport: { width: 1440, height: 900 },
        locale: 'zh-CN',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled'],
      });
      activeHeadless = headless;
      activeContext.on('close', () => {
        activeContext = null;
        activeHeadless = null;
      });
      return activeContext;
    } catch (e) {
      if (channel === undefined) throw e;
    }
  }

  throw new Error('未找到可用浏览器');
}

async function openLoginBrowser() {
  const context = await launchContext({ headless: false });
  const pages = context.pages();
  const page = pages[0] || await context.newPage();
  await page.goto('https://www.xiaohongshu.com', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
  const creator = await context.newPage();
  await creator.goto('https://creator.xiaohongshu.com', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
  return { profileDir: PROFILE_DIR };
}

async function verifySession() {
  const context = await launchContext({ headless: false });
  const page = await context.newPage();
  try {
    await page.goto('https://creator.xiaohongshu.com', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2000);
    const url = page.url();
    const status = await page.evaluate(() => {
      const text = document.body.innerText || '';
      const hasLoginButton = Array.from(document.querySelectorAll('button, a, div, span'))
        .some(el => (el.textContent || '').trim() === '登录');
      return {
        text: text.slice(0, 500),
        hasLoginButton,
        hasPublishSignal: text.includes('发布') || text.includes('创作') || text.includes('数据'),
      };
    }).catch(() => ({ text: '', hasLoginButton: false, hasPublishSignal: false }));

    const creatorLoggedIn = !url.includes('/login') && !(status.hasLoginButton && status.text.includes('登录'));
    return {
      profileDir: PROFILE_DIR,
      creatorLoggedIn,
      url,
      status: creatorLoggedIn ? 'active' : 'login_required',
    };
  } finally {
    await page.close().catch(() => {});
  }
}

module.exports = {
  getContext: launchContext,
  openLoginBrowser,
  verifySession,
  closeContext,
  PROFILE_DIR,
};
