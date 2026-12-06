# Shadow Tutor

> AI 刚写的代码能跑，但**你**能解释它吗？Shadow Tutor 运行在**你自己的编程 agent 会话里**（支持 Claude Code、Codex 及遵循开放 `SKILL.md` 规范的 agent）。一段 AI 辅助编码结束后，它挑出**那一个**你大概率说不清的承重决策，**先让你预测为什么，再揭晓**，然后在你自己的代码上把“为什么”讲透——包括 AI 当时否决的方案。

[![CI](https://github.com/lzfxxx/shadow-tutor/actions/workflows/ci.yml/badge.svg)](https://github.com/lzfxxx/shadow-tutor/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/shadow-tutor)](https://www.npmjs.com/package/shadow-tutor)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

[English](./README.md) · [中文](./README.zh-CN.md)

![Shadow Tutor 演示：先预测再揭晓](./docs/demo.gif)

*eval 套件实跑产出的未剪辑记录（React `useMemo`，评分 15/16）。查看 React、Python `asyncio`、Django ORM 全部三份完整对话记录：[examples/sample-session.md](./examples/sample-session.md)。*

## 安装

```bash
npx skills add lzfxxx/shadow-tutor
```

正常和 agent 写完一段代码后，输入 `/shadow-tutor`（或直接说“复盘一下我该学什么”）。

<details>
<summary>其他安装方式</summary>

```bash
# Claude Code 插件市场
#   /plugin marketplace add lzfxxx/shadow-tutor
#   /plugin install shadow-tutor@shadow-tutor

# Codex 内直接从仓库安装
#   $skill-installer https://github.com/lzfxxx/shadow-tutor

# npm CLI 安装器（安装到 Claude Code、Codex 或全部）
npx shadow-tutor install            # 或 npx shadow-tutor install cc | codex

# 克隆仓库后运行 shell 安装脚本
git clone https://github.com/lzfxxx/shadow-tutor && cd shadow-tutor
./install.sh                        # 或 ./install.sh cc | ./install.sh codex
```
</details>

## 问题

AI 编程工具让你交付能跑的代码，却不必理解它为什么这样写。学习发生在挣扎里，而 agent 消除了挣扎，结果是能力幻觉和长期依赖。

事后只看 AI 的解释也解决不了问题，因为看过的解释很快会滑走。真正能留下的，是你先押出一个判断、再发现它错在哪里的那一刻。Shadow Tutor 在编码告一段落后按需制造这一刻，不拖慢你的开发节奏。

## 怎么用

正常和 AI 写代码，告一段落后调用 `/shadow-tutor`，它会执行六步：

1. 读取本地知识档案（`~/.shadow-tutor/knowledge.json`），跳过你已经掌握的概念。
2. 默默挑出这次会话里**那一个**你大概率没真懂的承重决策（非显然的设计选择或被悄悄处理掉的坑，从不挑样板代码）。
3. 把真实代码行摆给你，让你**先预测**：为什么这样写？换种写法会坏在哪？然后停下来等你回答。
4. **按你的答案定制揭晓**：确认你答对的部分，补齐你漏掉的部分，并说明 AI 当时否决的方案与理由。
5. 可选做一个 60 秒的小练习，直接改你自己的代码；如果项目有测试，就真跑测试给反馈。
6. 更新知识档案，让下次复盘更深一层，不重复讲同一件事。

一次一个点、一屏讲完、不打分、不施压。“不知道”是很好的回答，因为它当场暴露了真正的盲区。

## 对话示例

节选自 [examples/sample-session.md](./examples/sample-session.md)（`npm run eval` 在 React 种子 fixture 上实跑产出，rubric 评分 15/16）：

> **导师：** 这是我在你 `ProductList` 里做的一个决定：
> ```tsx
> const filtered = useMemo(
>   () => products.filter((p) => p.name.toLowerCase().includes(query.toLowerCase())),
>   [products, query]   // ← 这一行
> );
> ```
> 在我解释之前——依赖数组里 `products` 和 `query` **都有**。为什么要两个？具体点：如果只写 `[query]`，你打字时搜索*感觉上*照样能用。那到底会坏什么、什么时候坏？
>
> **你：**（押一个答案，或者说“不知道”）
>
> **导师：**（精准对着你答案的缺口揭晓，最后一句是：）……依赖数组里每漏一个值，就有一个值被悄悄冻住，等着咬你。

在 [examples/sample-session.md](./examples/sample-session.md) 查看全部三份未剪辑完整记录（React `useMemo`、Python `asyncio.gather`、Django ORM `select_related`）。

## 为什么能这么简单

在会话内调用 Shadow Tutor 时，模型上下文里已经包含这次会话的全部信息：它自己的推理过程、每一次 diff 以及被否决的方案。不需要解析日志，不需要后端服务，不调外部 API，也不消耗额外额度，直接复用你当前的 agent 订阅。

因为 `skills/shadow-tutor/` 遵循开放的 `SKILL.md` Agent Skills 结构，同一份自包含 bundle 同时服务于 Claude Code、Codex 以及兼容的 agent，零分叉。整个产品就是一份教学方法论（[`METHODOLOGY.md`](./skills/shadow-tutor/METHODOLOGY.md)）加上一个带校验的本地知识档案。

## 仓库结构

```
skills/shadow-tutor/        # 产品本体：自包含 skill bundle（所有安装方式原样拷贝）
  SKILL.md                  #   入口：触发条件与 predict-before-reveal 契约
  METHODOLOGY.md            #   教学方法论（调整复盘行为改这里）
  scripts/knowledge.mjs     #   知识档案读写/校验 CLI（防止写坏 JSON）
scripts/                    # node:test 测试套件（npm test）：知识档案、安装器、eval dry-run、同步校验
eval/                       # 教学质量回归测试套件
  run-eval.mjs              #   模拟学生对话 runner：出题 -> 作答 -> 揭晓 -> 评分
  rubric.md                 #   8 个评分维度（满分 16，通过线 >= 13）
  fixtures/{cc,codex}/      #   种子会话（React、Python asyncio、Django ORM）
claude/commands/            # 可选的 Claude Code `/shadow-tutor` 斜杠命令
plugins/ + .claude-plugin/  # 生成的 Claude Code 插件市场布局（node bin/cli.mjs build）
bin/cli.mjs                 # 跨平台安装器与插件构建器（npx shadow-tutor install）
install.sh                  # POSIX shell 安装脚本（英文、幂等）
examples/sample-session.md  # 全部 3 个种子 fixture 的完整未剪辑对话与评分明细
docs/dev/                   # 维护者手册（eval 回归门禁、添加 fixture）
taxonomy.yaml               # 139 个初级工程师概念种子，用于档案聚合
```

## 开发：度量教学质量

最核心的问题是“这场对话到底教没教会”。eval runner 会对每个 fixture 完整跑一轮对话：导师出预测题，模拟的不完美学习者作答，导师按答案定制揭晓，最后由评委按 [eval/rubric.md](./eval/rubric.md) 打分。

```bash
npm test                                # 运行知识档案、安装器、eval dry-run 与同步检查测试
npm run eval:dry                        # 离线组装全部 4 阶段 prompt（不调用模型）
npm run eval                            # 通过 claude -p / codex exec 实跑并按 rubric 打分
node eval/run-eval.mjs --only react     # 只跑匹配的单个 fixture
```

| 种子 Fixture | 领域 | 得分 | 结论 |
|---|---|---:|---|
| `react-search-filter.md` | React `useMemo` 依赖数组 | 15/16 | pass |
| `python-async-gather.md` | Python `asyncio.gather` | 16/16 | pass |
| `django-orm-n-plus-one.md` | Django ORM `select_related` | 15/16 | pass |
| **平均** | **3 个领域** | **15.3/16** | **pass (>= 13)** |

**诚实局限：** 当前 `n = 3`，三个种子 fixture 是手写的贴近真实场景的会话，模拟学习者和评委也都是 LLM。这度量的是教学对话的*形态*，不是真人长期留存效果。真实信号需要真实用户与真实录制会话；欢迎贡献 fixture（见 [CONTRIBUTING.md](./CONTRIBUTING.md)）。

迭代流程：修改 `skills/shadow-tutor/METHODOLOGY.md`，重跑 `npm run eval` 确认所有 fixture 不低于 13/16 且无退化，然后运行 `node bin/cli.mjs build` 同步 `plugins/`（见 [docs/dev/eval-regression.md](./docs/dev/eval-regression.md)）。

## 设计笔记

- **先预测再揭晓就是产品本身。** 直接解释会丢掉学习发生的唯一时刻——你押下的判断与真相之间的落差。其他所有规则（一个点、一屏、绑定真实证据）都是为了守住这一刻。
- **会话内运行、无 hook 依赖。** 事后复盘不需要常驻进程或复杂 hook，skill 直接搭在你的正常会话上。仓库规则与架构约定见 [AGENTS.md](./AGENTS.md)。
- **默认本地隐私。** 复盘与知识档案保存在项目外的 `~/.shadow-tutor/`，无网络请求，无遥测。

## 路线图

- **P1 — 可选自动触发：** 提供可选的 SessionEnd hook 或轻量监听，不侵入核心路径。
- **P2 — 更丰富的 LOCK 练习：** 注入缺陷修复练习与本地 HTML 复盘渲染。
- **P3 — 更深的间隔回忆：** 在当前轻量“到期概念”回调基础上增强跨会话复习。
- **P4 — 独立分析层：** 可选二次分析通道，降低模型自评偏差。

## 许可证

MIT。见 [LICENSE](./LICENSE)。
