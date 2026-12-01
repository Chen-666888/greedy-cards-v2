# 同步手册（电脑端 ⇄ 手机端 DSH GO）

代码不同步，**GitHub 的 `main` 分支是唯一同步点**；线上产物（`https://greedy-cards-v2.pages.dev`）由 Cloudflare 自动构建，两端共享。

## 手机端开工（每次先做）

```bash
git pull origin main          # 没有 git 就重新下载仓库 zip
node tools/check.mjs          # 确认 本地 v = 线上 v
```

`check.mjs` 输出：

- `✅ 一致`：可以动手；
- `⬇️ 本地落后线上`：先拉取，否则你改的是旧代码；
- `⬆️ 本地领先线上`：上次 push 后构建还没完成，或忘了 push。

## 手机端收工

```bash
node test/smoke.mjs           # 必须通过
node tools/bump.mjs 399       # 版本号 +1（全量替换 ?v=）
git add -A && git commit -m "style: 手感调整 v399"
git pull --rebase origin main # 先同步别人的提交
git push origin main
```

push 后等 30–60 秒，再跑一次 `node tools/check.mjs`，显示 `✅ 一致` 才算上线成功。

## 分工（避免冲突）

| 文件 | 谁改 |
|---|---|
| `style.css`、`index.html` 文案、`src/config.js` 数值常量 | 手机端可改 |
| `src/game.js`、`src/cards.js`、`src/ui.js`、`src/eq.js` | 电脑端为主，手机端改前先问 |
| `assets/**`、`tools/**`、`docs/**` | 电脑端生成，手机端不手改 |

两边都要改同一个文件时：先 push 的一方为准，后一方 `git pull --rebase` 解决冲突再 push。

## 线上核对

- 版本号：设置面板底部 `vNNN`，或 `node tools/check.mjs`
- 资源：`https://greedy-cards-v2.pages.dev/assets/...` 直接访问看是否 200
- 构建记录：Cloudflare Dashboard → Pages → greedy-cards-v2 → Deployments