# ConfusionMergeStudio · 混淆矩阵类别合并模拟器

![实际浏览器界面](assets/demo.png)

下载仓库并直接双击 `index.html`。无需服务器、网络、安装依赖、GPU 或 API 密钥。载入本地 JSON、编辑参数、点击 Analyze；实时切换分析控件，下载 JSON 报告。若工具产生可导出的文件，可通过 Download artifact 保存。

输入字段、算法及适用边界见 [英文文档](README.md)；examples 中为人工构造的可复现示例。开发与测试：Node.js 22+，运行 `npm test` 和 `npm run build`。0BSD 许可证。

合并后的类别表显示真值样本数、预测样本数、精确率、召回率、F1 和 IoU。Macro F1 与 mIoU 仅对在真值或预测中出现的类别取等权平均；两者均未出现的类别为空值且不参与平均，完全漏检的类别指标为零。切换行、列归一化不改变这些指标。
