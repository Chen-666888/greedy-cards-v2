# 贪婪洞窟 · 坑特牌 v2（greedy-cards-v2）

纯静态 ES Module 项目，无构建步骤，改完文件刷新即生效。

- 线上：https://greedy-cards-v2.pages.dev
- 仓库：https://github.com/Chen-666888/greedy-cards-v2

## 目录

```
index.html          入口（含 ?v= 版本号）
style.css           全部样式
src/config.js       常量（12 层循环、回合、出牌、起始金币等）
src/cards.js        牌型、计分、大数结算
src/game.js         流程（开层、战斗、商店、装备、成长）
src/eq.js           装备 / 套装 / 成长数据与统计
src/monsters.js     怪物与 BOSS 顺序
src/num.js          大数格式化（万 / 亿 / 兆 / 京 …）
src/ui.js           渲染与交互
assets/ui/          卡框、元素图标、贴纸图标、卡背
assets/cards/       卡面预制图 plate_<框>_<附魔>_<元素>.png 与怪物图
test/smoke.mjs      冒烟测试（node test/smoke.mjs）
tools/bump.mjs      同步版本号
docs/RUNBOOK.md     手机端接手流程与常见坑
docs/PUSH.md        首次推送到 GitHub
```

## 本地运行

不能用 `file://` 直接打开（ES module 会被 CORS 拦），必须起静态服务器：

```bash
python3 -m http.server 8660      # 然后打开 http://127.0.0.1:8660
# 或 npx serve -l 8660
```

带 `?fresh=1` 会清存档重新开局，调试用。

## 版本号规则

`index.html`、`style.css`、`src/*.js` 里的 `?v=NNN` 必须全部一致，否则浏览器会用旧模块缓存，表现为「改了没生效」。

```bash
node tools/bump.mjs 386     # 一次改完所有文件
```

## 测试与部署

```bash
node test/smoke.mjs         # 期望：smoke ok { floors: 12, boss: 12, ... }
```

部署走 Cloudflare Pages（项目名 `greedy-cards-v2`）。接 Git 后 push 即自动部署；具体步骤和排障见 `docs/RUNBOOK.md`。

## 约定

- 卡面是预制图：`plate_<01|04|05>_<none|atk|int|mp>_<fire|water|wood|light|dark|atk>.png`，尺寸 234×316；点数与贴纸角标由 DOM 叠加，不烤进图里。
- 同部位第 2 件装备按 70% 结算；套装 2/4/5 件触发。
- 成长装备的计数是「本存档」累计，不衰减。
