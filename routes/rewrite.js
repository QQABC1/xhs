const express = require('express');
const router = express.Router();
const store = require('../store');
const { rewritePost } = require('../services/ai');

router.post('/:postId', async (req, res) => {
  try {
    const post = store.getPost(req.params.postId);
    if (!post) return res.status(404).json({ error: '帖子不存在' });

    const result = await rewritePost(post.title, post.summary);

    const draft = store.createDraft({
      post_id: post.id,
      xhs_id: post.xhs_id,
      original_title: post.title,
      original_summary: post.summary,
      title: result.title,
      content: result.content,
      matched_keyword: post.matched_keyword || '',
      status: 'generating_image',
    });

    res.json(draft);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.put('/:draftId', (req, res) => {
  const { title, content } = req.body;
  const draft = store.updateDraft(req.params.draftId, { title, content });
  if (!draft) return res.status(404).json({ error: '草稿不存在' });
  res.json(draft);
});

module.exports = router;
