const express = require('express');
const router = express.Router();
const store = require('../store');

router.get('/', (_req, res) => {
  res.json(store.getDrafts());
});

router.get('/:id', (req, res) => {
  const draft = store.getDraft(req.params.id);
  if (!draft) return res.status(404).json({ error: '草稿不存在' });
  res.json(draft);
});

router.delete('/:id', (req, res) => {
  store.deleteDraft(req.params.id);
  res.json({ success: true });
});

module.exports = router;
