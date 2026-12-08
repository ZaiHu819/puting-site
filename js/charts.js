/* ============================================================
   charts.js · 谱面查询视图（搜索 / 筛选 / 排序 / 展开 / 过期开关）
   ============================================================ */
window.PUTING = window.PUTING || {};
PUTING.charts = (function(){
  const U = PUTING.utils, $ = U.$, store = PUTING.store;
  const state = { q: '', filter: 'all', sortKey: 'n', sortDir: 1, open: new Set(), showDead: true };
  try {
    const ui = JSON.parse(localStorage.getItem(PUTING.config.keys.ui) || '{}');
    if(typeof ui.showDead === 'boolean') state.showDead = ui.showDead;
  } catch(e){}
  function persistUI(){ try { localStorage.setItem(PUTING.config.keys.ui, JSON.stringify({ showDead: state.showDead })); } catch(e){} }

  function filtered(){
    const q = state.q.trim().toLowerCase().replace(/\s+/g, '');
    return store.tracks.filter(t => {
      if(!state.showDead && U.statusOf(t) !== 'ok') return false;
      if(state.filter === 'spe'){ if(!U.isSPE(t)) return false; }
      else if(state.filter !== 'all' && t.c !== state.filter) return false;
      if(q){
        const hay = (t.t + ' ' + t.a).toLowerCase().replace(/\s+/g, '');
        if(!hay.includes(q)) return false;
      }
      return true;
    });
  }
  function sortVal(t, key){
    if(key === 'n') return t.n;
    if(key === 't') return t.t;
    if(key === 'a') return t.a;
    if(key === 'l') return t.l;
    if(key === 's') return t.s;
    const i = { ez: 0, hd: 1, ivd: 2, byd: 3 }[key];
    const p = U.parseDiff(t.d[i]);
    if(!p) return null;
    if(p.tut) return 0.5;
    return p.sub ? parseFloat(p.sub) : (parseFloat(p.lv) || null);
  }
  function sortRows(rows){
    const k = state.sortKey, dir = state.sortDir;
    return rows.slice().sort((a, b) => {
      const va = sortVal(a, k), vb = sortVal(b, k);
      if(va == null && vb == null) return a.n - b.n;
      if(va == null) return 1;
      if(vb == null) return -1;
      let c;
      if(typeof va === 'string') c = va.localeCompare(vb, 'zh-Hans-CN');
      else c = va - vb;
      if(c === 0) c = a.n - b.n;
      return c * dir;
    });
  }
  function renderStats(){
    const n = store.tracks.length;
    const orig = store.tracks.filter(t => t.c === 'original').length;
    const spe = store.tracks.filter(U.isSPE).length;
    const dead = store.tracks.filter(t => U.statusOf(t) !== 'ok').length;
    $('#stats').innerHTML =
      '<div class="stat"><span class="v">' + n + '</span><span class="k">收录曲目</span></div>' +
      '<div class="stat"><span class="v">' + orig + '</span><span class="k">PUTING® Original</span></div>' +
      '<div class="stat"><span class="v">' + spe + '</span><span class="k">SPE 特殊档位</span></div>' +
      '<div class="stat"><span class="v">' + dead + '</span><span class="k">已过期 / 失效</span></div>';
  }
  function diffCell(raw, cls){
    const p = U.parseDiff(raw);
    if(!p) return '<span class="na">—</span>';
    if(p.tut) return '<span class="diff tut"><span class="lv">Lv.1–6</span><span class="sub">分段教学</span></span>';
    const lv = U.esc(p.lv).replace(/ⁱ/g, '<sup>ⁱ</sup>');
    return '<span class="diff ' + (p.spe ? 'spe' : cls) + '"><span class="lv">' + (p.spe ? 'SPE ' : '') + lv + '</span>' +
      (p.sub ? '<span class="sub">' + U.esc(p.sub) + '</span>' : '') + '</span>';
  }
  function rowHTML(t){
    const badge = t.c === 'original' ? '<span class="badge b-orig">Original</span>'
      : t.c === 'licensed' ? '<span class="badge b-lic">发行版权</span>'
      : t.c === 'tutorial' ? '<span class="badge b-tut">教学关</span>' : '';
    const st = U.statusOf(t);
    const deadBadge = st === 'expired' ? '<span class="badge b-dead">版权已过</span>'
      : st === 'off' ? '<span class="badge b-dead">已失效</span>' : '';
    const opened = state.open.has(t.n);
    let h = '<tr class="row' + (opened ? ' open' : '') + (st !== 'ok' ? ' dead' : '') + '" data-n="' + t.n + '" tabindex="0">' +
      '<td class="c-no">' + t.n + '</td>' +
      '<td><span class="twrap"><span class="tname">' + U.esc(t.t) + '</span>' + badge + deadBadge + '</span></td>' +
      '<td class="c-artist">' + U.esc(t.a) + '</td>' +
      '<td>' + diffCell(t.d[0], 'ez') + '</td>' +
      '<td>' + diffCell(t.d[1], 'hd') + '</td>' +
      '<td>' + diffCell(t.d[2], 'ivd') + '</td>' +
      '<td>' + diffCell(t.d[3], 'byd') + '</td>' +
      '<td class="c-lost">' + (t.l == null ? '<span class="na">—</span>' : '&gt;' + t.l + '%') + '</td>' +
      '<td class="c-dur">' + (t.s == null ? '<span class="na">—</span>' : U.fmtDur(t.s)) + '</td>' +
      '<td class="c-x"><span class="chev' + (opened ? ' up' : '') + '">▸</span></td></tr>';
    if(opened){
      let meta = '';
      if(t.exp) meta += '有效期至 ' + t.exp + (st === 'expired' ? '（已过期）' : '');
      if(st === 'off') meta += (meta ? ' · ' : '') + '已标记失效';
      h += '<tr class="detail"><td colspan="10">' +
        (meta ? '<span class="d-meta">' + U.esc(meta) + '</span>' : '') +
        '<span class="feat">' + U.esc(t.f || '（暂无谱面特点描述）') + '</span></td></tr>';
    }
    return h;
  }
  function renderTable(){
    const rows = sortRows(filtered());
    $('#tbody').innerHTML = rows.length
      ? rows.map(rowHTML).join('')
      : '<tr class="empty"><td colspan="10"><span>没有找到匹配的曲目</span></td></tr>';
    $('#count').textContent = rows.length + ' / ' + store.tracks.length + ' 首';
    document.querySelectorAll('thead th[data-key]').forEach(th => {
      const on = th.dataset.key === state.sortKey;
      th.classList.toggle('sorted', on);
      th.querySelector('.arrow').textContent = on ? (state.sortDir === 1 ? '↑' : '↓') : '';
    });
  }
  function renderSrc(){
    const mode = store.isCustom('tracks') ? '本浏览器修改数据' : '内置数据';
    const via = store.sourceOf('tracks') === 'file' ? '已加载 data/谱面/tracks.json' : '使用内置备份数据';
    $('#src').textContent = '数据来源：《PUTING曲目信息.xlsx》（' + store.tracks.length + ' 首） · 技术规格：《PUTING相关技术规格.docx》 · 当前：' + mode + '（' + via + '）';
  }
  function renderAll(){ renderStats(); renderTable(); renderSrc(); }

  function init(){
    $('#q').addEventListener('input', e => { state.q = e.target.value; renderTable(); });
    $('#seg').addEventListener('click', e => {
      const b = e.target.closest('button'); if(!b) return;
      state.filter = b.dataset.f;
      document.querySelectorAll('#seg button').forEach(x => x.classList.toggle('on', x === b));
      renderTable();
    });
    $('#showDead').checked = state.showDead;
    $('#showDead').addEventListener('change', e => { state.showDead = e.target.checked; persistUI(); renderTable(); });
    document.querySelector('thead').addEventListener('click', e => {
      const th = e.target.closest('th[data-key]'); if(!th) return;
      const k = th.dataset.key;
      if(state.sortKey === k) state.sortDir *= -1; else { state.sortKey = k; state.sortDir = 1; }
      renderTable();
    });
    $('#tbody').addEventListener('click', e => {
      const tr = e.target.closest('tr.row'); if(!tr) return;
      const n = +tr.dataset.n;
      if(state.open.has(n)) state.open.delete(n); else state.open.add(n);
      renderTable();
    });
    $('#tbody').addEventListener('keydown', e => {
      if(e.key !== 'Enter' && e.key !== ' ') return;
      const tr = e.target.closest('tr.row'); if(!tr) return;
      e.preventDefault();
      const n = +tr.dataset.n;
      if(state.open.has(n)) state.open.delete(n); else state.open.add(n);
      renderTable();
    });
  }
  return { init, renderAll, renderTable, state };
})();