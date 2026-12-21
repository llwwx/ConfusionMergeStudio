<div align="center">

<h1>ConfusionMergeStudio</h1>

<p><strong>混淆矩阵类别合并与指标计算</strong></p>

<p>精确计数聚合 · 可解释指标 · 离线浏览器应用</p>

<p>
  <a href="https://github.com/llwwx/ConfusionMergeStudio/actions/workflows/ci.yml"><img src="https://github.com/llwwx/ConfusionMergeStudio/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 22+ for development"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-0BSD-475569?style=flat-square" alt="0BSD license"></a>
  <img src="https://img.shields.io/badge/offline-local%20first-0D9488?style=flat-square" alt="Offline, local first">
</p>

<p><a href="README.md">English</a> · <strong>简体中文</strong> · <a href="https://github.com/llwwx/ConfusionMergeStudio/archive/refs/heads/main.zip">下载源码 ZIP</a> · <a href="examples/">示例</a> · <a href="tests/">测试</a></p>

<img src="assets/demo.png" alt="混淆矩阵类别合并与指标计算" width="900">

</div>

## 无需重新推理即可探索类别体系

遥感和分类任务常使用精细类别，而实际应用可能只需要较粗的地物类别。ConfusionMergeStudio 按指定映射同时聚合原始混淆矩阵的行与列，完整保留样本数并重新计算指标，无需模型或原始影像。

| 功能 | 输出 |
|---|---|
| 多对一映射 | 将细粒度标签汇总为目标类别 |
| 三种矩阵视图 | 原始计数、真值行归一化、预测列归一化 |
| 总体指标 | 合并前与合并后准确率、Macro F1、mIoU |
| 类别指标 | 真值数、预测数、精确率、召回率、F1、IoU |
| 本地证据 | 可复现映射和可下载的 JSON 报告 |

## 一分钟本地运行

1. [下载源码 ZIP](https://github.com/llwwx/ConfusionMergeStudio/archive/refs/heads/main.zip) 并解压。
2. 用现代浏览器打开解压后的 `index.html`，GitHub 文件预览不是可运行界面。
3. 载入内置示例，或打开/编辑 JSON 文件。更改 `groups` 并点击 **Analyze**。
4. 切换归一化菜单，查看计数、行或列归一化结果，下载 JSON 报告。

浏览器端无需 Node.js、服务器、API 密钥或 GPU。Node.js 22+ 仅用于开发和程序化调用。

## 可复现实例

[示例输入](examples/fixture.json)：将 Oak（橡树）与 Pine（松树）合并为 Forest（森林），保留 Water（水体）和 Road（道路）。

```json
{
  "labels": ["Oak", "Pine", "Water", "Road"],
  "counts": [[32, 8, 0, 0], [5, 25, 0, 0], [0, 1, 22, 2], [1, 0, 3, 26]],
  "groups": ["Forest", "Forest", "Water", "Road"]
}
```

合并后的混淆矩阵：

| 真值 ↓ / 预测 → | Forest | Water | Road |
|---|---:|---:|---:|
| Forest | 70 | 0 | 0 |
| Water | 1 | 22 | 2 |
| Road | 1 | 3 | 26 |

| 指标 | 原始 4 类 | 合并后 3 类 |
|---|---:|---:|
| 样本数 | 125 | 125 |
| 准确率 | 84.00% | 94.40% |
| Macro F1 | 84.46% | 92.08% |
| mIoU | 73.37% | 85.68% |

原始类别 Macro F1 和 mIoU 来自[恒等映射样例](examples/variant.json)。数值为合成样例的实际运行结果；合并后准确率提高源于类别粒度变粗，并不意味着模型预测能力提高。

## 输入与指标规则

- `labels`：1–40 个非空且唯一的类别名，行对应真值，列对应预测。
- `counts`：非负整数计数的方阵，单元格至多十亿，总数必须大于零。
- `groups`：每个原始类别对应一个目标类别名，顺序与 `labels` 一致；目标类别按首次出现的顺序展示。
- 归一化只改变矩阵视图，不改变指标。分母为零时返回 null（显示 —）。
- 类别 F1 = 2TP /（真值数 + 预测数）；IoU = TP /（真值数 + 预测数 − TP）。Macro F1 与 mIoU 对真值或预测中出现的类别取等权平均；均未出现者不参与，存在真值但完全漏检的类别贡献为零。

本工具只聚合已有矩阵，无法恢复逐样本预测、拆分类别、验证泛化，或估计新类别和新数据上的模型表现。

## Node.js 程序化调用

在解压后的仓库目录运行：

```bash
node -e "const {analyze}=require('./core.cjs'); console.log(analyze(require('./examples/fixture.json'),'row').summary)"
```

`analyze(input, mode = "count")` 返回 `schema_version`、`summary`、`details`（目标类别名、计数矩阵、归一化视图、类别指标）和 `artifact`（此工具为 null）。支持 `count`、`row`、`column` 三种模式。

## 开发与验证

```bash
npm test
npm run build
npm pack --dry-run
```

页面内嵌分析器和 UI，修改源码后需重新生成。测试验证样本数守恒、示例矩阵、归一化、类别指标、未出现类别和非法输入。[持续集成](.github/workflows/ci.yml) 在 Linux、Windows、macOS 上验证 Node.js 22、24、HTML 可重复生成与打包。

欢迎在 [Issues](https://github.com/llwwx/ConfusionMergeStudio/issues) 提供最小矩阵和期望结果。参阅[贡献指南](CONTRIBUTING.md)、[变更记录](CHANGELOG.md)及 [0BSD 许可证](LICENSE)。
