# json/ · 数据交换格式与模板

本文件夹存放**数据格式定义（Schema）与导入模板**，供网页导入导出、服务器端手工改数据、以及后期接入其他工具时对照使用。实际内容数据在 `data/`。

| 文件 | 用途 |
| --- | --- |
| `tracks.schema.json` | 曲目数据结构定义（对应 `data/谱面/tracks.json`） |
| `history.schema.json` | 更新历史结构定义（对应 `data/更新历史说明文档/history.json`） |
| `log.schema.json` | 操作日志导出格式（对应 `record/` 存档） |
| `tracks.template.json` / `tracks.template.csv` | 曲目导入模板（网页「下载/获取模板」生成的内容与此一致，另有 XLSX 版在网页端生成） |
| `history.template.json` | 更新历史导入模板 |

## 导入列顺序（XLSX / CSV 通用，13 列）

序号 / 曲目名称 / 曲师 / EZ / HD / IVD / BYD（Beyond）/ DATA LOST下限 / 时长 / 核心谱面特点 / 类别 / 有效期 / 失效标记

- 后 3 列（类别 / 有效期 / 失效标记）可省略；省略时「合并更新」会保留原曲目的这三项设置。
- 定数写法与原表一致：`16+（16.8（3D）`；无档位填 `\` 或留空；`SPE ` 前缀表示特殊档位。
- 时长支持 `mm:ss`、`mm:ss:00`、`166s`、纯秒数。
- 类别可写 Original / 发行版权 / 教学关（或 黄底 / 蓝底 等同义词）。
- 有效期 `YYYY-MM-DD`；失效标记 是/否。