# 致谢与第三方项目

Yuu-Nova 区分“调研参考”和“实际依赖”；列入候选不代表已经复制代码或集成。

## 已核实的调研参考

### @yakult-green-tea/qq-music-api

- 来源：[GitHub 仓库](https://github.com/yakult-green-tea/qq-music-api) / [npm 包](https://www.npmjs.com/package/@yakult-green-tea/qq-music-api)
- 本次检索到的版本：3.3.9
- npm 页面列出的许可证：MIT
- 项目说明称其基于 [Rain120/qq-music-api](https://github.com/Rain120/qq-music-api) 改进，因此 Rain120 是必须保留的上游来源。
- 项目说明列出 Node.js、Docker、Vercel、Cloudflare Workers 等运行方式。
- 项目说明同时披露 Serverless 环境下搜索或播放可能受限，QQ 音乐 App 扫码登录在 Serverless 环境需要额外中继，不能假设所有能力都可直接部署。

**Yuu-Nova 当前仅将其作为调研对象，尚未集成该包，也未复制其代码。** 采用前需进一步审查具体版本的许可证文件、依赖许可证、上游变更和运行限制。

## 其他候选项目

以下仍待核实仓库地址、许可证、维护状态和实际适用性，暂不视为依赖：

- `baoozak/qqmusic-mcp` — QQ 音乐 MCP 相关实现候选。
- `mcp-qqmusic` — QQ 音乐搜索、歌词等实现候选。
- `Meting-Agent` — 多音乐平台能力的调研候选。
- `orchidsd/Meting-API-Serverless` — Serverless 部署方向的调研候选。

## 记录原则

- 仅调研参考：说明参考了哪些设计或思路，不暗示获得对方背书。
- 使用依赖：列明依赖名称、版本、来源与许可证。
- 复制或修改代码：保留原文件要求的版权与许可证声明，并明确标记修改内容。
- 尚未核实：不宣称已获得授权或已复用代码。

## 维护者

Yuu — [@owouul](https://github.com/owouul)
