const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config');
const store = require('./store');

const app = express();
const PORT = config.get('PORT') || 3000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/keywords', require('./routes/keywords'));
app.use('/api/search', require('./routes/search'));
app.use('/api/classify', require('./routes/classify'));
app.use('/api/rewrite', require('./routes/rewrite'));
app.use('/api/generate', require('./routes/generate'));
app.use('/api/image', require('./routes/image'));
app.use('/api/drafts', require('./routes/draft'));
app.use('/api/publish', require('./routes/publish'));
app.use('/api/account', require('./routes/account'));

app.get('/api/config', (_req, res) => {
  res.json(config.getPublic());
});

app.put('/api/config', (req, res) => {
  const allowed = ['AI_API_KEY', 'AI_BASE_URL', 'AI_MODEL', 'IMAGE_API_KEY', 'IMAGE_BASE_URL', 'IMAGE_MODEL', 'IMAGE_SIZE', 'DOMAIN_DESCRIPTION'];
  for (const key of allowed) {
    const val = req.body[key];
    if (val === undefined) continue;
    // Reject masked placeholder — prevents "***已设置***" from overwriting real key
    if ((key === 'AI_API_KEY' || key === 'IMAGE_API_KEY') && val === '***已设置***') continue;
    if (val === '' && (key === 'AI_API_KEY' || key === 'IMAGE_API_KEY')) continue; // empty = delete key
    config.set(key, val);
  }
  res.json(config.getPublic());
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`XHS Agent MVP 运行中: http://localhost:${PORT}`);
});
