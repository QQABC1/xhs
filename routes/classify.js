const express = require('express');
const router = express.Router();
const store = require('../store');
const { classifyPost } = require('../services/ai');

router.post('/batch', async (_req, res) => {
  try {
    const posts = store.getUnclassifiedPosts();
    if (posts.length === 0) return res.json({ message: '没有待分类的帖子', results: [] });

    const results = [];
    for (const post of posts) {
      try {
        const r = await classifyPost(post.title, post.summary);
        const c = parseFloat(r.confidence) || 0;
        const match = c >= 0.7;
        store.updatePost(post.id, { confidence: c, domain_match: match, classify_reason: r.reason || '' });
        results.push({ id: post.id, confidence: c, match, reason: r.reason });
      } catch (e) {
        store.updatePost(post.id, { confidence: -1, domain_match: false, classify_reason: e.message });
        results.push({ id: post.id, error: e.message });
      }
    }

    const matched = results.filter(r => r.match).length;
    res.json({ success: true, total: results.length, matched, results });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/:postId', async (req, res) => {
  try {
    const post = store.getPost(req.params.postId);
    if (!post) return res.status(404).json({ error: '帖子不存在' });

    const r = await classifyPost(post.title, post.summary);
    const c = parseFloat(r.confidence) || 0;
    const match = c >= 0.7;
    store.updatePost(post.id, { confidence: c, domain_match: match, classify_reason: r.reason || '' });
    res.json({ id: post.id, confidence: c, match, reason: r.reason });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
