const express = require('express');
const router = express.Router();
const store = require('../store');
const { extractImageDescription, generateImage } = require('../services/ai');

router.post('/:draftId', async (req, res) => {
  try {
    const draft = store.getDraft(req.params.draftId);
    if (!draft) return res.status(404).json({ error: '草稿不存在' });

    const desc = draft.image_desc || await extractImageDescription(draft.content);
    const url = await generateImage(desc);

    const updated = store.updateDraft(req.params.draftId, {
      image_url: url,
      image_desc: desc,
      status: 'ready',
    });

    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
