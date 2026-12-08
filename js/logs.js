/* ============================================================
   logs.js · 操作日志（record/ 文件夹的浏览器端来源）
   记录增删改/导入导出等动作；默认展示近 1 个月；
   导出 JSON/CSV 后可存档到站点 record/ 文件夹。
   ============================================================ */
window.PUTING = window.PUTING || {};
PUTING.logs = (function(){
  const cfg = PUTING.config;
  const TYPES = {
    'track.add': '新增曲目', 'track.edit': '修改曲目', 'track.delete': '删除曲目',
    'data.import': '导入数据', 'data.reset': '恢复内置', 'data.export': '导出数据',
    'history.add': '新增版本', 'history.edit': '修改版本', 'history.delete': '删除版本',
    'history.import': '导入历史', 'history.reset': '恢复历史',
    'log.clear': '清空日志', 'log.export': '导出日志'
  };
  let entries = [];
  function save(){ try { localStorage.setItem(cfg.keys.logs, JSON.stringify(entries)); } catch(e){} }
  function prune(){
    const cut = Date.now() - cfg.log.retainDays * 864e5;
    entries = entries.filter(e => e && e.ts && Date.parse(e.ts) >= cut).slice(-cfg.log.max);
    save();
  }
  function load(){
    try { const raw = localStorage.getItem(cfg.keys.logs); if(raw) entries = JSON.parse(raw) || []; } catch(e){ entries = []; }
    prune();
  }
  function add(type, target, detail){
    entries.push({ id: PUTING.utils.uid(), ts: new Date().toISOString(), type, target: target || '', detail: detail || '' });
    if(entries.length > cfg.log.max) entries = entries.slice(-cfg.log.max);
    save();
  }
  /* rangeDays: 7 / 30 / 'all'；type: 'all' 或 TYPES 键 */
  function list(rangeDays, type){
    let arr = entries.slice().reverse();
    if(rangeDays && rangeDays !== 'all'){
      const cut = Date.now() - Number(rangeDays) * 864e5;
      arr = arr.filter(e => Date.parse(e.ts) >= cut);
    }
    if(type && type !== 'all') arr = arr.filter(e => e.type === type);
    return arr;
  }
  function clear(){ entries = []; save(); }
  return { TYPES, load, add, list, clear, get count(){ return entries.length; } };
})();