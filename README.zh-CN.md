<div align="center">

<img src="assets/banner.zh-CN.svg" width="100%" alt="ConfusionMergeStudio · 多出来的正确预测，从何而来？">

[English](README.md) · **简体中文** · [下载 ZIP](https://github.com/llwwx/ConfusionMergeStudio/archive/refs/heads/main.zip) · [CI](https://github.com/llwwx/ConfusionMergeStudio/actions/workflows/ci.yml) · [反馈问题](https://github.com/llwwx/ConfusionMergeStudio/issues)

**拆解类别合并带来的准确率增量，追溯被吸收的误判对，无需重新推理。**

</div>

> **1 分钟上手** · [下载并解压](https://github.com/llwwx/ConfusionMergeStudio/archive/refs/heads/main.zip)，双击 [index.html](index.html)，选择 **Example A · Merge trees**。全程离线。
>
> 评估地图图例调整时，把 Oak 和 Pine 合为 Forest。示例 A 中双向误判的 8 + 5 个样本改计为正确，准确率从 **84% 变为 94.4%**。示例 B 保留四类，预测始终相同。

只解释分类体系的变化，不能推断新样本上的准确率。 [查看输入](examples/fixture.json) · [核对结果](examples/merge-impact.json)

[下载演示视频 · 34.2 秒 · 1080p · 3.1 MB](https://github.com/llwwx/ConfusionMergeStudio/releases/download/showcase-20261230/confusion-merge-studio-demo.mp4) · [双语字幕](https://github.com/llwwx/ConfusionMergeStudio/releases/download/showcase-20261230/confusion-merge-studio-demo.vtt) · [实测导出 `merge-impact.json`](https://github.com/llwwx/ConfusionMergeStudio/releases/download/showcase-20261230/merge-impact.json) · [发布页](https://github.com/llwwx/ConfusionMergeStudio/releases/tag/showcase-20261230)

<a href="https://github.com/llwwx/ConfusionMergeStudio/releases/tag/showcase-20261230"><img src="assets/preview.webp" alt="预测没变，准确率为何上升？" width="100%"></a>

解压仓库后，双击 [assets/watch.html](assets/watch.html) 可按章节播放，也可选取已下载的 MP4 离线观看。

<div align="center">

[使用场景](#使用场景) · [快速开始](#快速开始) · [计算方法](#计算方法) · [输入与输出](#输入与输出) · [适用边界](#适用边界) · [开发验证](#开发验证) · [许可](#许可)

</div>

## 使用场景

地图图例变短，也会让准确率看起来更高。示例 A 的预测结果没有改变，准确率却从 84% 升到 94.4%。

- 只合并真实标签所在的行，会让预测列仍沿用旧分类。
- 直接平均类别百分比会忽略各类样本数的差异。
- 把没有分母的指标补成零，会混淆缺席的类别与完全漏检的类别。

<img src="assets/concept.zh-CN.svg" alt="8 个 Oak → Pine 和 5 个 Pine → Oak 都计入 Forest → Forest。" width="960">

## 快速开始

1. [下载并解压 ZIP](https://github.com/llwwx/ConfusionMergeStudio/archive/refs/heads/main.zip)，在解压目录内双击 [index.html](index.html)。页面可独立离线运行，无需安装 Node.js、注册账号或启动服务器。
2. 在 **Example A** 里切换到 **Per truth class**，Forest 召回率为 100%。再选 **Per predicted class**，精确率为 70/72。**Example B** 保留原始四类。
3. 用 **Open JSON** 载入本地 JSON，也可直接修改输入框。点击 **Analyze**，再用 **Download report** 保存 `report.json`。

**读图提示** · 两张小矩阵始终显示计数。星号标出合并后转为正确的误判，**Normalize** 只改变下方明细表。

[示例 A](examples/fixture.json) · [示例 B](examples/variant.json) · [浏览器截图](assets/demo.png)

<img src="assets/demo.zh-CN.svg" alt="Node.js · fixture.json · 合并后准确率 · 118 / 125" width="960">

### 合并隐藏了哪些误判

在 **Example A** 下点击 **Save merge-impact.json**，即可单独下载[示例明细](examples/merge-impact.json)。**Download report** 仍导出原版 v1 报告。

明细按数量从大到小列出改计为正确的真实类别 → 预测类别对。`share` 的分母为原始错误数，原先全对时为 `null`。`gain` 的分母为全部样本。切换归一化方式不会改变计数。

用 Node.js 22 或更高版本在仓库根目录调用 `mergeImpact`，核对示例 A 的 `hidden`，预期输出 `13`。

```sh
node -p "require('./core.cjs').mergeImpact(require('./examples/fixture.json')).hidden"
```

## 计算方法

对每个原始单元格 `(i, j)`，把计数累加到 `(groups[i], groups[j])`。组别按首次出现排序，归一化只改变展示结果。

令 `s` 为真实样本数，`p` 为预测数。F1 等于 `2TP / (s + p)`，IoU 等于 `TP / (s + p − TP)`。宏平均跳过两侧均缺席的组，有真实样本却全部漏检的组按零计入。

四类基准采用示例 B，每个标签单独成组。

| 指标 | 原分类（B） | 合并后（A） |
| --- | ---: | ---: |
| 准确率 | 84.00% | 94.40% |
| Macro F1 | 84.46% | 92.08% |
| 平均 IoU | 73.37% | 85.68% |

在仓库根目录使用 Node.js 22 或以上版本运行以下命令。

```sh
node -p "JSON.stringify(require('./core.cjs').analyze(require('./examples/fixture.json'), 'count').summary)"
```

可把以下代码保存为仓库根目录的 `check.cjs`，运行 `node check.cjs` 接入 CI。断言针对示例 A，换数据时应相应调整。

```js
const { analyze } = require('./core.cjs');
const data = require('./examples/fixture.json');
const r = analyze(data, 'count');
console.log(r.summary);
if (r.summary.samples !== 125 || r.details.counts[0][0] !== 70) process.exitCode = 1;
```

## 输入与输出

| 字段 | 约束 |
| --- | --- |
| `labels` | 按矩阵顺序排列的 1–40 个非空且互异的名称。 |
| `counts` | 非负整数方阵，每格至多 10⁹，总和大于零。行是真实类别，列是预测类别。 |
| `groups` | 每个原始类别对应一个非空目标名，重名即合并。 |

**Normalize** · `count` · `row` · `column`. 网页初始值为 `'count'`，API 默认值为 `'count'`。

示例 A 是完整的输入对象。调用 `analyze` 时把控件值作为第二个参数传入。

```json
{
  "labels": [
    "Oak",
    "Pine",
    "Water",
    "Road"
  ],
  "counts": [
    [
      32,
      8,
      0,
      0
    ],
    [
      5,
      25,
      0,
      0
    ],
    [
      0,
      1,
      22,
      2
    ],
    [
      1,
      0,
      3,
      26
    ]
  ],
  "groups": [
    "Forest",
    "Forest",
    "Water",
    "Road"
  ]
}
```

[预期报告](examples/fixture.report.json) 的版本为 `schema_version: 1`，包含 `summary`、`details` 和 `artifact`。`details.counts` 保留整数计数，`details.view` 保存计数或比例，`details.classes` 给出精确率、召回率、真实和预测数量、F1 与 IoU。分母为零的指标记作 `null`，界面显示为破折号。此工具只导出报告，`artifact` 为 `null`。

## 适用边界

合并固定类别可以复用已有矩阵。拆分类别、评价新数据或跨标签体系比较模型还需要其他证据。

示例使用合成数据。浏览器打开的文件上限为 3,000,000 字节。输入在当前标签页内处理，导出的报告可能包含输入值。请使用唯一的 JSON 键和有限数值。编辑器使用 JavaScript 的 `JSON.parse`，重复键只保留最后一个值。

## 开发验证

<img src="assets/badges.zh-CN.svg" alt="Node.js 22+ · 0BSD">

[CI](.github/workflows/ci.yml) 覆盖 Linux、Windows、macOS 及 Node.js 22、24，无需安装第三方包。

```sh
npm test
npm run build
git diff --exit-code -- index.html
npm pack --dry-run
```

修改 [core.cjs](core.cjs) 或 [src](src/) 后，重新生成并一同提交 [index.html](index.html)。在干净的检出目录运行上述检查，可发现生成页与源码不同步的问题。反馈问题时请附最小合成示例。

[测试](tests/) · [贡献指南](CONTRIBUTING.md) · [更新记录](CHANGELOG.md)

## 许可

[0BSD](LICENSE)
