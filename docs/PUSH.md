# 首次推送到 GitHub（手机端）

仓库：https://github.com/Chen-666888/greedy-cards-v2

前提：手机能跑 `git`（Termux / DSH GO 终端都行），并且有一个 GitHub PAT。
- classic token：勾 `repo`
- fine-grained token：`Contents: Read and write`

## 一、把代码放进去

```bash
cd ~/greedy-cards-v2          # 解压后的项目目录

git init
git config user.name  "Chen"
git config user.email "你的邮箱"
git add -A
git commit -m "init: 坑特牌 v2 (v386)"
git branch -M main
git remote add origin https://github.com/Chen-666888/greedy-cards-v2.git
```

如果仓库在网页上初始化过 README，先合并远程：

```bash
git pull --rebase origin main
```

## 二、推送

```bash
git push -u origin main
```

提示 `Username`：`Chen-666888`
提示 `Password`：粘贴 PAT（输入不显示）

嫌每次输入麻烦：

```bash
git remote set-url origin https://Chen-666888:<PAT>@github.com/Chen-666888/greedy-cards-v2.git
```

PAT 会明文存在 `.git/config`，手机私用可接受，但别把这个文件提交上去。

## 三、验证

```bash
git log --oneline -1
git ls-remote origin
```

或者打开仓库网页，确认 `index.html`、`src/`、`assets/cards/plate_*.png`（72 张）都在。

## 四、常见报错

| 报错 | 原因 | 处理 |
|---|---|---|
| `remote: Support for password authentication was removed` | 用了账号密码 | 改用 PAT |
| `Updates were rejected` | 远程有新提交 | `git pull --rebase origin main` 后再 push |
| `GH013 ... push protection` | 文件里含密钥 | 删掉该文件，或换 fine-grained PAT |
| `file is 100.00 MB` | 单文件超限 | 仓库上限 5MB 更稳，压缩素材 |
| 推送很慢 | 12MB 仓库 + 手机网络 | 换 Wi-Fi，或分批推送 |
