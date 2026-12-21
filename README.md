<div align="center">

<h1>ConfusionMergeStudio</h1>

<p><strong>Inspect the consequences of merging class labels</strong></p>

<p>Exact confusion-matrix aggregation · interpretable metrics · offline browser app</p>

<p>
  <a href="https://github.com/llwwx/ConfusionMergeStudio/actions/workflows/ci.yml"><img src="https://github.com/llwwx/ConfusionMergeStudio/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 22+ for development"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-0BSD-475569?style=flat-square" alt="0BSD license"></a>
  <img src="https://img.shields.io/badge/offline-local%20first-0D9488?style=flat-square" alt="Offline, local first">
</p>

<p><strong>English</strong> · <a href="README.zh-CN.md">简体中文</a> · <a href="https://github.com/llwwx/ConfusionMergeStudio/archive/refs/heads/main.zip">Download ZIP</a> · <a href="examples/">Examples</a> · <a href="tests/">Tests</a></p>

<img src="assets/demo.png" alt="Inspect the consequences of merging class labels" width="900">

</div>

## Explore label hierarchies without rerunning inference

Remote-sensing and classification results often use detailed label taxonomies, while stakeholders need coarser categories. ConfusionMergeStudio combines rows and columns of the same original confusion matrix using a declared mapping. It preserves every sample and recomputes metrics; no model or image data is required.

| Capability | What you get |
|---|---|
| Many-to-one mapping | Collapse fine-grained labels into named destination groups |
| Three matrix views | Counts, truth-normalized rows, prediction-normalized columns |
| Global metrics | Original and merged accuracy, macro F1 and mean IoU |
| Group metrics | Truth support, predicted support, precision, recall, F1 and IoU |
| Local evidence | Reproducible mapping plus downloadable JSON report |

## Run locally in under a minute

1. [Download and extract the ZIP](https://github.com/llwwx/ConfusionMergeStudio/archive/refs/heads/main.zip).
2. Open the extracted `index.html` in a modern browser (GitHub's file preview is not a running application).
3. Load the built-in fixture or open/edit a JSON file. Edit `groups` and select **Analyze**.
4. Switch the normalization dropdown to compare count, row and column views. Download the JSON report.

The browser tool does not need Node.js, a server, an API key or a GPU. Node.js 22+ is for development and programmatic use only.

## Worked example

[Fixture input](examples/fixture.json): merge Oak and Pine into Forest without changing Water or Road.

```json
{
  "labels": ["Oak", "Pine", "Water", "Road"],
  "counts": [[32, 8, 0, 0], [5, 25, 0, 0], [0, 1, 22, 2], [1, 0, 3, 26]],
  "groups": ["Forest", "Forest", "Water", "Road"]
}
```

The aggregated confusion matrix is:

| Truth ↓ / Prediction → | Forest | Water | Road |
|---|---:|---:|---:|
| Forest | 70 | 0 | 0 |
| Water | 1 | 22 | 2 |
| Road | 1 | 3 | 26 |

| Metric | Original 4 labels | Merged 3 groups |
|---|---:|---:|
| Samples | 125 | 125 |
| Accuracy | 84.00% | 94.40% |
| Macro F1 | 84.46% | 92.08% |
| Mean IoU | 73.37% | 85.68% |

The original-label macro F1 and mean IoU are from the [identity-mapping fixture](examples/variant.json). All numbers are measured on these bundled synthetic inputs; higher merged accuracy reflects the coarser label taxonomy, not improved model predictions.

## Input and metric conventions

- `labels`: 1–40 unique nonempty names. Matrix rows are actual labels; columns are predicted labels.
- `counts`: square matrix of nonnegative integer counts (at most 1 billion per cell), with nonzero total.
- `groups`: exactly one destination group name for each original label, in original-label order. Groups are displayed in order of first appearance.
- Normalization controls change the matrix visualization only, not metrics. A denominator of zero yields null (displayed as —).
- Group F1 = 2TP / (truth support + predicted support); IoU = TP / (truth support + predicted support − TP). Macro F1 and mean IoU average groups present in truth or predictions. Groups absent in both are excluded; missed groups with nonzero support contribute zero.

The tool aggregates a fixed matrix. It cannot reconstruct predictions, split a class, establish generalization or evaluate a model on new labels or data.

## Use from Node.js

From the extracted repository directory:

```bash
node -e "const {analyze}=require('./core.cjs'); console.log(analyze(require('./examples/fixture.json'),'row').summary)"
```

`analyze(input, mode = "count")` returns `schema_version`, `summary`, `details` (group names, matrix counts, normalized view and class metrics), and `artifact` (null for this tool). Modes: `count`, `row`, `column`.

## Development and validation

```bash
npm test
npm run build
npm pack --dry-run
```

The HTML inlines the analyzer and UI; regenerate after source changes. Tests cover sample mass conservation, the worked matrix, normalization, precision/recall/F1/IoU semantics, absent groups and malformed or sparse inputs. [CI](.github/workflows/ci.yml) verifies Node.js 22 and 24 on Linux, Windows and macOS, including reproducible HTML generation and packaging.

Contribute with a minimal matrix and expected result via [Issues](https://github.com/llwwx/ConfusionMergeStudio/issues). See [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md) and [0BSD license](LICENSE).
