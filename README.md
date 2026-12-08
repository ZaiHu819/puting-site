# PUTING 谱面查询站点（v2.1.0）

正式网址：**https://www.puting-strike.com/pumian**
数据基础：《PUTING曲目信息.xlsx》（难度定数以单元格数值为准）、《PUTING相关技术规格.docx》与 9 份 PUTING Update 更新文档。

## 目录结构（文件夹均为英文命名）

```
├── index.html                  入口页面（三个视图：谱面查询 / 技术规格 / 更新历史）
├── css/
│   └── style.css               全部样式（Apple 风格，自动深色模式，移动端适配）
├── js/
│   ├── lib/xlsx.full.min.js    SheetJS 0.18.5（XLSX 读写，本地内置不依赖外网）
│   ├── config.js               站点配置：路径 / 存储键 / 日志策略（扩充先改这里）
│   ├── data-fallback.js        内置数据备份（file:// 或数据文件加载失败时兜底）
│   ├── utils.js                通用工具（定数解析 / 时长 / CSV / 日期等纯函数）
│   ├── store.js                数据层：加载 data/*.json + localStorage 覆盖层
│   ├── logs.js                 操作日志（近 1 个月视图，导出存档至 record/）
│   ├── richtext.js             富文本净化 + 选区样式（加粗/斜体/下划线/字号/颜色/宽窄）
│   ├── charts.js               谱面查询视图（搜索/筛选/排序/展开/过期开关）
│   ├── specs.js                技术规格视图（渲染 specs.json）
│   ├── history.js              更新历史视图（富文本增删改版本说明）
│   ├── editor.js               修改和更新数据（编辑/导入导出/日志界面）
│   └── app.js                  入口：初始化 + 哈希路由 + 顶栏/移动端菜单
├── data/                       内容数据（全站更新只需替换这里，见 data/README.md）
│   ├── charts/tracks.json      75 首曲目
│   ├── specs/specs.json        技术规格
│   └── history/history.json    12 个版本更新说明（富文本）
├── json/                       数据 Schema 与导入模板（见 json/README.md）
└── record/                     操作日志存档目录（见 record/README.md）
```

## 部署

1. 将本文件夹**全部内容**上传到服务器的 `/pumian/` 目录（保持相对结构不变）；
2. 访问 `https://www.puting-strike.com/pumian/` 即可（入口为 `index.html`）；
3. 需通过 HTTP(S) 访问才能加载 `data/` 数据文件；直接双击 `file://` 打开时会自动改用内置备份数据，功能仍可用。

## 数据更新流程（可持续）

- **临时/个人修改**：网页「修改和更新数据」直接编辑、追加、删除曲目，或导入 XLSX/CSV/JSON；修改保存在该浏览器 localStorage，刷新不丢失。
- **正式全站更新**：网页端改好后「导出JSON」得到 `tracks.json`（更新历史页可导出 `history.json`）→ 替换 `data/` 对应文件 → 重新上传服务器。建议同步更新 `js/data-fallback.js` 备份。
- **更新历史**：顶栏「更新历史」页可新增/修改/删除版本说明，正文为富文本（加粗/斜体/下划线/字号/颜色/字符宽窄缩放），长文自动折叠可展开；支持导出替换 `data/history/history.json`。
- **日志**：「修改和更新数据 → 操作日志」默认显示近 1 个月，可导出 JSON/CSV 存入 `record/`。

## 后期扩充预留

- 新增数据集：在 `js/config.js` 的 `paths/keys` 注册，`js/store.js` 增加加载项即可；
- 新增视图：`index.html` 加视图容器 + 新建 `js/xxx.js` 模块 + `app.js` 路由加一个分支；
- 接入后端：`store.js`（数据读写）与 `logs.js`（日志上报）均为独立模块，可替换为服务端接口而不影响视图层；
- 富文本能力集中在 `js/richtext.js`，可扩展更多排版命令；
- 样式集中在 `css/style.css`，按区块注释组织。

## 已知边界

- 纯静态托管下浏览器无法直接写服务器文件，"全站生效"需走导出替换流程（上文）；
- 日志与网页端修改按浏览器隔离，不跨设备同步；
- 字符宽窄缩放以 CSS `transform: scaleX` 实现（系统字体不支持 font-stretch），缩放后占位宽度不变；
- ⁱ 上标为原表保留标记，含义未在文档中定义，页面原样展示。
