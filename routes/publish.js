const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const store = require('../store');
const config = require('../config');
const { publishDraft } = require('../services/publisher');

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

router.post('/', async (req, res) => {
  const { draftIds } = req.body;
  if (!draftIds || !Array.isArray(draftIds) || draftIds.length === 0) {
    return res.status(400).json({ error: '请选择要发布的草稿' });
  }

  const account = store.getAccount();
  if (!account) return res.status(400).json({ error: '请先绑定小红书账号' });

  const now = Date.now();
  const last = store.getLastPublishTime();
  const interval = 30000;
  if (last && now - last < interval) {
    const wait = Math.ceil((interval - (now - last)) / 1000);
    return res.status(429).json({ error: `发布间隔需至少30秒，请等待${wait}秒后重试` });
  }

  const decryptedCookie = account.cookie ? decryptCookie(account.cookie) : null;
  const results = [];

  for (const draftId of draftIds) {
    const draft = store.getDraft(draftId);
    if (!draft) {
      results.push({ draftId, success: false, error: '草稿不存在' });
      continue;
    }
    if (draft.status === 'published') {
      results.push({ draftId, success: false, error: '草稿已发布' });
      continue;
    }
    if (!draft.image_url || draft.status !== 'ready') {
      results.push({ draftId, success: false, error: '草稿未就绪，需先生成配图' });
      continue;
    }

    try {
      const result = await publishDraft(draft, decryptedCookie);
      store.updateDraft(draftId, { status: 'published', note_url: result.note_url });
      store.setLastPublishTime(Date.now());
      store.addPublishLog({ draft_id: draftId, status: 'success', note_url: result.note_url });
      results.push({ draftId, success: true, note_url: result.note_url });
      console.log(`[Publish] 发布成功: ${draft.title?.substring(0, 30)} → ${result.note_url}`);
    } catch (e) {
      store.addPublishLog({ draft_id: draftId, status: 'failed', error: e.message });
      results.push({ draftId, success: false, error: e.message });
      console.error(`[Publish] 发布失败:`, e.message);
    }
  }

  res.json(results);
});

module.exports = router;
