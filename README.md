# ConfusionMergeStudio

[![CI](https://github.com/llwwx/ConfusionMergeStudio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/llwwx/ConfusionMergeStudio/actions/workflows/ci.yml)

> Explore hierarchical label merges without rerunning inference.

![Actual local browser screenshot](assets/demo.png)

[中文说明](README.zh-CN.md) · [Open index.html](index.html) · [Example A](examples/fixture.json) · [Example B](examples/variant.json)

## Quick start

Download this repository and open `index.html` with a modern browser. No server, build step, account, API key or GPU is needed. Open a local JSON file or paste/edit data, select the analysis control, then download the JSON report. If the operation produces a file (e.g. CSV, SVG or merged text), **Download artifact** saves it separately.

## Input contract

labels (unique names), counts (square integer matrix, rows truth/columns predicted), groups (one destination group per input label). Change the normalization control to inspect counts, row or column rates.

## Boundaries

Only label aggregation; no retraining or estimation of performance on new labels. Empty denominators yield null. The class table reports truth support, prediction count, precision, recall, F1, and IoU after merging. Macro F1 and mean IoU average only groups present in truth or predictions; groups absent in both are null and excluded, while a completely missed group contributes zero. Normalization controls affect only the matrix view, not these metrics.

Data is synthetic in the examples. Everything runs locally, no network requests or persistent storage. JSON numbers use JavaScript number semantics.

## Development

Node.js 22+; no dependencies.

```sh
npm test
npm run build
```

The shipped HTML inlines `core.cjs` and the UI source; regenerate it after changes. `core.cjs` exposes the domain analyzer and render function for Node consumers. Contributions with reproducible counterexamples are welcome.

License: 0BSD.
