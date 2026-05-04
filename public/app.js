// ==================== API Helper ====================
const api = {
  async get(url) {
    const r = await fetch(url);
    if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || r.statusText); }
    return r.json();
  },
  async post(url, data) {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || r.statusText); }
    return r.json();
  },
  async put(url, data) {
    const r = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || r.statusText); }
    return r.json();
  },
  async del(url) {
    const r = await fetch(url, { method: 'DELETE' });
    if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || r.statusText); }
    return r.json();
  },
};

// ==================== Toast ====================
function toast(msg, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = msg;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(() => el.remove(), 300); }, 3000);
}

// ==================== Utils ====================
function fmtLikes(n) { return n >= 10000 ? (n / 10000).toFixed(1) + 'w' : n.toString(); }
function fmtDate(s) { if (!s) return ''; const d = new Date(s); return d.toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) Object.entries(attrs).forEach(([k, v]) => { if (k === 'className') el.className = v; else if (k === 'textContent') el.textContent = v; else if (k.startsWith('on')) el[k] = v; else el.setAttribute(k, v); });
  children.forEach(c => { if (c == null) return; el.append(typeof c === 'string' ? document.createTextNode(c) : c); });
  return el;
}

// ==================== Loading ====================
function spinner() { const s = document.createElement('span'); s.className = 'spinner'; return s; }

// ==================== Tab Switching ====================
function switchTab(name) {
  document.querySelectorAll('.app-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${name}`));
  if (name === 'config') renderConfig();
  else if (name === 'search') renderSearch();
  else if (name === 'generate') renderGenerate();
  else if (name === 'drafts') renderDrafts();
}

// ==================== Config Tab ====================
async function renderConfig() {
  const panel = document.getElementById('tab-config');
  panel.innerHTML = '<div class="empty-state"><span class="spinner"></span></div>';

  try {
    const [keywords, config, account] = await Promise.all([
      api.get('/api/keywords'),
      api.get('/api/config'),
      api.get('/api/account'),
    ]);

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="section-title">🔑 关键词管理 <span style="color:#999;font-weight:400;font-size:12px">(${keywords.length}/10)</span></div>
          <div class="flex-gap mb-8">
            <input type="text" id="kw-input" class="input" placeholder="输入关键词后回车" style="flex:1" maxlength="20">
            <button class="btn btn-primary btn-sm" id="kw-add-btn">添加</button>
          </div>
          <div id="kw-list">${keywords.map(k => `
            <span class="keyword-tag">${esc(k.keyword)}<span class="kw-del" data-id="${k.id}">&times;</span></span>
          `).join('') || '<span style="color:#ccc;font-size:12px">暂无关键词</span>'}</div>
        </div>
        <div class="card">
          <div class="section-title">📝 领域描述</div>
          <textarea id="cfg-domain" class="textarea" rows="3">${esc(config.DOMAIN_DESCRIPTION || '')}</textarea>
          <div class="mt-8">
            <button class="btn btn-primary btn-sm" id="cfg-save-btn">保存描述</button>
          </div>
        </div>
      </div>
      <div class="grid-2">
        <div class="card">
          <div class="section-title">🤖 文字AI <span style="font-size:11px;color:#999;font-weight:400">(判别/改写)</span></div>
           <div class="form-group"><label>API Key</label><input type="password" id="cfg-apikey" class="input" value="" placeholder="${config.AI_API_KEY ? '已配置（重新输入可覆盖）' : 'sk-...'}"></div>
          <div class="form-group"><label>API 地址</label><input type="text" id="cfg-baseurl" class="input" value="${esc(config.AI_BASE_URL || '')}" placeholder="https://api.openai.com/v1"></div>
          <div class="form-group"><label>模型</label><input type="text" id="cfg-model" class="input" value="${esc(config.AI_MODEL || '')}" placeholder="gpt-4o-mini / deepseek-chat"></div>
        </div>
        <div class="card">
          <div class="section-title">🖼 图片AI <span style="font-size:11px;color:#999;font-weight:400">(配图生成 / 支持多厂商)</span></div>
          <div class="form-group"><label>图片API Key</label><input type="password" id="cfg-img-apikey" class="input" value="" placeholder="${config.IMAGE_API_KEY ? '已配置（重新输入可覆盖）' : '留空则复用文字AI Key'}"></div>
          <div class="form-group"><label>图片API 地址</label><input type="text" id="cfg-img-baseurl" class="input" value="${esc(config.IMAGE_BASE_URL || '')}" placeholder="OpenAI: 留空 / 通义Wan: 填入DashScope完整地址"></div>
          <div class="form-group"><label>绘图模型</label><input type="text" id="cfg-imgmodel" class="input" value="${esc(config.IMAGE_MODEL || '')}" placeholder="dall-e-3 / wan2.7-image-pro"></div>
          <div class="form-group"><label>图片尺寸</label><input type="text" id="cfg-imgsize" class="input" value="${esc(config.IMAGE_SIZE || '')}" placeholder="OpenAI:1024x1024 / Wan:2K(1K/2K/4K)"></div>
          <div style="font-size:11px;color:#888;line-height:1.6;margin-bottom:8px">
            💡 <b>通义万相Wan2.7</b>：API地址填完整URL <code>https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation</code>，模型选 <code>wan2.7-image-pro</code>（4K）或 <code>wan2.7-image</code>（2K），尺寸填 <code>2K</code> 或 <code>4K</code>。<br>
            系统自动识别URL中的<code>dashscope</code>切换调用格式。
          </div>
          <button class="btn btn-primary btn-sm" id="cfg-ai-save">保存AI配置</button>
        </div>
        <div class="card">
          <div class="section-title">🔗 账号绑定</div>
          <div class="mb-8">
            ${account.bound
              ? '<span class="badge badge-success">已绑定</span> <span class="badge badge-info">' + esc(account.mode || 'cookie') + '</span> <span style="font-size:11px;color:#999">' + fmtDate(account.updated_at) + '</span>'
              : '<span class="badge badge-warning">未绑定</span>'}
          </div>
          <div class="flex-gap mb-8">
            <button class="btn btn-primary btn-sm" id="acct-open-browser">打开登录浏览器</button>
            <button class="btn btn-outline btn-sm" id="acct-check-browser">验证登录状态</button>
            <button class="btn btn-outline btn-sm" id="acct-unbind">清除绑定</button>
          </div>
          <div style="font-size:11px;color:#888;line-height:1.6;margin-bottom:12px">
            推荐使用浏览器会话：弹出的浏览器里分别登录 <code>xiaohongshu.com</code> 和 <code>creator.xiaohongshu.com</code>，系统会复用本地会话发布。
          </div>
          <div class="form-group"><label>小红书Cookie</label><textarea id="acct-cookie" class="textarea" rows="3" placeholder="在 xiaohongshu.com 按F12→Console→输入 document.cookie→回车→复制结果"></textarea></div>
          <div style="font-size:11px;color:#fa8c16;margin-bottom:10px;line-height:1.6">
            Cookie 方式保留为兜底方案，但真实发布优先使用上方浏览器会话。
          </div>
          <div class="flex-gap">
            <button class="btn btn-secondary btn-sm" id="acct-bind">绑定Cookie兜底</button>
          </div>
        </div>
      </div>
    `;

    // Event handlers
    document.getElementById('kw-add-btn').onclick = addKeyword;
    document.getElementById('kw-input').onkeydown = e => { if (e.key === 'Enter') addKeyword(); };
    panel.querySelectorAll('.kw-del').forEach(el => el.onclick = () => removeKeyword(el.dataset.id));
    document.getElementById('cfg-save-btn').onclick = async () => {
      await api.put('/api/config', { DOMAIN_DESCRIPTION: document.getElementById('cfg-domain').value });
      toast('领域描述已保存', 'success');
    };
    document.getElementById('cfg-ai-save').onclick = async () => {
      await api.put('/api/config', {
        AI_API_KEY: document.getElementById('cfg-apikey').value,
        AI_BASE_URL: document.getElementById('cfg-baseurl').value,
        AI_MODEL: document.getElementById('cfg-model').value,
        IMAGE_API_KEY: document.getElementById('cfg-img-apikey').value,
        IMAGE_BASE_URL: document.getElementById('cfg-img-baseurl').value,
        IMAGE_MODEL: document.getElementById('cfg-imgmodel').value,
        IMAGE_SIZE: document.getElementById('cfg-imgsize').value,
      });
      toast('AI配置已保存', 'success');
    };
    document.getElementById('acct-bind').onclick = bindAccount;
    document.getElementById('acct-unbind').onclick = unbindAccount;
    document.getElementById('acct-open-browser').onclick = openLoginBrowser;
    document.getElementById('acct-check-browser').onclick = checkBrowserSession;
  } catch (e) {
    panel.innerHTML = `<div class="empty-state">❌ 加载失败: ${esc(e.message)}</div>`;
  }
}

async function addKeyword() {
  const input = document.getElementById('kw-input');
  const kw = input.value.trim();
  if (!kw) return;
  try {
    await api.post('/api/keywords', { keyword: kw });
    input.value = '';
    toast(`已添加关键词: ${kw}`, 'success');
    renderConfig();
  } catch (e) { toast(e.message, 'error'); }
}

async function removeKeyword(id) {
  try {
    await api.del(`/api/keywords/${id}`);
    toast('已删除关键词', 'info');
    renderConfig();
  } catch (e) { toast(e.message, 'error'); }
}

async function bindAccount() {
  const cookie = document.getElementById('acct-cookie').value.trim();
  if (!cookie) return toast('请填写Cookie', 'error');
  try {
    await api.post('/api/account', { cookie });
    toast('账号绑定成功', 'success');
    renderConfig();
  } catch (e) { toast(e.message, 'error'); }
}

async function unbindAccount() {
  try {
    await api.del('/api/account');
    toast('已解绑账号', 'info');
    renderConfig();
  } catch (e) { toast(e.message, 'error'); }
}

async function openLoginBrowser() {
  try {
    await api.post('/api/account/browser/open');
    toast('登录浏览器已打开，请完成小红书和创作者平台登录', 'success');
    renderConfig();
  } catch (e) { toast('打开失败: ' + e.message, 'error'); }
}

async function checkBrowserSession() {
  try {
    const result = await api.get('/api/account/browser/status');
    if (result.creatorLoggedIn) toast('创作者平台登录状态有效', 'success');
    else toast('创作者平台未登录，请在登录浏览器中完成登录', 'error');
    renderConfig();
  } catch (e) { toast('验证失败: ' + e.message, 'error'); }
}

// ==================== Search Tab ====================
let selectedSourcePosts = new Set();

async function renderSearch() {
  const panel = document.getElementById('tab-search');
  panel.innerHTML = '<div class="empty-state"><span class="spinner"></span></div>';

  try {
    const [posts, keywords, account] = await Promise.all([
      api.get('/api/search'),
      api.get('/api/keywords'),
      api.get('/api/account'),
    ]);

    const cookieStatus = account.bound
      ? '<span class="badge badge-success">已绑定Cookie</span>'
      : '<span class="badge badge-error">未绑定Cookie → 模拟数据</span>';

    panel.innerHTML = `
      <div class="card">
        <div class="flex-between mb-16">
          <div class="section-title" style="margin-bottom:0">🔍 搜索发现</div>
          <div class="flex-gap">
            ${cookieStatus}
            ${keywords.length === 0 ? '<span style="color:#fa8c16;font-size:12px">⚠️ 请先在配置页添加关键词</span>' : ''}
            <span id="source-selected-count" style="font-size:12px;color:#999">已选 0 条</span>
            <button class="btn btn-outline" id="select-all-sources-btn" ${posts.length === 0 ? 'disabled' : ''}>全选</button>
            <button class="btn btn-success" id="generate-selected-btn" disabled>✨ 生成新帖</button>
            <button class="btn btn-outline" id="clear-search-btn" ${posts.length === 0 ? 'disabled' : ''}>清除旧数据</button>
            <button class="btn btn-primary" id="search-btn" ${keywords.length === 0 ? 'disabled' : ''}>
              🔍 立即搜索 (${keywords.length}个关键词)
            </button>
          </div>
        </div>
        <div style="font-size:12px;color:#999">
          当前关键词: ${keywords.map(k => `<span class="badge badge-red">${esc(k.keyword)}</span>`).join(' ') || '无'}
        </div>
      </div>
      <div id="search-results">
        ${renderPostList(posts)}
      </div>
    `;

    panel.querySelector('#search-btn').onclick = doSearch;
    panel.querySelector('#generate-selected-btn').onclick = generateFromSelected;
    panel.querySelector('#clear-search-btn').onclick = clearSearchPosts;
    panel.querySelector('#select-all-sources-btn').onclick = toggleSelectAllSources;
    attachSourceSelectionHandlers(panel);
    updateSourceSelectionUI();
  } catch (e) {
    panel.innerHTML = `<div class="empty-state">❌ ${esc(e.message)}</div>`;
  }
}

function renderPostList(posts) {
  if (!posts || posts.length === 0) return '<div class="empty-state"><span class="icon">📭</span><br>暂无搜索结果，点击上方按钮开始搜索</div>';

  return posts.map(p => `
    <div class="post-card source-post-card ${selectedSourcePosts.has(p.id) ? 'selected' : ''}">
      <div class="source-checkbox-wrap">
        <input type="checkbox" class="source-checkbox-input" data-id="${p.id}" ${selectedSourcePosts.has(p.id) ? 'checked' : ''}>
      </div>
      <img src="${esc(p.cover_url)}" alt="" loading="lazy" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2290%22 height=%2290%22><rect fill=%22%23f0f0f0%22 width=%2290%22 height=%2290%22/><text x=%2230%22 y=%2250%22 fill=%22%23ccc%22 font-size=%2212%22>无图</text></svg>'">
      <div class="post-card-body">
        <div class="post-card-title">${esc(p.title)}</div>
        <div class="post-card-meta">
          <span>👍 ${fmtLikes(p.likes)}</span>
          <span>✍️ ${esc(p.author)}</span>
          <span class="badge badge-info">${esc(p.matched_keyword || '')}</span>
          ${p.confidence !== null
            ? (p.domain_match
              ? '<span class="badge badge-success">✅ 匹配 ' + (p.confidence * 100).toFixed(0) + '%</span>'
              : '<span class="badge badge-warning">❌ 不匹配 ' + (p.confidence * 100).toFixed(0) + '%</span>')
            : '<span class="badge badge-info">⏳ 待分类</span>'}
        </div>
        <div class="post-card-summary">${esc(p.summary || '')}</div>
      </div>
    </div>
  `).join('');
}

function attachSourceSelectionHandlers(scope = document) {
  scope.querySelectorAll('.source-checkbox-input').forEach(cb => {
    cb.onchange = function() {
      if (this.checked) selectedSourcePosts.add(this.dataset.id);
      else selectedSourcePosts.delete(this.dataset.id);
      const card = this.closest('.source-post-card');
      if (card) card.classList.toggle('selected', this.checked);
      updateSourceSelectionUI();
    };
  });
}

function updateSourceSelectionUI() {
  const count = selectedSourcePosts.size;
  document.querySelectorAll('#source-selected-count').forEach(el => { el.textContent = `已选 ${count} 条`; });
  document.querySelectorAll('#generate-selected-btn').forEach(btn => {
    btn.disabled = count === 0;
    btn.textContent = `✨ 生成新帖${count ? ` (${count})` : ''}`;
  });
  document.querySelectorAll('#select-all-sources-btn').forEach(btn => {
    const checkboxes = Array.from(document.querySelectorAll('#search-results .source-checkbox-input'));
    const allSelected = checkboxes.length > 0 && checkboxes.every(cb => selectedSourcePosts.has(cb.dataset.id));
    btn.textContent = allSelected ? '取消全选' : '全选';
  });
}

async function generateFromSelected() {
  if (selectedSourcePosts.size === 0) return toast('请先选择素材帖子', 'error');
  const ids = Array.from(selectedSourcePosts);
  document.querySelectorAll('#generate-selected-btn').forEach(btn => {
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> 生成中...';
  });
  try {
    const result = await api.post('/api/generate', { postIds: ids });
    selectedSourcePosts.clear();
    if (result.image_error) toast('文案已生成，封面生成失败，可在草稿中重试: ' + result.image_error, 'error');
    else toast(result.reused ? '已存在相同来源草稿' : '新帖和封面已生成', 'success');
    switchTab('drafts');
  } catch (e) {
    toast('生成失败: ' + e.message, 'error');
    updateSourceSelectionUI();
  }
}

async function doSearch() {
  const btn = document.getElementById('search-btn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> 搜索中...';

  try {
    const result = await api.post('/api/search');
    const modeLabel = result.searchMode === 'real' ? '🌐 真实爬取' :
      result.searchMode === 'real_session' ? '🌐 浏览器会话真实爬取' :
      result.searchMode === 'mock_invalid_cookie' ? '⚠️ Cookie缺少web_session→请重新登录获取' :
      result.searchMode === 'mock_fallback' ? '⚠️ 爬取失败→模拟' : '📋 模拟数据';
    toast(`${modeLabel} — 找到 ${result.total} 条帖子`, ['real', 'real_session'].includes(result.searchMode) ? 'success' : 'info');
    document.getElementById('search-results').innerHTML = renderPostList(result.posts);
    attachSourceSelectionHandlers(document.getElementById('search-results'));
    updateSourceSelectionUI();
  } catch (e) {
    toast(e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '🔍 立即搜索';
  }
}

function toggleSelectAllSources() {
  const checkboxes = Array.from(document.querySelectorAll('#search-results .source-checkbox-input'));
  if (checkboxes.length === 0) return;
  const allSelected = checkboxes.every(cb => selectedSourcePosts.has(cb.dataset.id));

  checkboxes.forEach(cb => {
    if (allSelected) selectedSourcePosts.delete(cb.dataset.id);
    else selectedSourcePosts.add(cb.dataset.id);
    cb.checked = !allSelected;
    const card = cb.closest('.source-post-card');
    if (card) card.classList.toggle('selected', cb.checked);
  });

  updateSourceSelectionUI();
}

async function clearSearchPosts() {
  if (!confirm('确认清除所有旧搜索结果？草稿、账号和配置不会被删除。')) return;
  try {
    await api.del('/api/search');
    selectedSourcePosts.clear();
    toast('旧搜索结果已清除', 'success');
    renderSearch();
  } catch (e) {
    toast('清除失败: ' + e.message, 'error');
  }
}

// ==================== Generate Tab ====================
async function renderGenerate() {
  const panel = document.getElementById('tab-generate');
  panel.innerHTML = '<div class="empty-state"><span class="spinner"></span></div>';

  try {
    const [posts, drafts] = await Promise.all([
      api.get('/api/search'),
      api.get('/api/drafts'),
    ]);

    const unclassified = posts.filter(p => p.confidence === null);
    const matched = posts.filter(p => p.domain_match === true);

    panel.innerHTML = `
      <div class="card">
        <div class="flex-between mb-16">
          <div class="section-title" style="margin-bottom:0">✨ 内容创作</div>
          <div class="flex-gap">
            ${unclassified.length > 0 ? `<button class="btn btn-primary btn-sm" id="classify-all-btn">🤖 AI判别 (${unclassified.length}条)</button>` : ''}
            <span id="source-selected-count" style="font-size:12px;color:#999">已选 0 条</span>
            <button class="btn btn-success btn-sm" id="generate-selected-btn" disabled>✨ 生成新帖</button>
            <span style="font-size:12px;color:#999">匹配 ${matched.length} 条</span>
          </div>
        </div>
        <div style="font-size:12px;color:#999">从下方搜索内容中选择一个或多个素材，系统会综合生成一篇新的原创笔记。</div>
      </div>
      <div id="generate-posts">${renderPostList(posts)}</div>
      <div class="card mt-16">
        <div class="section-title">已生成草稿</div>
        ${renderGeneratedDrafts(drafts)}
      </div>
    `;

    if (unclassified.length > 0) {
      panel.querySelector('#classify-all-btn').onclick = classifyAll;
    }
    panel.querySelector('#generate-selected-btn').onclick = generateFromSelected;
    attachSourceSelectionHandlers(panel);
    updateSourceSelectionUI();

    panel.querySelectorAll('[data-action]').forEach(el => {
      el.onclick = function() {
        const action = this.dataset.action;
        const draftId = this.dataset.draftId;
        if (action === 'generate-image') generateImageForDraft(draftId);
        else if (action === 'save-draft') saveDraftContent(draftId);
        else if (action === 'regenerate-image') regenerateImageForDraft(draftId);
      };
    });
  } catch (e) {
    panel.innerHTML = `<div class="empty-state">❌ ${esc(e.message)}</div>`;
  }
}

function renderGeneratedDrafts(drafts) {
  if (!drafts || drafts.length === 0) return '<div class="empty-state">暂无草稿，请先选择素材生成新帖</div>';
  return drafts.map(d => {
    const sources = Array.isArray(d.source_snapshot) ? d.source_snapshot : [];
    const sourceTitles = sources.map(s => s.title).filter(Boolean).slice(0, 3).join(' / ');
    return `<div class="post-card" style="flex-direction:column">
      <div class="flex-between mb-8">
        <div>
          <span class="post-card-title" style="display:inline">${esc(d.title || '无标题')}</span>
          <span class="badge badge-info" style="margin-left:6px">${sources.length || (d.post_id ? 1 : 0)} 个来源</span>
        </div>
        <span style="font-size:11px;color:#999">${fmtDate(d.updated_at)}</span>
      </div>
      ${sourceTitles ? `<div style="font-size:12px;color:#999;margin-bottom:8px">来源：${esc(sourceTitles)}</div>` : ''}
      ${renderDraftInline(d)}
    </div>`;
  }).join('');
}

function renderGeneratePosts(posts, draftMap) {
  if (!posts || posts.length === 0) return '<div class="empty-state"><span class="icon">📭</span><br>暂无帖子，请先去搜索</div>';

  let html = '';
  for (const p of posts) {
    const draft = draftMap[p.xhs_id];

    html += `<div class="post-card" style="flex-direction:column">
      <div class="flex-between mb-8">
        <div>
          <span class="post-card-title" style="display:inline">${esc(p.title)}</span>
          <span class="badge badge-info" style="margin-left:6px">${esc(p.matched_keyword || '')}</span>
          ${p.confidence !== null ? (p.domain_match ? '<span class="badge badge-success">匹配 ' + (p.confidence * 100).toFixed(0) + '%</span>' : '<span class="badge badge-warning">不匹配</span>') : '<span class="badge badge-info">待判别</span>'}
        </div>
        <span style="font-size:11px;color:#999">👍 ${fmtLikes(p.likes)} · ${esc(p.author)}</span>
      </div>
      <div style="font-size:12px;color:#777;margin-bottom:10px">${esc(p.summary || '').substring(0, 200)}</div>`;

    if (p.domain_match && !draft) {
      html += `<button class="btn btn-primary btn-sm" data-action="generate-draft" data-post-id="${p.id}">🤖 AI改写 + 生成配图</button>`;
    } else if (draft) {
      html += renderDraftInline(draft, p);
    } else if (p.confidence !== null && !p.domain_match) {
      html += '<span class="badge badge-warning">领域不匹配，已过滤</span>';
    } else {
      html += '<span style="font-size:12px;color:#999">等待AI判别...</span>';
    }

    html += '</div>';
  }
  return html || '<div class="empty-state">暂无内容</div>';
}

function renderDraftInline(draft, post) {
  const statusLabels = { rewriting: '改写中…', generating_image: '配图生成中…', ready: '✅ 就绪', published: '📤 已发布' };
  const statusBadge = draft.status === 'ready' ? 'badge-success' : draft.status === 'published' ? 'badge-info' : 'badge-warning';

  let html = `<div class="editor-panel">
    <div class="flex-between mb-8">
      <span class="badge ${statusBadge}">${statusLabels[draft.status] || draft.status}</span>
      <span style="font-size:11px;color:#999">${fmtDate(draft.updated_at)}</span>
    </div>`;

  html += `<div class="form-group"><label>标题</label><textarea class="textarea" id="edit-title-${draft.id}" rows="1" style="min-height:36px;font-weight:600">${esc(draft.title || '')}</textarea></div>`;
  html += `<div class="form-group"><label>正文</label><textarea class="textarea" id="edit-content-${draft.id}" rows="4">${esc(draft.content || '')}</textarea></div>`;

  if (draft.image_url) {
    html += `<div class="img-preview-wrap"><img src="${esc(draft.image_url)}" alt="配图预览" onerror="this.style.display='none'"><div style="font-size:11px;color:#999;margin-top:4px">${esc(draft.image_desc || '')}</div></div>`;
  }

  html += '<div class="flex-gap mt-8">';
  html += `<button class="btn btn-primary btn-sm" data-action="save-draft" data-draft-id="${draft.id}">💾 保存修改</button>`;
  html += `<button class="btn btn-outline btn-sm" data-action="generate-image" data-draft-id="${draft.id}" ${draft.status === 'published' ? 'disabled' : ''}>🎨 ${draft.image_url ? '重新生成配图' : '生成配图'}</button>`;
  html += '</div>';

  if (draft.note_url) {
    html += `<div class="mt-8" style="font-size:12px;color:#1890ff">📎 已发布: <a href="${esc(draft.note_url)}" target="_blank" style="color:#1890ff">${esc(draft.note_url)}</a></div>`;
  }

  html += '</div>';
  return html;
}

async function classifyAll() {
  const btn = document.getElementById('classify-all-btn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> 判别中...';

  try {
    const result = await api.post('/api/classify/batch');
    toast(`判别完成: ${result.total}条, 匹配${result.matched}条`, 'success');
    renderGenerate();
  } catch (e) {
    toast(e.message, 'error');
    btn.disabled = false;
    btn.textContent = '🤖 AI判别';
  }
}

async function generateDraft(postId) {
  toast('正在AI改写文案...', 'info');
  try {
    const draft = await api.post(`/api/rewrite/${postId}`);
    toast('文案改写完成，正在生成配图...', 'info');
    try {
      await api.post(`/api/image/${draft.id}`);
      toast('配图已生成！', 'success');
    } catch (e) {
      toast('配图生成失败: ' + e.message, 'error');
    }
    renderGenerate();
  } catch (e) {
    toast('改写失败: ' + e.message, 'error');
  }
}

async function generateImageForDraft(draftId) {
  const btn = document.querySelector(`[data-action="generate-image"][data-draft-id="${draftId}"]`);
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> 生成中...'; }
  try {
    await api.post(`/api/image/${draftId}`);
    toast('配图已生成', 'success');
    renderGenerate();
  } catch (e) {
    toast('配图生成失败: ' + e.message, 'error');
    if (btn) { btn.disabled = false; btn.textContent = '🎨 生成配图'; }
  }
}

async function saveDraftContent(draftId) {
  const title = document.getElementById(`edit-title-${draftId}`)?.value;
  const content = document.getElementById(`edit-content-${draftId}`)?.value;
  try {
    await api.put(`/api/rewrite/${draftId}`, { title, content });
    toast('内容已保存', 'success');
  } catch (e) {
    toast('保存失败: ' + e.message, 'error');
  }
}

async function regenerateImageForDraft(draftId) {
  await generateImageForDraft(draftId);
}

// ==================== Drafts Tab ====================
let selectedDrafts = new Set();

async function renderDrafts() {
  const panel = document.getElementById('tab-drafts');
  panel.innerHTML = '<div class="empty-state"><span class="spinner"></span></div>';

  try {
    const drafts = await api.get('/api/drafts');
    selectedDrafts.clear();

    panel.innerHTML = `
      <div class="card">
        <div class="flex-between mb-16">
          <div class="section-title" style="margin-bottom:0">📝 草稿箱 (${drafts.length})</div>
          <div class="flex-gap">
            <button class="btn btn-outline btn-sm" id="draft-select-all">全选</button>
            <button class="btn btn-primary btn-sm" id="draft-publish-btn" disabled>📤 发布选中 (0)</button>
          </div>
        </div>
      </div>
      <div id="drafts-list">${renderDraftList(drafts)}</div>
      ${drafts.filter(d => d.status === 'ready').length > 0 ? `
      <div class="sticky-bar" style="position:sticky;bottom:20px;background:#fff;padding:14px 20px;border-radius:12px;box-shadow:0 -1px 6px rgba(0,0,0,.06);margin-top:16px;display:flex;justify-content:space-between;align-items:center;gap:12px">
        <span id="draft-count" style="font-size:13px;color:#999">已选 0 个草稿</span>
        <button class="btn btn-primary btn-lg" id="publish-btn" disabled>📤 发布选中</button>
      </div>` : ''}
    `;

    document.getElementById('draft-select-all').onclick = () => toggleSelectAll(drafts);
    document.getElementById('draft-publish-btn').onclick = publishSelected;
    document.getElementById('publish-btn') && (document.getElementById('publish-btn').onclick = publishSelected);

    document.querySelectorAll('.draft-checkbox-input').forEach(cb => {
      cb.onchange = function() {
        if (this.checked) selectedDrafts.add(this.dataset.id);
        else selectedDrafts.delete(this.dataset.id);
        updatePublishUI();
      };
    });

    document.querySelectorAll('.draft-card').forEach(card => {
      card.onclick = function(e) {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON' || e.target.tagName === 'A') return;
        const cb = this.querySelector('.draft-checkbox-input');
        cb.checked = !cb.checked;
        cb.onchange();
        this.classList.toggle('selected', cb.checked);
      };
    });
  } catch (e) {
    panel.innerHTML = `<div class="empty-state">❌ ${esc(e.message)}</div>`;
  }
}

function renderDraftList(drafts) {
  if (!drafts || drafts.length === 0) return '<div class="empty-state"><span class="icon">📝</span><br>暂无草稿，请在"内容创作"页生成</div>';

  return drafts.map(d => `
    <div class="draft-card ${selectedDrafts.has(d.id) ? 'selected' : ''}">
      <div class="draft-card-checkbox">
        <input type="checkbox" class="draft-checkbox-input" data-id="${d.id}" ${selectedDrafts.has(d.id) ? 'checked' : ''} ${d.status !== 'ready' ? 'disabled' : ''}>
      </div>
      ${d.image_url ? `<img src="${esc(d.image_url)}" alt="" loading="lazy" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2280%22 height=%2280%22><rect fill=%22%23f0f0f0%22 width=%2280%22 height=%2280%22/><text x=%2215%22 y=%2245%22 fill=%22%23ccc%22>无图</text></svg>'">` : '<div style="width:80px;height:80px;border-radius:8px;background:#f5f5f5;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:24px;color:#ddd">🖼</div>'}
      <div class="draft-card-info">
        <div class="draft-card-title">${esc(d.title || '无标题')}</div>
        <div class="draft-card-meta">
          <span>${fmtDate(d.created_at)}</span>
          ${d.status === 'ready' ? '<span class="badge badge-success">✅ 可发布</span>' :
            d.status === 'published' ? '<span class="badge badge-info">📤 已发布</span>' :
            d.status === 'rewriting' ? '<span class="badge badge-warning">⏳ 待改写</span>' :
            d.status === 'generating_image' ? '<span class="badge badge-warning">🎨 待生成配图</span>' :
            '<span class="badge badge-warning">' + d.status + '</span>'}
        </div>
        ${d.note_url ? `<div class="draft-card-note">🔗 <a href="${esc(d.note_url)}" target="_blank" style="color:#1890ff">${esc(d.note_url)}</a></div>` : ''}
      </div>
    </div>
  `).join('');
}

function toggleSelectAll(drafts) {
  const ready = drafts.filter(d => d.status === 'ready');
  const allSelected = ready.every(d => selectedDrafts.has(d.id));

  if (allSelected) {
    ready.forEach(d => selectedDrafts.delete(d.id));
  } else {
    ready.forEach(d => selectedDrafts.add(d.id));
  }

  document.querySelectorAll('.draft-checkbox-input').forEach(cb => {
    cb.checked = selectedDrafts.has(cb.dataset.id);
  });
  document.querySelectorAll('.draft-card').forEach(card => {
    const cb = card.querySelector('.draft-checkbox-input');
    card.classList.toggle('selected', cb && cb.checked);
  });
  updatePublishUI();
}

function updatePublishUI() {
  const count = selectedDrafts.size;
  const btn1 = document.getElementById('draft-publish-btn');
  const btn2 = document.getElementById('publish-btn');
  const label = document.getElementById('draft-count');

  if (btn1) { btn1.disabled = count === 0; btn1.textContent = `📤 发布选中 (${count})`; }
  if (btn2) { btn2.disabled = count === 0; btn2.textContent = `📤 发布选中 (${count})`; }
  if (label) label.textContent = `已选 ${count} 个草稿`;
}

async function publishSelected() {
  if (selectedDrafts.size === 0) return;

  const ids = Array.from(selectedDrafts);
  const btns = document.querySelectorAll('#publish-btn, #draft-publish-btn');
  btns.forEach(b => { b.disabled = true; b.innerHTML = '<span class="spinner"></span> 发布中...'; });

  try {
    const results = await api.post('/api/publish', { draftIds: ids });
    const success = results.filter(r => r.success).length;
    const fail = results.filter(r => !r.success).length;
    toast(`发布完成: ${success}成功, ${fail}失败`, success > 0 ? 'success' : 'error');
    selectedDrafts.clear();
    renderDrafts();
  } catch (e) {
    toast(e.message, 'error');
    btns.forEach(b => { b.disabled = false; b.innerHTML = '📤 发布选中 (' + selectedDrafts.size + ')'; });
  }
}

// ==================== HTML Escape ====================
function esc(s) {
  if (!s) return '';
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ==================== Init ====================
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.app-tab').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  renderConfig();
});
