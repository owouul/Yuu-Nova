# 技术决策记录：第一阶段

日期：2026-12-25

## 目标

第一阶段只验证两个不依赖账号登录的基础能力：
1. QQ 音乐歌曲搜索；
2. 歌词查询。

本阶段不接入 QQ 账号，不保存 Cookie 或 Token，不实现评论、资料修改或播放控制。

## API 候选与接口文档核验

当前优先调研 [yakult-green-tea/qq-music-api](https://github.com/yakult-green-tea/qq-music-api)，文档适用版本标注为 3.3.9。

已从其公开接口文档核对到：
- 歌曲搜索：GET /search?keyword=歌曲名&type=song&page=1&limit=10
- 歌词查询：GET /getLyric?songmid=歌曲MID&trans=1
- 搜索接口标注为可选登录；歌词接口列在不需要登录的曲库接口中。
- 搜索关键词最多 60 个字符；分页从 1 开始，limit 默认 10、最多 20。
- 搜索可能出现 HTTP 200 但空列表；上游拒绝可能返回 502。文档特别提醒 Serverless 网络出口可能影响搜索结果。
- 歌词支持普通 LRC、格式化歌词和可选翻译；并非所有歌曲都有翻译。

参考：[上游使用文档](https://github.com/yakult-green-tea/qq-music-api/blob/main/docs/README.md)。

## 许可证与来源注意

该仓库在 GitHub 上显示 MIT License，README 同时写明“当前代码仅供学习，不可做商业用途”。在厘清该限制与许可证文本的适用关系前，Yuu-Nova 不复制其源码、不将其作为依赖，也不宣称获得任何额外授权。其 README 说明项目基于 Rain120/qq-music-api 改进，后续如有采用，必须核对并保留所有上游及贡献者归属。

## 运行与部署限制

项目文档提供 Cloudflare Workers 的 Serverless 接入方式，但由宿主负责入口适配、环境变量、CORS、OPTIONS 预检与访问控制。文档也记录 Serverless 下搜索可能返回空结果，因此“能部署”不等于“搜索稳定”。

本项目后续将评估 Cloudflare Workers 作为远程 API / MCP 的运行环境，但先验证基础接口，不先接入账号登录。远程 MCP 可考虑 Streamable HTTP；Cloudflare 官方文档提供相应的远程 MCP Worker 指南。

## 当前结论

接口路径与参数已从公开文档核对，但尚未进行真实运行测试。候选 API 不是公共免费测试服务器；要实际调用，需要由我们自己部署服务或使用经核实、获准使用的测试实例。

下一步：
- 选择部署位置并创建最小匿名测试服务；
- 先验证歌曲搜索；
- 再验证歌词查询；
- 记录实际响应、错误处理和可用性；
- 在验证通过前，不将功能标记为已实现。
