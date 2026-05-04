const store = require('./store');

const DEFAULTS = {
  AI_API_KEY: '',
  AI_BASE_URL: 'https://api.openai.com/v1',
  AI_MODEL: 'gpt-4o-mini',
  IMAGE_API_KEY: '',
  IMAGE_BASE_URL: '',
  IMAGE_MODEL: 'dall-e-3',
  IMAGE_SIZE: '',
  DOMAIN_DESCRIPTION: 'GXNU风格 - 清新自然、文艺生活、温暖治愈',
  ENCRYPTION_KEY: 'xhs-agent-default-key-2024',
  PORT: '3000',
};

function getImageApiKey() {
  return process.env.IMAGE_API_KEY || store.getConfig('IMAGE_API_KEY') || process.env.AI_API_KEY || store.getConfig('AI_API_KEY');
}

function getImageBaseUrl() {
  return process.env.IMAGE_BASE_URL || store.getConfig('IMAGE_BASE_URL') || process.env.AI_BASE_URL || store.getConfig('AI_BASE_URL') || 'https://api.openai.com/v1';
}

function get(key) {
  return process.env[key] || store.getConfig(key) || DEFAULTS[key] || '';
}

function set(key, value) {
  store.setConfig(key, value);
}

function getPublic() {
  const cfg = {};
  for (const key of Object.keys(DEFAULTS)) {
    const val = get(key);
    if (key === 'AI_API_KEY' || key === 'IMAGE_API_KEY' || key === 'ENCRYPTION_KEY') {
      cfg[key] = val ? '***已设置***' : '';
    } else {
      cfg[key] = val;
    }
  }
  return cfg;
}

function getDefaults() {
  return { ...DEFAULTS };
}

module.exports = { get, set, getPublic, getDefaults, getImageApiKey, getImageBaseUrl };
