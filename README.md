<div align="center">

<img src="assets/banner.svg" width="100%" alt="ConfusionMergeStudio · Where did the extra hits come from?">

**English** · [简体中文](README.zh-CN.md) · [Download ZIP](https://github.com/llwwx/ConfusionMergeStudio/archive/refs/heads/main.zip) · [CI](https://github.com/llwwx/ConfusionMergeStudio/actions/workflows/ci.yml) · [Issues](https://github.com/llwwx/ConfusionMergeStudio/issues)

**Explain accuracy gains after merging classes. Trace every absorbed error back to its original label pair without rerunning inference.**

</div>

> **One-minute demo** · [Download and extract the ZIP](https://github.com/llwwx/ConfusionMergeStudio/archive/refs/heads/main.zip), open [index.html](index.html) and select **Example A · Merge trees**. Everything runs offline.
>
> When a map legend changes, merge Oak and Pine into Forest. Example A counts 8 + 5 mistakes as correct, raising accuracy from **84% to 94.4%** without changing a prediction. Example B keeps the four labels separate.

This explains a taxonomy change only. It cannot estimate accuracy on new observations. [See the input](examples/fixture.json) · [Check the result](examples/merge-impact.json)

**Earlier interface** · [Download demo · 34.2 s · 1080p · 2.9 MB](https://github.com/llwwx/ConfusionMergeStudio/releases/download/demo-20261230/confusion-merge-studio-demo.mp4) · [Bilingual captions](https://github.com/llwwx/ConfusionMergeStudio/releases/download/demo-20261230/confusion-merge-studio-demo.vtt) · [Actual export `merge-impact.json`](https://github.com/llwwx/ConfusionMergeStudio/releases/download/demo-20261230/merge-impact.json) · [Release](https://github.com/llwwx/ConfusionMergeStudio/releases/tag/demo-20261230)

<a href="https://github.com/llwwx/ConfusionMergeStudio/releases/tag/demo-20261230"><img src="assets/preview.webp" alt="Why did accuracy jump without a new prediction?" width="880"></a>

Open [assets/watch.html](assets/watch.html) in your local copy to play by chapter or watch a downloaded MP4 offline.

<div align="center">

[Why it helps](#why-it-helps) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Input and output](#input-and-output) · [Limits](#limits) · [Development](#development) · [License](#license)

</div>

## Why it helps

A map can look more accurate simply because its legend got shorter. In Example A, the predictions stay fixed while accuracy moves from 84% to 94.4%.

- Merging truth rows alone leaves predicted labels on the old axis.
- Averaging class percentages gives small and large classes the same weight.
- An absent class and a missed class both look like zero if undefined rates are filled in.

<img src="assets/concept.svg" alt="Oak → Pine (8) and Pine → Oak (5) both become Forest → Forest." width="960">

## Quick start

1. [Download and extract the ZIP](https://github.com/llwwx/ConfusionMergeStudio/archive/refs/heads/main.zip). Open [index.html](index.html) **from the extracted folder**. The single page runs offline without Node.js, an account or a server.
2. In **Example A**, choose **Per truth class**. Forest recall is 100%. Choose **Per predicted class** to see why precision is only 70/72. **Example B** keeps all four labels.
3. Use **Open JSON** or edit the JSON directly, then click **Analyze**. **Download report** saves `report.json`.

**Reading the view** · The two small matrices always show counts. The stars mark errors that become correct after the merge. **Normalize** changes the detailed table below.

[Example A](examples/fixture.json) · [Example B](examples/variant.json) · [Browser screenshot](assets/demo.png)

<img src="assets/demo.svg" alt="Node.js · fixture.json · Merged accuracy · 118 / 125" width="960">

### Errors hidden by the merge

On **Example A**, click **Save merge-impact.json** for the [separate diagnostic file](examples/merge-impact.json). **Download report** still exports the original v1 report.

The impact file lists every newly correct truth → prediction pair in descending count order. `share` divides hidden errors by all original errors and is `null` for a perfect initial matrix. `gain` divides by all samples. Rates and normalization controls never change the counts.

From the project root with Node.js 22 or newer, check `hidden` for Example A using `mergeImpact`. Expected output is `13`.

```sh
node -p "require('./core.cjs').mergeImpact(require('./examples/fixture.json')).hidden"
```

## How it works

For every cell `(i, j)` add its count to `(groups[i], groups[j])`. The first occurrence of each group fixes its position. Only the view changes when you normalize.

For each group, let `s` be truth support and `p` its predicted count. F1 is `2TP / (s + p)` and IoU is `TP / (s + p − TP)`. Macro averages skip groups absent from both axes. A missed group with positive support contributes zero.

The four-label reference uses Example B with one group per label.

| Metric | Original (B) | Merged (A) |
| --- | ---: | ---: |
| Accuracy | 84.00% | 94.40% |
| Macro F1 | 84.46% | 92.08% |
| Mean IoU | 73.37% | 85.68% |

Run the following from the repository root using Node.js 22 or newer.

```sh
node -p "JSON.stringify(require('./core.cjs').analyze(require('./examples/fixture.json'), 'count').summary)"
```

A small CI check for Example A can use the same analyzer. Save this as `check.cjs` in the repository root and run `node check.cjs`. The condition is specific to this example.

```js
const { analyze } = require('./core.cjs');
const data = require('./examples/fixture.json');
const r = analyze(data, 'count');
console.log(r.summary);
if (r.summary.samples !== 125 || r.details.counts[0][0] !== 70) process.exitCode = 1;
```

## Input and output

| Field | Contract |
| --- | --- |
| `labels` | 1–40 distinct nonblank strings in matrix order. |
| `counts` | Square matrix of integers from 0 to 10⁹ with a positive sum. Rows are truth and columns are predictions. |
| `groups` | One nonblank destination per label. Repeat a name to merge. |

**Normalize** · `count` · `row` · `column`. The browser starts at `'count'`. The API default is `'count'`.

Example A is a complete input object. Pass the control value as the second argument to `analyze`.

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

The [expected report](examples/fixture.report.json) uses `schema_version: 1` and contains `summary`, `details` and `artifact`. `details.counts` preserves integer counts. `details.view` holds counts or rates and `details.classes` lists precision, recall, support, predicted count, F1 and IoU. Undefined ratios become `null` (— in the UI). This tool exports the report only (`artifact: null`).

## Limits

You can aggregate a fixed taxonomy. Splitting a class, testing new data or comparing models across different label spaces requires more evidence.

The examples are synthetic. Files opened in the browser are limited to 3,000,000 bytes. Data stays in the tab until you save a report. Reports may contain your input values. Use distinct JSON keys and finite numbers. The editor uses JavaScript `JSON.parse` and duplicate keys keep the last value.

## Development

<img src="assets/badges.svg" alt="Node.js 22+ · 0BSD">

[CI](.github/workflows/ci.yml) covers Node.js 22 and 24 on Linux, Windows and macOS. No packages are required.

```sh
npm test
npm run build
git diff --exit-code -- index.html
npm pack --dry-run
```

Edit [core.cjs](core.cjs) or [src](src/) and rebuild before committing [index.html](index.html). The diff check detects a stale generated page on a clean checkout. Include a minimal synthetic example in a bug report.

[Tests](tests/) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

## License

[0BSD](LICENSE)
