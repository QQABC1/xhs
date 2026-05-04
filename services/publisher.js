const path = require('path');
const fs = require('fs');
const { getContext } = require('./xhs-session');

let playwright = null;
try { playwright = require('playwright'); } catch (_) {}

function downloadImage(url) {
  return new Promise((resolve, reject) => {
    const tmpDir = path.join(__dirname, '..', 'data', 'tmp');
    if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
    const filePath = path.join(tmpDir, `upload_${Date.now()}.png`);
    const mod = url.startsWith('https') ? require('https') : require('http');
    mod.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location)
        return downloadImage(res.headers.location).then(resolve, reject);
      const file = fs.createWriteStream(filePath);
      res.pipe(file);
      file.on('finish', () => { file.close(); resolve(filePath); });
      file.on('error', reject);
    }).on('error', reject);
  });
}

function parseCookieString(cookieStr) {
  const cookies = [];
  for (const part of cookieStr.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const [name, ...rest] = part.substring(0, idx).trim() ? [part.substring(0, idx).trim(), part.substring(idx + 1).trim()] : [];
    if (!name) continue;
    cookies.push({ name, value: rest.join('='), domain: '.xiaohongshu.com', path: '/', httpOnly: false, secure: true, sameSite: 'Lax' });
  }
  return cookies;
}

async function uploadImageOnCreator(page, imageFile) {
  await page.waitForSelector('.upload-c, .upload-wrapper, input.upload-input, input[type="file"]', { timeout: 30000 });

  const uploadButton = page.locator('button:has-text("上传图片"), .upload-button:has-text("上传图片")').first();
  if (await uploadButton.isVisible({ timeout: 5000 }).catch(() => false)) {
    try {
      const chooserPromise = page.waitForEvent('filechooser', { timeout: 8000 });
      await uploadButton.click();
      const chooser = await chooserPromise;
      await chooser.setFiles(imageFile);
    } catch (_) {
      const input = await page.$('input.upload-input[type="file"], input[type="file"][accept*=".png"], input[type="file"][accept*=".jpg"], input[type="file"][accept*=".jpeg"], input[type="file"][accept*=".webp"]');
      if (!input) throw new Error('未找到图片上传入口');
      await input.setInputFiles(imageFile);
    }
  } else {
    const input = await page.$('input.upload-input[type="file"], input[type="file"][accept*=".png"], input[type="file"][accept*=".jpg"], input[type="file"][accept*=".jpeg"], input[type="file"][accept*=".webp"]');
    if (!input) throw new Error('未找到图片上传入口');
    await input.setInputFiles(imageFile);
  }

  await page.waitForSelector('.publish-container, .publish-page-container, input[placeholder*="标题"], .tiptap.ProseMirror', { timeout: 45000 });
}

async function publishDraft(draft, decryptedCookie) {
  if (!playwright) throw new Error('Playwright未安装');
  let imageFile = null;
  let debug = '';
  let page = null;
  try {
    const ctx = await getContext({ headless: false });
    if (decryptedCookie) {
      const cs = parseCookieString(decryptedCookie);
      if (cs.length > 0) await ctx.addCookies(cs);
    }

    if (draft.image_url) {
      try { imageFile = await downloadImage(draft.image_url); } catch (e) {
        console.error('[Pub] 封图下载失败:', e.message);
      }
    }

    page = await ctx.newPage();

    // === Step 1: Open creator publish page directly ===
    debug = 'opening creator publish page';
    await page.goto('https://creator.xiaohongshu.com/publish/publish?from=menu&target=image', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(3000);
    debug = `creator url=${page.url()}`;
    if (page.url().includes('/login')) throw new Error('创作者平台未登录，请先在账号页打开登录浏览器并登录');

    const loginWall = await page.evaluate(() => {
      const text = document.body.innerText || '';
      const loginBtn = Array.from(document.querySelectorAll('button, a, div, span'))
        .some(el => (el.textContent || '').trim() === '登录');
      return loginBtn && text.includes('创作服务平台');
    }).catch(() => false);
    if (loginWall) throw new Error('创作者平台未登录，请先在账号页打开登录浏览器并登录');

    // Some layouts still show a publish-type picker before the image upload form.
    for (const label of ['发布图文', '上传图文', '图文发布', '图文']) {
      const entry = page.locator(`text="${label}"`).first();
      if (await entry.isVisible({ timeout: 1500 }).catch(() => false)) {
        await entry.click().catch(() => {});
        await page.waitForTimeout(2000);
        break;
      }
    }

    // === Step 4: Upload image ===
    if (imageFile) {
      try {
        await uploadImageOnCreator(page, imageFile);
        await page.waitForTimeout(5000);
      } catch (e) {
        throw new Error(`上传封面失败: ${e.message}`);
      }
    }

    // === Step 5: Fill title ===
    await page.waitForTimeout(1000);
    if (draft.title) {
      const titleInput = await page.$('input[placeholder*="标题"], textarea[placeholder*="标题"], .title input, [class*="title"] input, input:not([type="file"])');
      if (titleInput) {
        await titleInput.click();
        await titleInput.fill('');
        await titleInput.type(draft.title, { delay: 40 });
      } else {
        throw new Error('未找到标题输入框');
      }
    }

    // === Step 6: Fill content ===
    if (draft.content) {
      const editor = await page.waitForSelector('.tiptap.ProseMirror[contenteditable="true"], [role="textbox"][contenteditable="true"], [contenteditable="true"]', { timeout: 10000 }).catch(() => null);
      if (editor) {
        await editor.click();
        await page.waitForTimeout(300);
        await page.keyboard.press('Control+A');
        await page.keyboard.press('Backspace');
        await editor.type(draft.content.substring(0, 1000), { delay: 15 });
      } else {
        throw new Error('未找到正文编辑器');
      }
    }

    await page.waitForTimeout(2000);

    // === Step 7: Click publish/submit button ===
    debug += `|finding publish btn`;
    let btnClicked = false;
    const publishBtn = page.locator('.publish-page-publish-btn button.bg-red:has-text("发布"), .publish-page-publish-btn button:has-text("发布")').last();
    if (await publishBtn.isVisible({ timeout: 10000 }).catch(() => false)) {
      await publishBtn.scrollIntoViewIfNeeded().catch(() => {});
      await publishBtn.click();
      btnClicked = true;
      debug += '|clicked:publish-page-publish-btn';
    }

    if (!btnClicked) {
      try { await page.screenshot({ path: path.join(__dirname, '..', 'data', 'tmp', 'pub_fail.png'), fullPage: true }); } catch (_) {}
      throw new Error(`未找到发布按钮 (url:${page.url()})`);
    }

    await page.waitForTimeout(1500);
    for (const label of ['确认发布', '确定发布', '仍要发布', '发布']) {
      const confirmBtn = page.locator(`button:has-text("${label}"), .d-button:has-text("${label}")`).last();
      if (await confirmBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
        const inFinalBar = await confirmBtn.evaluate(el => !!el.closest('.publish-page-publish-btn')).catch(() => false);
        if (!inFinalBar || label !== '发布') {
          await confirmBtn.click().catch(() => {});
          debug += `|clicked:confirm:${label}`;
          await page.waitForTimeout(1500);
          break;
        }
      }
    }

    // === Step 8: Wait for success ===
    const successText = await page.waitForFunction(() => {
      const text = document.body.innerText || '';
      return ['发布成功', '发布完成', '提交成功', '审核中', '已发布'].some(t => text.includes(t));
    }, { timeout: 45000 }).then(() => true).catch(() => false);

    if (!successText) {
      try { await page.screenshot({ path: path.join(__dirname, '..', 'data', 'tmp', 'publish_unknown.png'), fullPage: true }); } catch (_) {}
      throw new Error(`未确认发布成功 (url:${page.url()})`);
    }

    const noteUrl = await page.evaluate(() => {
      const a = document.querySelector('a[href*="/explore/"]');
      return a?.href || '';
    });

    return {
      success: true,
      note_url: noteUrl || page.url(),
      note_id: noteUrl?.split('/').pop()?.split('?')[0] || '',
      published_at: new Date().toISOString(),
    };
  } catch (e) {
    if (page) {
      try { await page.screenshot({ path: path.join(__dirname, '..', 'data', 'tmp', 'publish_fail.png'), fullPage: true }); } catch (_) {}
    }
    throw new Error(`${e.message} (${debug})`);
  } finally {
    if (page) await page.close().catch(() => {});
    if (imageFile) { try { fs.unlinkSync(imageFile); } catch (_) {} }
  }
}

module.exports = { publishDraft };
