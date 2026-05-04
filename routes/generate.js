const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const store = require('../store');
const { synthesizePost, generateImage } = require('../services/ai');

function fingerprintFor(posts) {
  const payload = posts
    .map(p => `${p.xhs_id || p.id}:${p.title || ''}:${p.summary || ''}`)
    .sort()
    .join('|');
  return crypto.createHash('sha1').update(payload).digest('hex');
}

function snapshotPost(post) {
  return {
    id: post.id,
    xhs_id: post.xhs_id,
    title: post.title || '',
    summary: post.summary || '',
    author: post.author || '',
    likes: post.likes || 0,
    cover_url: post.cover_url || '',
    matched_keyword: post.matched_keyword || '',
    tags: Array.isArray(post.tags) ? post.tags : [],
  };
}

router.post('/', async (req, res) => {
  try {
    const postIds = Array.isArray(req.body.postIds) ? req.body.postIds.filter(Boolean) : [];
    if (postIds.length === 0) return res.status(400).json({ error: '请选择至少一个素材帖子' });
    if (postIds.length > 10) return res.status(400).json({ error: '一次最多选择10个素材帖子' });

    const posts = postIds.map(id => store.getPost(id));
    const missing = postIds.filter((id, idx) => !posts[idx]);
    if (missing.length > 0) return res.status(404).json({ error: `素材帖子不存在: ${missing.join(', ')}` });

    const sourceSnapshot = posts.map(snapshotPost);
    const sourceFingerprint = fingerprintFor(sourceSnapshot);
    const existing = store.getDraftBySourceFingerprint(sourceFingerprint);
    if (existing) return res.json({ draft: existing, reused: true });

    const result = await synthesizePost(sourceSnapshot);
    if (!result.title || !result.content) throw new Error('AI未返回完整标题和正文');

    const coverPrompt = result.cover_prompt || result.image_desc || result.content.slice(0, 80);
    const draft = store.createDraft({
      generation_type: 'synthesis',
      source_post_ids: sourceSnapshot.map(p => p.id),
      source_xhs_ids: sourceSnapshot.map(p => p.xhs_id).filter(Boolean),
      source_snapshot: sourceSnapshot,
      source_fingerprint: sourceFingerprint,
      post_id: sourceSnapshot[0].id,
      xhs_id: sourceSnapshot.map(p => p.xhs_id).filter(Boolean).join(','),
      original_title: sourceSnapshot.map(p => p.title).filter(Boolean).join(' / '),
      original_summary: sourceSnapshot.map(p => p.summary).filter(Boolean).join('\n\n'),
      title: result.title,
      content: result.content,
      matched_keyword: [...new Set(sourceSnapshot.map(p => p.matched_keyword).filter(Boolean))].join(', '),
      image_desc: coverPrompt,
      status: 'generating_image',
    });

    try {
      const url = await generateImage(coverPrompt);
      const ready = store.updateDraft(draft.id, {
        image_url: url,
        image_desc: coverPrompt,
        status: 'ready',
      });
      return res.json({ draft: ready });
    } catch (e) {
      const pending = store.updateDraft(draft.id, {
        image_desc: coverPrompt,
        status: 'generating_image',
      });
      return res.json({ draft: pending, image_error: e.message });
    }
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
