const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data', 'store.json');

let db = {
  keywords: [],
  config: {},
  posts: [],
  drafts: [],
  publishLogs: [],
  account: null,
  lastPublishTime: 0,
};

function save() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

if (fs.existsSync(DATA_FILE)) {
  try {
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    db.keywords = raw.keywords || [];
    db.config = raw.config || {};
    db.posts = raw.posts || [];
    db.drafts = raw.drafts || [];
    db.publishLogs = raw.publishLogs || [];
    db.account = raw.account || null;
    db.lastPublishTime = raw.lastPublishTime || 0;
  } catch (e) {
    // start fresh
  }
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

module.exports = {
  // ---- Keywords ----
  getKeywords() { return db.keywords; },
  addKeyword(keyword) {
    const item = { id: uid(), keyword, created_at: new Date().toISOString() };
    db.keywords.push(item);
    save();
    return item;
  },
  deleteKeyword(id) {
    db.keywords = db.keywords.filter(k => k.id !== id);
    save();
  },

  // ---- Config ----
  getConfig(key) { return db.config[key]; },
  setConfig(key, value) { db.config[key] = value; save(); },

  // ---- Posts ----
  getPosts() { return db.posts.sort((a, b) => b.likes - a.likes); },
  getPost(id) { return db.posts.find(p => p.id === id); },
  addPosts(posts) {
    const added = [];
    for (const p of posts) {
      if (!db.posts.some(ex => ex.xhs_id === p.xhs_id)) {
        const item = {
          ...p,
          id: uid(),
          confidence: null,
          domain_match: false,
          classify_reason: '',
          created_at: new Date().toISOString(),
        };
        db.posts.push(item);
        added.push(item);
      }
    }
    save();
    return added;
  },
  updatePost(id, updates) {
    const idx = db.posts.findIndex(p => p.id === id);
    if (idx !== -1) {
      db.posts[idx] = { ...db.posts[idx], ...updates };
      save();
    }
    return db.posts[idx];
  },
  getUnclassifiedPosts() { return db.posts.filter(p => p.confidence === null); },
  getMatchedPosts() { return db.posts.filter(p => p.domain_match === true); },
  clearPosts() { db.posts = []; save(); },
  hasDraftForXhsId(xhsId) { return db.drafts.some(d => d.xhs_id === xhsId); },

  // ---- Drafts ----
  getDrafts() { return db.drafts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)); },
  getDraft(id) { return db.drafts.find(d => d.id === id); },
  createDraft(draft) {
    const item = {
      ...draft,
      id: uid(),
      status: draft.status || 'rewriting',
      image_url: null,
      image_desc: draft.image_desc || null,
      note_url: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    db.drafts.push(item);
    save();
    return item;
  },
  updateDraft(id, updates) {
    const idx = db.drafts.findIndex(d => d.id === id);
    if (idx !== -1) {
      db.drafts[idx] = { ...db.drafts[idx], ...updates, updated_at: new Date().toISOString() };
      save();
      return db.drafts[idx];
    }
    return null;
  },
  getDraftBySourceFingerprint(fingerprint) {
    if (!fingerprint) return null;
    return db.drafts.find(d => d.source_fingerprint === fingerprint && d.status !== 'published') || null;
  },
  deleteDraft(id) {
    db.drafts = db.drafts.filter(d => d.id !== id);
    save();
  },

  // ---- Publish Logs ----
  addPublishLog(log) {
    db.publishLogs.push({ ...log, id: uid(), created_at: new Date().toISOString() });
    save();
  },
  getPublishLogs() { return db.publishLogs; },

  // ---- Account ----
  getAccount() { return db.account; },
  saveAccount(account) {
    db.account = { ...account, updated_at: new Date().toISOString() };
    save();
  },
  deleteAccount() { db.account = null; save(); },

  // ---- Publish Throttle ----
  getLastPublishTime() { return db.lastPublishTime; },
  setLastPublishTime(t) { db.lastPublishTime = t; save(); },
};
