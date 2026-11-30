# 自动部署说明

当前部署链路：GitHub -push-> Cloudflare Pages（Git 集成，生产分支 main）。

- 构建命令：留空（纯静态）
- 输出目录：/
- 上线地址：https://greedy-cards-v2.pages.dev

改完代码后：

1. 
ode tools/bump.mjs <版本号>（统一替换所有 `?v=`）
2. git add -A && git commit -m "..." && git push origin main
3. 在 Cloudflare Pages 的 Deployments 里等待新构建，或直接刷新线上验证 `?v=`。

最后一次人工验证：2026-11-30 14:14