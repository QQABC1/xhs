const express = require('express');
const router = express.Router();
const store = require('../store');

router.get('/', (_req, res) => {
  res.json(store.getKeywords());
});

router.post('/', (req, res) => {
  const { keyword } = req.body;
  if (!keyword || !keyword.trim()) return res.status(400).json({ error: '关键词不能为空' });
  if (store.getKeywords().length >= 10) return res.status(400).json({ error: '最多添加10个关键词' });
  if (store.getKeywords().some(k => k.keyword === keyword.trim())) return res.status(400).json({ error: '关键词已存在' });
  const item = store.addKeyword(keyword.trim());
  res.json(item);
});

router.delete('/:id', (req, res) => {
  store.deleteKeyword(req.params.id);
  res.json({ success: true });
});

module.exports = router;
