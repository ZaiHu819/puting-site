/* ============================================================
   utils.js · 通用工具（纯函数，无 DOM 依赖的可在 Node 中测试）
   ============================================================ */
window.PUTING = window.PUTING || {};
PUTING.utils = (function(){
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pad = n => String(n).padStart(2, '0');

  /* 曲目对象规范化（含有效期 exp / 失效 off） */
  function normTrack(t){
    return {
      n: t.n, t: t.t || '', a: t.a || '',
      d: [0,1,2,3].map(i => (t.d && t.d[i] != null) ? String(t.d[i]) : ''),
      l: (t.l == null || t.l === '') ? null : Number(t.l),
      s: (t.s == null || t.s === '') ? null : Number(t.s),
      f: t.f || '', c: t.c || null,
      exp: (typeof t.exp === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.exp)) ? t.exp : null,
      off: !!t.off
    };
  }

  /* 解析定数单元格："16+（16.8（3D）" → 标称/内部定数/维度 */
  function parseDiff(raw){
    if(raw == null) return null;
    let s = String(raw).replace(/\u2011/g, '-').trim();
    if(!s || s === '\\' || s === '-' || s === '/') return null;
    if(/Lv\./.test(s)) return {tut:true};
    const spe = /^SPE/i.test(s);
    if(spe) s = s.replace(/^SPE\s*/i, '');
    const m = s.match(/(\d+\+?)（(\d+(?:\.\d+)?)/);
    if(!m) return {lv:s.replace(/（.*$/,''), sub:'', spe};
    const dm = s.match(/(2D-3D|2D|3D)/);
    return {lv:m[1], sub:m[2] + (dm ? ' · ' + dm[1] : ''), spe};
  }

  function durSec(s){
    if(s == null || s === '') return null;
    s = String(s).trim();
    let m = s.match(/^(\d+):(\d{1,2})(?::\d{1,2})?$/);
    if(m) return +m[1]*60 + +m[2];
    m = s.match(/^(\d+(?:\.\d+)?)\s*s$/i);
    if(m) return Math.round(+m[1]);
    if(/^\d+$/.test(s)) return +s;
    return null;
  }
  function fmtDur(s){ if(s == null) return ''; return Math.floor(s/60) + ':' + String(s%60).padStart(2,'0'); }
  function fmtDurFull(s){ if(s == null) return ''; return String(Math.floor(s/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0') + ':00'; }
  function todayStr(){ const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate()); }
  function statusOf(t){ if(t.off) return 'off'; if(t.exp && t.exp < todayStr()) return 'expired'; return 'ok'; }
  function isSPE(t){ return (t.d || []).some(x => /^SPE/i.test(String(x).trim())); }
  function catFromText(s){
    s = String(s || '').trim().toLowerCase();
    if(!s) return null;
    if(/original|黄底|原创/.test(s)) return 'original';
    if(/教学|tutorial|新手/.test(s)) return 'tutorial';
    if(/发行|版权|licensed|蓝底/.test(s)) return 'licensed';
    return null;
  }
  function serialDate(n){ const d = new Date(Date.UTC(1899,11,30) + n*86400000); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth()+1) + '-' + pad(d.getUTCDate()); }
  function fmtLogTime(ts){ const d = new Date(ts); return pad(d.getMonth()+1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }

  /* CSV 解析/生成 */
  function csvParse(text){
    const rows = []; let row = [], cur = '', inQ = false;
    text = text.replace(/^\uFEFF/, '');
    for(let i = 0; i < text.length; i++){
      const ch = text[i];
      if(inQ){
        if(ch === '"'){ if(text[i+1] === '"'){ cur += '"'; i++; } else inQ = false; }
        else cur += ch;
      } else {
        if(ch === '"') inQ = true;
        else if(ch === ','){ row.push(cur); cur = ''; }
        else if(ch === '\n' || ch === '\r'){
          if(ch === '\r' && text[i+1] === '\n') i++;
          row.push(cur); cur = '';
          if(row.some(c => c.trim() !== '')) rows.push(row);
          row = [];
        } else cur += ch;
      }
    }
    row.push(cur);
    if(row.some(c => c.trim() !== '')) rows.push(row);
    return rows;
  }
  function csvCell(v){ v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g,'""') + '"' : v; }
  function csvBuild(rows){ return '\uFEFF' + rows.map(r => r.map(csvCell).join(',')).join('\r\n'); }
  function downloadBlob(name, blob){
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }

  return { $, esc, uid, normTrack, parseDiff, durSec, fmtDur, fmtDurFull, todayStr, statusOf, isSPE, catFromText, serialDate, fmtLogTime, csvParse, csvBuild, downloadBlob };
})();