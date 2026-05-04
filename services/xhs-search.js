const config = require('../config');
const { getContext } = require('./xhs-session');

let playwright = null;
try { playwright = require('playwright'); } catch (_) { /* will fall back to mock */ }

function parseLikes(text) {
  if (!text) return 0;
  const s = String(text).replace(/[^\d.wW万万kK]/g, '');
  const n = parseFloat(s);
  if (s.includes('w') || s.includes('W') || s.includes('万')) return Math.round(n * 10000);
  if (s.includes('k') || s.includes('K')) return Math.round(n * 1000);
  return Math.round(n) || 0;
}

function parseCookieString(cookieStr) {
  const cookies = [];
  for (const part of cookieStr.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const name = part.substring(0, idx).trim();
    const value = part.substring(idx + 1).trim();
    if (name) {
      cookies.push({
        name,
        value,
        domain: '.xiaohongshu.com',
        path: '/',
        httpOnly: false,
        secure: true,
        sameSite: 'Lax',
      });
    }
  }
  return cookies;
}

function extractNotesFromApiData(data) {
  if (!data || data.code !== 0) return [];
  const items = data?.data?.items || data?.data?.notes || [];
  const notes = [];
  for (const item of items) {
    const card = item.note_card || item;
    const xhsId = card.note_id || item.id || '';
    if (!xhsId) continue;
    notes.push({
      xhs_id: xhsId,
      title: card.display_title || '',
      summary: card.desc || '',
      likes: card.interact_info?.liked_count || '0',
      cover_url: card.cover?.url || card.cover?.url_default || card.cover?.info_list?.[0]?.url || '',
      author: card.user?.nickname || card.user?.nick_name || '',
    });
  }
  return notes;
}

async function searchByKeywords(keywords, decryptedCookie, options = {}) {
  if (!playwright) throw new Error('Playwright未安装，请运行: npm install playwright && npx playwright install chromium');

  let browser = null;
  let context = null;
  try {
    if (options.useBrowserSession) {
      context = await getContext({ headless: false });
    } else {
      for (const channel of ['msedge', 'chrome', undefined]) {
        try {
          browser = await playwright.chromium.launch({
            headless: true,
            ...(channel ? { channel } : {}),
            args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled'],
          });
          break;
        } catch (e) {
          if (channel === undefined) throw e;
        }
      }
      if (!browser) throw new Error('未找到可用浏览器');

      context = await browser.newContext({
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        viewport: { width: 1440, height: 900 },
        locale: 'zh-CN',
      });
    }

    if (decryptedCookie) {
      const cookies = parseCookieString(decryptedCookie);
      if (cookies.length > 0) {
        await context.addCookies(cookies);
      }
    }

    const allResults = [];
    const seen = new Set();

    for (let i = 0; i < keywords.length; i++) {
      const keyword = keywords[i];
      if (i > 0) await new Promise(r => setTimeout(r, 2000));

      const page = await context.newPage();
      try {
        const searchUrl = `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(keyword)}&sort=general&type=general`;

        // ---- Collect ALL search API responses passively ----
        const apiResponses = [];
        page.on('response', async (resp) => {
          const url = resp.url();
          if (url.includes('edith.xiaohongshu.com') && url.includes('/api/sns/web/v') && url.includes('/search/') && resp.status() === 200) {
            try {
              const json = await resp.json();
              apiResponses.push(json);
            } catch (_) { /* body already consumed or not JSON */ }
          }
        });

        // ---- Navigate ----
        const gotoResp = await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });

        // ---- Login wall check ----
        try {
          const htmlBody = await gotoResp.text();
          if (htmlBody.includes('登录后查看') || htmlBody.includes('扫码登录')) {
            throw new Error('Cookie无效：未登录(缺少web_session)，请在浏览器扫码登录 xiaohongshu.com 后重新获取完整Cookie');
          }
        } catch (e) {
          if (e.message.includes('Cookie无效')) throw e;
        }

        // ---- Wait for API calls to complete ----
        await page.waitForTimeout(5000);

        // ---- Find the response with actual items ----
        let data = null;
        for (const json of apiResponses) {
          const notes = extractNotesFromApiData(json);
          if (notes.length > 0) { data = notes; break; }
        }

        if (Array.isArray(data) && data.length > 0) {
          console.log(`[XHS] "${keyword}" -> ${data.length} notes (via API)`);
        } else {
          console.log(`[XHS] "${keyword}" -> 0 notes (${apiResponses.length} API responses captured)`);
        }

        const notes = Array.isArray(data) ? data : [];
        if (i === 0 && notes.length > 0) {
          console.log('[XHS] 首条:', notes[0].title?.substring(0, 30), '|', notes[0].author);
        }

        for (const note of notes) {
          if (!seen.has(note.xhs_id) && note.xhs_id) {
            seen.add(note.xhs_id);
            note.likes = parseLikes(note.likes);
            note.matched_keyword = keyword;
            if (!note.cover_url) note.cover_url = `https://picsum.photos/seed/${note.xhs_id}/400/400`;
            allResults.push(note);
          }
        }
      } catch (e) {
        console.error(`[XHS] 搜索"${keyword}"失败:`, e.message);
      } finally {
        await page.close();
      }
    }

    return allResults.sort((a, b) => b.likes - a.likes).slice(0, 15);
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

module.exports = { searchByKeywords };
