# EPOCH AI

个人使用的中文 AI 论文研读站。可以按学习路线读经典论文、在网页或本机运行教学实验、自测并复习错题。论文正文和题组保存在项目文件中，学习档案保存在当前浏览器。

## 在线阅读

[打开 EPOCH AI 在线版](https://wzm-epoch.github.io/epoch-ai/)。推送到主分支后，GitHub Actions 会构建并更新在线站点。学习档案保存在各自的浏览器与网址下，可用 JSON 备份在本地版和在线版之间恢复。

## 在 Windows 使用

使用 Node.js 24 或更高版本和 npm。在 PowerShell 中进入项目目录后运行：

```powershell
Set-Location -LiteralPath 'D:\项目\EPOCH AI'
npm.cmd ci
npm.cmd run build
npm.cmd start
```

打开 [http://127.0.0.1:3000](http://127.0.0.1:3000)。构建结果位于 `out/`，启动后可离线阅读站内内容。论文原文等外链需要联网。修改代码时可用 `npm.cmd run dev`，切换到静态站前先按 Ctrl+C 结束开发服务。固定地址使用 127.0.0.1 和端口 3000。换用浏览器、主机名或端口时，可在「学习档案」导出并恢复 JSON。

## 学习流程

- 首页首次进入指向第 01 期。目录可跳到十节中的任意一节。用「标为已读」记录已完成章节，网站会另存最近阅读位置。
- 实验中心标出可在网页运行的项目。实验页提供数据出处、依赖、Python 源码、运行命令和本机基准。网页结果可复制到「我的运行记录」，与状态、笔记和指标一起保存。
- 客观题提交后自动计分。多选题要求完全匹配，开放题提供参考答案供自检。学习档案保留每次提交及当时的判分和题组版本。
- 导入 JSON 会先校验文件并显示当前档案与备份摘要。确认恢复后，备份整体替换当前档案。

## 网页实验

前 30 期中，第 02 期 XOR、第 05 期 Transformer 和第 08–30 期支持浏览器调参和运行。网页使用各期的小样本、公式或模拟来计算核心指标。RoBERTa 和推测采样的网页模拟使用独立的固定随机序列，FlashAttention 使用确定的小矩阵对比分块和稠密算法。Python 脚本包含各期的完整教学对照。

第 01 期决策树、第 03 期 LeNet、第 04 期 ResNet、第 06 期 GPT‑1 和第 07 期 BERT 通过本机 Python 运行，论文页提供对应的交互演示。

## Python 实验

Python 3.13 下从项目根目录运行。可用项目内的虚拟环境安装依赖：

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r experiments/tree-depth/requirements.txt -r experiments/xor/requirements.txt
.\.venv\Scripts\python.exe -m pip install -r experiments/lenet-mnist/requirements.txt --index-url https://download.pytorch.org/whl/cpu

.\.venv\Scripts\python.exe experiments/tree-depth/run.py
.\.venv\Scripts\python.exe experiments/xor/run.py
.\.venv\Scripts\python.exe experiments/transformer-attention/run.py
.\.venv\Scripts\python.exe experiments/gpt1-transfer/run.py
.\.venv\Scripts\python.exe experiments/bert-masked-context/run.py
.\.venv\Scripts\python.exe experiments/roberta-mask-coverage/run.py
.\.venv\Scripts\python.exe experiments/gpt3-context-examples/run.py
.\.venv\Scripts\python.exe experiments/instructgpt-preferences/run.py
.\.venv\Scripts\python.exe experiments/dpo-preference-pairs/run.py
.\.venv\Scripts\python.exe experiments/lora-rank-update/run.py
.\.venv\Scripts\python.exe experiments/rag-evidence-check/run.py
.\.venv\Scripts\python.exe experiments/flashattention-online-softmax/run.py
.\.venv\Scripts\python.exe experiments/r1-verifiable-rewards/run.py
.\.venv\Scripts\python.exe experiments/chinchilla-compute-budget/run.py
.\.venv\Scripts\python.exe experiments/roformer-rotary-position/run.py
.\.venv\Scripts\python.exe experiments/gqa-kv-cache/run.py
.\.venv\Scripts\python.exe experiments/switch-top1-routing/run.py
.\.venv\Scripts\python.exe experiments/qlora-nf4-adapters/run.py
.\.venv\Scripts\python.exe experiments/pagedattention-block-cache/run.py
.\.venv\Scripts\python.exe experiments/speculative-sampling/run.py
.\.venv\Scripts\python.exe experiments/dpr-notice-ranking/run.py
.\.venv\Scripts\python.exe experiments/beir-ranking-metrics/run.py
.\.venv\Scripts\python.exe experiments/lost-in-middle-notices/run.py
.\.venv\Scripts\python.exe experiments/react-notice-tool-loop/run.py
.\.venv\Scripts\python.exe experiments/self-consistency-voting/run.py
.\.venv\Scripts\python.exe experiments/process-supervision-step-audit/run.py
.\.venv\Scripts\python.exe experiments/test-time-budget/run.py
.\.venv\Scripts\python.exe experiments/helm-scenario-audit/run.py
.\.venv\Scripts\python.exe experiments/lenet-mnist/run.py --quick
.\.venv\Scripts\python.exe experiments/resnet-mnist/run.py --quick
```

LeNet 和 ResNet 首次运行下载 MNIST 到 `experiments/data/`。各期实测的环境、参数和逐行输出记录于对应的 `experiment.json`，并在实验详情显示。项目打包分发实验代码和依赖清单，论文原文及数据使用来源链接。

## 内容维护

`content/papers/` 保存每期 MDX 和同名 JSON，`experiments/<id>/` 保存实验设置与脚本。主题、已发布路线与更新记录分别存于 `content/topics.json`、`content/roadmap.json` 和 `content/updates.json`。[后续研读计划](content/planned-roadmap.json) 记录期号、主题分组 `stage`、先修论文 `prerequisiteSlugs`、原论文和计划练习。发布时沿用计划里的 `slug`，学习路线页会自动将该期显示为已发布。构建生成 `src/generated/`、实验下载文件及 `out/`。

1. 新一期使用新期号、`paperId`、`slug`、实验和题组 ID。沿用现有稿件的十节标题及顺序，以 `draft` 起稿。已发布的站内路径和 ID 应一直保留。
2. 核对论文事实及引用定位，用「教学解释」标明简化，用「复现实验」标明教学或原论文复现及运行状态。稿件支持 Markdown、数学公式、带定位的原文引用、数据图表和自测组件。
3. 审核后设为 `published`，填带时区的实际 `publishedAt`，添加路线节点和唯一一条该期第 1 版发布记录。每周目标是北京时间周六 08:00。发布日期按实际时间填写，原论文年份和历史推送日期使用独立字段。
4. 纠错时增加 `contentVersion`，追加一条连续版本的更正记录并提交本地 Git。题库变更时增加题组 `revision`，保留已有题目及选项 ID 的含义。重建同一版本无需新增发布记录。
5. 运行校验、测试和构建。构建成功后才替换当前 `out/`。校验或静态构建失败时，`npm.cmd start` 仍可使用上一成功版本。

```powershell
npm.cmd run validate
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run test:e2e
```

浏览器测试使用本机 Microsoft Edge 和端口 3000 的静态站。若固定端口已有服务，请确认它正在运行本项目的静态版本。迁移差异和本机验收记录见 [验收记录](验收记录.md)。
