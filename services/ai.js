const config = require('../config');

async function callLLM(messages) {
  const apiKey = config.get('AI_API_KEY');
  if (!apiKey) throw new Error('AI API Key未配置，请在设置中配置');

  const baseUrl = config.get('AI_BASE_URL');
  const model = config.get('AI_MODEL');

  const body = Buffer.from(JSON.stringify({ model, messages, temperature: 0.7 }), 'utf8');
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      Authorization: `Bearer ${apiKey}`,
    },
    body,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`AI调用失败(${res.status}): ${text.substring(0, 300)}`);
  }
  return res.json();
}

function parseJSON(content) {
  try {
    return JSON.parse(content);
  } catch {
    const m = content.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new Error('无法解析AI返回的JSON');
  }
}

async function classifyPost(title, summary) {
  const domain = config.get('DOMAIN_DESCRIPTION');
  const messages = [
    {
      role: 'system',
      content: `你是内容分类专家。判断帖子是否属于指定领域。领域描述：${domain}\n\n只返回JSON：{"confidence":0.0-1.0,"reason":"判断理由"}`,
    },
    { role: 'user', content: `标题：${title}\n内容：${summary}` },
  ];
  const result = await callLLM(messages);
  return parseJSON(result.choices[0].message.content);
}

async function rewritePost(title, summary) {
  const domain = config.get('DOMAIN_DESCRIPTION');
  const messages = [
    {
      role: 'system',
      content: `你是小红书资深文案写手。改写帖子为小红书风格。
要求：
1. 保留核心信息和观点
2. 去个人化，不用"我""本人"等第一人称
3. 标题吸引人，适当用emoji
4. 正文自然流畅，可含emoji和话题标签
5. 总字数≤1000字
6. 风格贴近：${domain}

返回JSON：{"title":"...","content":"..."}`,
    },
    { role: 'user', content: `原标题：${title}\n原文：${summary}` },
  ];
  const result = await callLLM(messages);
  return parseJSON(result.choices[0].message.content);
}

async function synthesizePost(sources) {
  const domain = config.get('DOMAIN_DESCRIPTION');
  const sourceText = sources.map((s, i) => {
    const tags = Array.isArray(s.tags) ? s.tags.join('、') : '';
    return [
      `素材${i + 1}:`,
      `标题：${s.title || '无标题'}`,
      `摘要：${s.summary || '无摘要'}`,
      `作者：${s.author || '未知'}`,
      `匹配关键词：${s.matched_keyword || ''}`,
      `标签：${tags}`,
      `点赞：${s.likes || 0}`,
    ].join('\n');
  }).join('\n\n');

  const messages = [
    {
      role: 'system',
      content: `你是小红书内容策划和文案写手。根据用户选择的一个或多个素材，综合创作一篇新的原创小红书笔记。
要求：
1. 只吸收主题、事实、场景和用户关心点，不逐句改写、不照搬原文
2. 多个素材要提炼共同主题，整合成一篇完整笔记
3. 信息不足时不要编造具体价格、地点、名单、时间等硬事实
4. 标题吸引人，正文自然、有小红书语感，可含emoji和话题标签
5. 总字数≤1000字
6. 风格贴近：${domain}
7. 同时给出适合封面生成的画面描述

只返回JSON：{"title":"...","content":"...","cover_prompt":"..."}`,
    },
    { role: 'user', content: sourceText },
  ];

  const result = await callLLM(messages);
  return parseJSON(result.choices[0].message.content);
}

async function extractImageDescription(content) {
  const messages = [
    { role: 'system', content: '从文案提取配图画面描述，中文，简短描述场景/元素/色调/风格，≤60字。只返回描述文本。' },
    { role: 'user', content: `文案：${content}` },
  ];
  const result = await callLLM(messages);
  return result.choices[0].message.content.trim();
}

async function generateImage(description) {
  const apiKey = config.getImageApiKey();
  if (!apiKey) throw new Error('图片API Key未配置');

  const baseUrl = config.getImageBaseUrl();
  const model = config.get('IMAGE_MODEL');
  const size = config.get('IMAGE_SIZE');
  const isDashScope = baseUrl.includes('dashscope.aliyuncs.com');

  const prompt = `小红书风格配图，ins风，干净清新，${description}`;

  if (isDashScope) {
    // ---- 阿里云 DashScope(Wan2.7) 同步接口 ----
    const body = Buffer.from(JSON.stringify({
      model: model || 'wan2.7-image-pro',
      input: {
        messages: [{ role: 'user', content: [{ text: prompt }] }],
      },
      parameters: {
        size: size || '2K',
        n: 1,
        watermark: false,
      },
    }), 'utf8');

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        Authorization: `Bearer ${apiKey}`,
      },
      body,
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Wan2.7生成失败(${res.status}): ${text.substring(0, 300)}`);
    }

    const result = await res.json();
    // DashScope sync response: output.choices[0].message.content[0].image
    const imageUrl = result?.output?.choices?.[0]?.message?.content?.[0]?.image;
    if (imageUrl) return imageUrl;
    // Fallback: try different response paths
    const url2 = result?.output?.results?.[0]?.url || result?.data?.[0]?.url;
    if (url2) return url2;
    throw new Error(`Wan2.7未返回图片: ${JSON.stringify(result).substring(0, 200)}`);
  } else {
    // ---- OpenAI/DALL-E 兼容接口 ----
    const body = Buffer.from(JSON.stringify({
      model: model || 'dall-e-3',
      prompt,
      n: 1,
      size: size || '1024x1024',
    }), 'utf8');

    const res = await fetch(`${baseUrl}/images/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        Authorization: `Bearer ${apiKey}`,
      },
      body,
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`DALL-E生成失败(${res.status}): ${text.substring(0, 300)}`);
    }

    const result = await res.json();
    return result.data[0].url;
  }
}

module.exports = { classifyPost, rewritePost, synthesizePost, extractImageDescription, generateImage };
