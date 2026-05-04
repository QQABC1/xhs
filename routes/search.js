const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const store = require('../store');
const config = require('../config');

function decryptCookie(encrypted) {
  const key = config.get('ENCRYPTION_KEY');
  const k = Buffer.from(key.padEnd(32).slice(0, 32));
  const [ivHex, enc] = encrypted.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', k, iv);
  let dec = decipher.update(enc, 'hex', 'utf8');
  dec += decipher.final('utf8');
  return dec;
}

function isValidXhsCookie(cookieStr) {
  if (!cookieStr || cookieStr.length < 80) return false;
  if (!cookieStr.includes('=')) return false;
  // Must have web_session (login token), a1 alone is not enough
  const lower = cookieStr.toLowerCase();
  if (!lower.includes('web_session')) return false;
  return true;
}

router.get('/', (_req, res) => {
  res.json(store.getPosts());
});

router.delete('/', (_req, res) => {
  store.clearPosts();
  res.json({ success: true, message: '已清除搜索结果' });
});

router.post('/', async (_req, res) => {
  try {
    const keywords = store.getKeywords();
    if (keywords.length === 0) return res.status(400).json({ error: '请先添加关键词' });

    const kwList = keywords.map(k => k.keyword);
    let results = [];
    let searchMode = 'mock';

    const account = store.getAccount();
    if (account && account.mode === 'browser_session') {
      try {
        const xhsSearch = require('../services/xhs-search');
        results = await xhsSearch.searchByKeywords(kwList, null, { useBrowserSession: true });
        if (results.length > 0) {
          searchMode = 'real_session';
          console.log(`[XHS] 浏览器会话搜索完成: ${results.length} 条结果`);
        } else {
          throw new Error('未获取到搜索结果');
        }
      } catch (e) {
        console.log(`[XHS] 浏览器会话搜索失败 (${e.message.substring(0, 80)})，回退到模拟数据`);
        searchMode = 'mock_fallback';
      }
    } else if (account && account.cookie) {
      const decryptedCookie = decryptCookie(account.cookie);

      if (!isValidXhsCookie(decryptedCookie)) {
        console.log(`[XHS] Cookie格式无效(长度${decryptedCookie.length})，请重新绑定完整Cookie: a1=...; web_session=...`);
        searchMode = 'mock_invalid_cookie';
      } else {
        try {
          const xhsSearch = require('../services/xhs-search');
          results = await xhsSearch.searchByKeywords(kwList, decryptedCookie);
          if (results.length > 0) {
            searchMode = 'real';
            console.log(`[XHS] 真实搜索完成: ${results.length} 条结果`);
          } else {
            throw new Error('未获取到搜索结果');
          }
        } catch (e) {
          console.log(`[XHS] 真实搜索失败 (${e.message.substring(0, 80)})，回退到模拟数据`);
          searchMode = 'mock_fallback';
        }
      }
    } else {
      console.log('[XHS] 未绑定账号，使用模拟搜索');
    }

    if (results.length === 0) {
      const { searchByKeywords } = require('../services/mock-search');
      results = searchByKeywords(kwList);
    }

    const draftedIds = new Set(store.getDrafts().map(d => d.xhs_id));
    const filtered = results.filter(r => !draftedIds.has(r.xhs_id));

    store.addPosts(filtered);
    res.json({ success: true, total: filtered.length, searchMode, posts: store.getPosts() });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
