const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const store = require('../store');
const config = require('../config');
const { openLoginBrowser, verifySession, closeContext, PROFILE_DIR } = require('../services/xhs-session');

function encrypt(text) {
  const key = config.get('ENCRYPTION_KEY');
  const k = Buffer.from(key.padEnd(32).slice(0, 32));
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', k, iv);
  let enc = cipher.update(text, 'utf8', 'hex');
  enc += cipher.final('hex');
  return iv.toString('hex') + ':' + enc;
}

router.get('/', (_req, res) => {
  const account = store.getAccount();
  if (!account) return res.json({ bound: false, mode: 'browser_session', profileDir: PROFILE_DIR });
  res.json({
    bound: true,
    mode: account.mode || 'cookie',
    status: account.status,
    updated_at: account.updated_at,
    profileDir: account.profileDir || PROFILE_DIR,
  });
});

router.post('/', (req, res) => {
  const { cookie } = req.body;
  if (!cookie || !cookie.trim()) return res.status(400).json({ error: '请提供Cookie' });
  store.saveAccount({ cookie: encrypt(cookie.trim()), status: 'active' });
  res.json({ success: true, message: '账号绑定成功' });
});

router.post('/browser/open', async (_req, res) => {
  try {
    const result = await openLoginBrowser();
    store.saveAccount({ mode: 'browser_session', status: 'login_opened', profileDir: result.profileDir });
    res.json({ success: true, message: '登录浏览器已打开，请完成小红书和创作者平台登录', ...result });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/browser/status', async (_req, res) => {
  try {
    const result = await verifySession();
    store.saveAccount({ mode: 'browser_session', status: result.status, profileDir: result.profileDir });
    res.json({ success: true, ...result });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.delete('/', async (_req, res) => {
  await closeContext();
  store.deleteAccount();
  res.json({ success: true, message: '已解绑账号' });
});

module.exports = router;
