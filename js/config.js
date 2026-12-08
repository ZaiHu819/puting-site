/* ============================================================
   config.js · 站点配置（后期扩充时优先改这里）
   ============================================================ */
window.PUTING = window.PUTING || {};
PUTING.config = {
  siteName: 'PUTING',
  officialUrl: 'https://www.puting-strike.com/pumian',
  version: '2.0.0',
  /* 数据文件路径（相对站点根目录；服务器端直接替换这些文件即可全站更新） */
  paths: {
    tracks:  'data/谱面/tracks.json',
    specs:   'data/技术规格/specs.json',
    history: 'data/更新历史说明文档/history.json'
  },
  /* 浏览器本地存储键（网页端修改的持久化层） */
  keys: {
    tracks:  'puting_tracks_v1',   /* 沿用 v1 键，保留既有浏览器修改 */
    history: 'puting_history_v1',
    logs:    'puting_logs_v1',
    ui:      'puting_ui_v1'
  },
  /* 日志策略：默认展示近 1 个月；保留 92 天；上限 3000 条 */
  log: { defaultDays: 30, retainDays: 92, max: 3000 },
  /* 导入/导出表头（13 列，后 3 列可省略） */
  exportHeader: ['序号','曲目名称','曲师','EZ','HD','IVD','BYD（Beyond）','DATA LOST下限','时长','核心谱面特点','类别','有效期','失效标记']
};