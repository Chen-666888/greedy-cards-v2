# RUNBOOK：手机端（DSH GO）接手坑特牌

电脑不常开，日常改动全部在手机完成。按下面顺序做一次，之后就是「改文件 → push → 上线」。

## 0. 现状

- 线上：https://greedy-cards-v2.pages.dev （Cloudflare Pages，项目名 `greedy-cards-v2`）
- 仓库：https://github.com/Chen-666888/greedy-cards-v2
- 纯静态、无构建：改完文件就能跑

## 1. 一次性迁移（做一次即可）

### 1.1 代码放进 GitHub

在手机的 DSH GO 工作区：

```bash
git init
git add -A
git commit -m "init: 坑特牌 v2"
git branch -M main
git remote add origin https://github.com/Chen-666888/greedy-cards-v2.git
git push -u origin main
```

如果仓库里已有文件，先 `git pull --rebase origin main`。首次推送需要 PAT，见 `docs/PUSH.md`。

### 1.2 Cloudflare Pages 接 Git

Dashboard → Workers & Pages → `greedy-cards-v2` → Settings → Builds & deployments → Connect Git：

- Framework preset：`None`
- Build command：**留空**
- Build output directory：`/`

之后每次 push 到 `main` 会自动部署，手机端不用装 wrangler，也不需要保存 API Token。

## 2. 日常改动流程（手机）

```bash
cd <工作区>/greedy-cards-v2
node tools/bump.mjs 387      # 1) 改版本号（可选但推荐）
# 2) 改代码 / 文案 / 数值
node test/smoke.mjs          # 3) 冒烟（有 node 就跑）
git add -A && git commit -m "fix: ..." && git push
```

1 分钟上线，打开 https://greedy-cards-v2.pages.dev 核对（手机浏览器即可）。

### 没有 Node 时

- `tools/bump.mjs` 可以跳过：手动把 6 个文件里的 `?v=NNN` 改成同一个新数字
  （`index.html`、`style.css`、`src/*.js` 中出现的所有 `?v=`）。
- 冒烟测试跳过，靠线上页面核对。

### 想在手机上本地预览

Termux 或本机 Ubuntu：

```bash
pkg install python     # 或已自带 python3
cd greedy-cards-v2
python -m http.server 8080
```

手机浏览器打开 `http://127.0.0.1:8080`。**不要**直接双击 `index.html`：`file://` 打开会因 ES module 跨域白屏。

## 3. 手机端可安全改的范围

| 类型 | 文件 | 风险 |
|---|---|---|
| 文案 / 名称 / 描述 | `src/ui.js`、`src/game.js`、`src/eq.js`、`index.html` | 低 |
| 数值（伤害、金币、血量、商店价格） | `src/config.js`、`src/cards.js`、`src/game.js`、`src/eq.js` | 低 |
| 布局 / 颜色 / 字号 | `style.css` | 中（注意 `@media` 桌面段） |
| 逻辑（牌型、结算、商店流程） | `src/cards.js`、`src/game.js` | 高，改完必须实测 |
| 卡面 / 素材图 | `assets/ui/`、`assets/cards/` | 高，保持 234×316；改图建议回电脑 |

## 4. 常见坑（都是踩过的）

1. **改了没生效**：`?v=` 没同步。统一跑 bump 后刷新。
2. **白屏、控制台 `Unexpected token`**：`src/*.js` 语法错，或 `import` 里的 `?v=` 与文件实际版本不一致。
3. **`Cannot access 'x' before initialization`**：`const` 声明顺序问题（历史上 `mk` 出现过）。
4. **图片 404**：路径大小写，或引用了不存在的 `plate_*`；卡面共 72 张（3 框 × 4 附魔 × 6 元素）。
5. **商店 / 背包铺满**：桌面宽度约束在 `style.css` 的 `@media (min-width:761px)` 段里，别删。
6. **翻面牌（迷因）**：显示用 `assets/ui/cardback_02.png`，推荐与公式预览都要跳过它（`isHiddenCard()`）。

## 5. 需要回电脑做的

- 批量生成 / 替换卡面图（Python + Pillow 脚本）
- headless 浏览器自动截图回归（`shot2.mjs`，Windows + Edge）
- 部署排障（wrangler 直传、缓存、Pages 构建日志）
