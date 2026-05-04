# XHS Agent MVP

一个面向小红书内容运营的本地 MVP 工具：按关键词搜索小红书内容，选择一个或多个帖子作为素材源，使用 AI 综合生成原创笔记和封面，并通过小红书创作者平台自动发布。

## 功能概览

- 关键词管理：最多维护 10 个搜索关键词。
- 小红书搜索：优先使用真实浏览器会话搜索，失败时回退到模拟数据。
- 多源内容生成：从搜索结果中选择一个或多个帖子，综合生成一篇新笔记。
- AI 封面生成：根据文案和封面提示词生成小红书风格封面。
- 草稿箱：查看、编辑、选择和发布生成后的草稿。
- 浏览器会话发布：使用 Playwright 持久化浏览器会话登录小红书和创作者平台。
- 发布日志：记录发布成功或失败结果，失败时保留截图便于排查。

## 技术栈

- 后端：Node.js、Express
- 前端：Vanilla JavaScript、HTML、CSS
- 浏览器自动化：Playwright
- 数据存储：本地 JSON 文件
- AI 接口：OpenAI-compatible Chat API 和 Image API

## 快速开始

安装依赖：

```bash
npm install
```

启动服务：

```bash
npm start
```

打开：

```text
http://localhost:3000
```

## 核心使用流程

1. 打开配置页，填写文字 AI 和图片 AI 配置。
2. 点击“打开登录浏览器”，在弹出的浏览器中登录：
   - `xiaohongshu.com`
   - `creator.xiaohongshu.com`
3. 回到系统页面，点击“验证登录状态”。
4. 添加关键词并执行搜索。
5. 在搜索结果中勾选一个或多个帖子，也可以使用“全选”。
6. 点击“生成新帖”，系统会生成标题、正文和封面。
7. 进入草稿箱检查内容。
8. 勾选 `ready` 状态草稿并发布。

## 项目结构

```text
server.js                 Express 入口
config.js                 配置读取与覆盖逻辑
store.js                  JSON 数据存储封装
routes/                   API 路由
services/ai.js            AI 分类、综合创作、图片生成
services/xhs-search.js    小红书搜索
services/xhs-session.js   Playwright 持久浏览器会话
services/publisher.js     小红书创作者平台发布
public/app.js             前端 SPA 主逻辑
public/style.css          前端样式
```

## 重要接口

搜索帖子：

```http
POST /api/search
GET /api/search
DELETE /api/search
```

综合生成新帖：

```http
POST /api/generate
```

请求示例：

```json
{
  "postIds": ["post_id_1", "post_id_2"]
}
```

草稿：

```http
GET /api/drafts
PUT /api/rewrite/:draftId
POST /api/image/:draftId
```

账号会话：

```http
POST /api/account/browser/open
GET /api/account/browser/status
DELETE /api/account
```

发布：

```http
POST /api/publish
```

## 数据与隐私

运行时数据会写入 `data/` 目录，包括：

- 搜索结果和草稿数据
- 小红书浏览器登录会话
- 发布失败截图
- 发布日志

这些文件可能包含账号会话、Cookie、AI Key、草稿内容或其他敏感信息，因此默认不应提交到 GitHub。

## 环境变量

支持通过环境变量覆盖本地配置：

```text
AI_API_KEY
AI_BASE_URL
AI_MODEL
IMAGE_API_KEY
IMAGE_BASE_URL
IMAGE_MODEL
IMAGE_SIZE
DOMAIN_DESCRIPTION
ENCRYPTION_KEY
PORT
```

配置优先级：

```text
环境变量 > data/store.json > config.js 默认值
```

## 发布实现说明

发布功能使用 Playwright 打开小红书创作者平台图文发布页：

```text
https://creator.xiaohongshu.com/publish/publish?from=menu&target=image
```

自动执行：

- 点击“上传图片”
- 上传封面图
- 填写标题
- 填写正文
- 点击底部红色“发布”按钮
- 等待发布结果

如果发布失败，可查看 `data/tmp/` 下的截图排查页面状态。

## 注意事项

- 本项目是本地 MVP，不建议直接部署到公网。
- 小红书页面结构可能变化，发布选择器需要按实际页面维护。
- 不要提交 `data/`、`node_modules/`、日志、浏览器 profile 或任何密钥文件。
- 自动发布前建议人工检查草稿内容，避免 AI 内容不准确。
