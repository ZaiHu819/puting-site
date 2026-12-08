/* ============================================================
   editor.js · 修改和更新数据（编辑曲目 / 导入文件 / 操作日志）
   含顶栏导出（XLSX / JSON / 模板）与日志查看导出。
   ============================================================ */
window.PUTING = window.PUTING || {};
PUTING.editor = (function(){
  const U = PUTING.utils, $ = U.$, store = PUTING.store, logs = PUTING.logs, cfg = PUTING.config;
  const CAT_TEXT = { original: 'Original', licensed: '发行版权', tutorial: '教学关' };
  let editN = null, isNew = false, mq = '', pending = null;

  /* ---------- 曲目列表 ---------- */
  function renderList(){
    const q = mq.trim().toLowerCase().replace(/\s+/g, '');
    const rows = store.tracks.filter(t => !q || (t.t + ' ' + t.a).toLowerCase().replace(/\s+/g, '').includes(q)).slice().sort((a, b) => a.n - b.n);
    $('#tracklist').innerHTML = rows.length ? rows.map(t => {
      const st = U.statusOf(t);
      const badge = st === 'expired' ? '<span class="badge b-dead">版权已过</span>' : st === 'off' ? '<span class="badge b-dead">已失效</span>' : '';
      return '<div class="tl-row"><span class="tl-no">' + t.n + '</span><span class="tl-name">' + U.esc(t.t) + '</span>' + badge +
        '<span class="tl-artist">' + U.esc(t.a) + '</span><button class="btn mini" data-edit="' + t.n + '" type="button"><span>编辑</span></button></div>';
    }).join('') : '<div class="tl-empty"><span>没有匹配的曲目</span></div>';
    $('#mgrStatus').textContent = store.isCustom('tracks') ? '当前使用本浏览器修改的数据' : '当前使用内置数据';
  }

  /* ---------- 曲目编辑 ---------- */
  function showList(){ $('#editor').hidden = true; $('#tabEdit').hidden = false; $('#mgrTabs').hidden = false; renderList(); }
  function openEditor(n){
    isNew = (n == null);
    const t = isNew
      ? { n: Math.max(0, ...store.tracks.map(x => x.n)) + 1, t: '', a: '', d: ['', '', '', ''], l: null, s: null, f: '', c: null, exp: null, off: false }
      : store.tracks.find(x => x.n === n);
    if(!t) return;
    editN = t.n;
    $('#tabEdit').hidden = true; $('#tabImport').hidden = true; $('#tabLogs').hidden = true; $('#mgrTabs').hidden = true; $('#editor').hidden = false;
    $('#edNo').value = t.n; $('#edTitle').value = t.t; $('#edArtist').value = t.a;
    $('#edEZ').value = t.d[0]; $('#edHD').value = t.d[1]; $('#edIVD').value = t.d[2]; $('#edBYD').value = t.d[3];
    $('#edLost').value = t.l == null ? '' : t.l; $('#edDur').value = U.fmtDur(t.s); $('#edFeat').value = t.f; $('#edCat').value = t.c || '';
    $('#edExp').value = t.exp || ''; $('#edOff').checked = !!t.off;
    $('#btnDel').hidden = isNew;
    const st = $('#edStatus'); st.textContent = ''; st.classList.remove('err');
  }
  function saveEditor(){
    const n = parseInt($('#edNo').value, 10);
    const title = $('#edTitle').value.trim();
    const st = $('#edStatus'); st.classList.remove('err');
    if(!Number.isFinite(n) || n < 1){ st.textContent = '序号需为正整数'; st.classList.add('err'); return; }
    if(!title){ st.textContent = '请填写曲目名称'; st.classList.add('err'); return; }
    if(store.tracks.some(x => x.n === n && x.n !== editN)){ st.textContent = '序号 ' + n + ' 已存在，请更换'; st.classList.add('err'); return; }
    const durRaw = $('#edDur').value.trim();
    const s = durRaw ? U.durSec(durRaw) : null;
    if(durRaw && s == null){ st.textContent = '时长格式应为 mm:ss，如 02:46'; st.classList.add('err'); return; }
    const lostRaw = $('#edLost').value.trim();
    const expRaw = $('#edExp').value;
    const t = U.normTrack({
      n, t: title, a: $('#edArtist').value.trim(),
      d: [$('#edEZ').value.trim(), $('#edHD').value.trim(), $('#edIVD').value.trim(), $('#edBYD').value.trim()],
      l: lostRaw === '' ? null : Number(lostRaw), s,
      f: $('#edFeat').value.trim(), c: $('#edCat').value || null,
      exp: expRaw || null, off: $('#edOff').checked
    });
    if(isNew){ store.tracks.push(t); logs.add('track.add', 'No.' + n + ' ' + title, ''); }
    else {
      const i = store.tracks.findIndex(x => x.n === editN);
      if(i >= 0) store.tracks[i] = t; else store.tracks.push(t);
      logs.add('track.edit', 'No.' + n + ' ' + title, '');
    }
    store.saveTracks(); PUTING.charts.renderAll(); showList();
  }
  function delTrack(){
    const t = store.tracks.find(x => x.n === editN); if(!t) return;
    if(!confirm('确定删除 No.' + t.n + '「' + t.t + '」？')) return;
    const arr = store.tracks.filter(x => x.n !== editN);
    store.setTracks(arr);
    logs.add('track.delete', 'No.' + t.n + ' ' + t.t, '');
    store.saveTracks(); PUTING.charts.renderAll(); showList();
  }

  /* ---------- 导入 ---------- */
  function fromRows(rows){
    if(!rows || rows.length < 2) throw new Error('文件为空或缺少数据行');
    const head = rows[0].map(h => String(h).trim());
    if(!/序号/.test(head[0]) || !/曲目/.test(head[1] || '')) throw new Error('表头不符：第 1 列应为「序号」，第 2 列应为「曲目名称」');
    const hasMeta = head.some(h => /类别|有效期|失效/.test(h));
    const out = [];
    for(let i = 1; i < rows.length; i++){
      const r = rows[i];
      const n = parseInt(String(r[0]).trim(), 10);
      if(!Number.isFinite(n)) continue;
      const title = String(r[1] == null ? '' : r[1]).trim();
      if(!title) continue;
      let l = null;
      const lm = String(r[7] == null ? '' : r[7]).match(/(\d+)/);
      if(lm) l = +lm[1];
      let exp = null;
      const ev = r[11];
      if(ev instanceof Date) exp = ev.getFullYear() + '-' + String(ev.getMonth() + 1).padStart(2, '0') + '-' + String(ev.getDate()).padStart(2, '0');
      else if(typeof ev === 'number' && ev > 20000 && ev < 80000) exp = U.serialDate(ev);
      else { const em = String(ev == null ? '' : ev).trim().match(/(\d{4})[-\/年.](\d{1,2})[-\/月.](\d{1,2})/); if(em) exp = em[1] + '-' + em[2].padStart(2, '0') + '-' + em[3].padStart(2, '0'); }
      out.push({
        t: U.normTrack({
          n, t: title, a: String(r[2] == null ? '' : r[2]).trim(),
          d: [r[3], r[4], r[5], r[6]].map(x => String(x == null ? '' : x).trim()),
          l, s: U.durSec(r[8]), f: String(r[9] == null ? '' : r[9]).trim(),
          c: U.catFromText(r[10]), exp, off: /^(是|true|1|y|yes)$/i.test(String(r[12] == null ? '' : r[12]).trim())
        }),
        meta: hasMeta
      });
    }
    if(!out.length) throw new Error('未解析到有效曲目行');
    return out;
  }
  function applyImport(items, mode){
    let added = 0, updated = 0;
    if(mode === 'replace'){
      store.setTracks(items.map(x => x.t));
      added = items.length;
    } else {
      const arr = store.tracks.slice();
      items.forEach(({ t, meta }) => {
        const i = arr.findIndex(x => x.n === t.n);
        if(i >= 0){
          const old = arr[i];
          arr[i] = Object.assign({}, t, meta ? {} : { c: old.c, exp: old.exp, off: old.off });
          updated++;
        } else { arr.push(t); added++; }
      });
      store.setTracks(arr);
    }
    logs.add('data.import', '曲目数据', (mode === 'replace' ? '完全替换' : '合并更新') + '：新增 ' + added + '，更新 ' + updated);
    store.saveTracks(); PUTING.charts.renderAll(); renderList();
    return { added, updated };
  }
  async function handleFile(file){
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if(ext === 'json'){
      let o; try { o = JSON.parse(await file.text()); } catch(e){ throw new Error('JSON 解析失败：' + e.message); }
      const arr = Array.isArray(o) ? o : (o && Array.isArray(o.tracks) ? o.tracks : null);
      if(!arr || !arr.length || typeof arr[0] !== 'object' || !('t' in arr[0]) || !('d' in arr[0])) throw new Error('JSON 格式不正确：需要 tracks 数组（参见 json/tracks.schema.json）');
      return arr.map(t => ({ t: U.normTrack(Object.assign({}, t, { n: parseInt(t.n, 10) })), meta: true })).filter(x => Number.isFinite(x.t.n) && x.t.t);
    }
    let rows;
    if(ext === 'csv'){ rows = U.csvParse(await file.text()); }
    else if(typeof XLSX !== 'undefined'){
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
    } else throw new Error('XLSX 组件未加载（js/lib/xlsx.full.min.js），请改用 CSV / JSON');
    return fromRows(rows);
  }

  /* ---------- 导出 ---------- */
  function exportRows(){
    return store.tracks.slice().sort((a, b) => a.n - b.n).map(t =>
      [t.n, t.t, t.a, t.d[0], t.d[1], t.d[2], t.d[3], t.l == null ? '' : t.l, U.fmtDurFull(t.s), t.f, CAT_TEXT[t.c] || '', t.exp || '', t.off ? '是' : '否']);
  }
  function exportXlsx(){
    if(typeof XLSX === 'undefined'){ alert('XLSX 组件未加载，请改用导出JSON'); return; }
    const ws = XLSX.utils.aoa_to_sheet([cfg.exportHeader, ...exportRows()]);
    ws['!cols'] = [{wch:6},{wch:32},{wch:28},{wch:14},{wch:14},{wch:18},{wch:18},{wch:14},{wch:10},{wch:80},{wch:10},{wch:12},{wch:9}];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'PUTING曲目');
    XLSX.writeFile(wb, 'PUTING曲目信息_导出.xlsx');
    logs.add('data.export', '曲目数据', '导出 XLSX（' + store.tracks.length + ' 首）');
  }
  function exportJson(){
    const payload = { version: 2, exportedAt: new Date().toISOString(), tracks: store.tracks.slice().sort((a, b) => a.n - b.n) };
    U.downloadBlob('tracks.json', new Blob([JSON.stringify(payload, null, 1)], { type: 'application/json' }));
    logs.add('data.export', '曲目数据', '导出 tracks.json（可替换 data/谱面/tracks.json）');
  }
  function downloadTemplate(kind){
    const sample = [901, '示例曲目（可删除本行）', '示例曲师', '6（6.5）', '12（12.3）', '15+（15.6（2D-3D）', '17（17.2（3D）', 25, '02:30:00', '在此填写核心谱面特点', 'Original', '2027-12-31', '否'];
    if(kind === 'xlsx'){
      if(typeof XLSX === 'undefined'){ alert('XLSX 组件未加载，请改用 CSV / JSON 模板'); return; }
      const ws = XLSX.utils.aoa_to_sheet([cfg.exportHeader, sample]);
      ws['!cols'] = [{wch:6},{wch:32},{wch:28},{wch:14},{wch:14},{wch:18},{wch:18},{wch:14},{wch:10},{wch:80},{wch:10},{wch:12},{wch:9}];
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'PUTING曲目');
      XLSX.writeFile(wb, 'PUTING曲目导入模板.xlsx');
    } else if(kind === 'csv'){
      U.downloadBlob('PUTING曲目导入模板.csv', new Blob([U.csvBuild([cfg.exportHeader, sample])], { type: 'text/csv;charset=utf-8' }));
    } else {
      const tpl = { version: 2, tracks: [{ n: 901, t: '示例曲目（可删除本条）', a: '示例曲师', d: ['6（6.5）', '12（12.3）', '15+（15.6（2D-3D）', '17（17.2（3D）'], l: 25, s: 150, f: '在此填写核心谱面特点', c: 'original', exp: '2027-12-31', off: false }] };
      U.downloadBlob('PUTING曲目导入模板.json', new Blob([JSON.stringify(tpl, null, 2)], { type: 'application/json' }));
    }
    logs.add('data.export', '模板', '下载 ' + kind.toUpperCase() + ' 模板');
  }

  /* ---------- 日志界面 ---------- */
  function renderLogs(){
    const range = $('#logRange').value, type = $('#logType').value;
    const arr = logs.list(range, type);
    $('#logCount').textContent = arr.length + ' 条';
    $('#logList').innerHTML = arr.length ? arr.map(e =>
      '<div class="log-row"><span class="log-time">' + U.fmtLogTime(e.ts) + '</span>' +
      '<span class="log-type">' + U.esc(logs.TYPES[e.type] || e.type) + '</span>' +
      '<span class="log-detail">' + U.esc((e.target ? e.target + '　' : '') + (e.detail || '')) + '</span></div>'
    ).join('') : '<div class="log-empty"><span>该时间段内暂无日志</span></div>';
  }
  function exportLogs(fmt){
    const range = $('#logRange').value, type = $('#logType').value;
    const arr = logs.list(range, type).slice().reverse();
    const name = 'puting-record_' + U.todayStr();
    if(fmt === 'csv'){
      const rows = [['时间', '类型', '对象', '详情'], ...arr.map(e => [e.ts, logs.TYPES[e.type] || e.type, e.target, e.detail])];
      U.downloadBlob(name + '.csv', new Blob([U.csvBuild(rows)], { type: 'text/csv;charset=utf-8' }));
    } else {
      U.downloadBlob(name + '.json', new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), range, entries: arr }, null, 1)], { type: 'application/json' }));
    }
    logs.add('log.export', '操作日志', arr.length + ' 条（' + fmt.toUpperCase() + '，请存档至 record/）');
    renderLogs();
  }

  /* ---------- 弹窗与选项卡 ---------- */
  function setTab(name){
    document.querySelectorAll('#mgrTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
    $('#tabEdit').hidden = name !== 'edit';
    $('#tabImport').hidden = name !== 'import';
    $('#tabLogs').hidden = name !== 'logs';
    $('#editor').hidden = true; $('#mgrTabs').hidden = false;
    if(name === 'edit') renderList();
    if(name === 'logs') renderLogs();
  }
  function open(){ $('#mgrOverlay').classList.remove('hidden'); setTab('edit'); }
  function close(){ $('#mgrOverlay').classList.add('hidden'); }

  function init(){
    $('#btnMgr').addEventListener('click', open);
    $('#mgrClose').addEventListener('click', close);
    $('#mgrOverlay').addEventListener('click', e => { if(e.target === e.currentTarget) close(); });
    $('#mgrTabs').addEventListener('click', e => { const b = e.target.closest('button'); if(b) setTab(b.dataset.tab); });
    $('#mgrQ').addEventListener('input', e => { mq = e.target.value; renderList(); });
    $('#btnAdd').addEventListener('click', () => openEditor(null));
    $('#tracklist').addEventListener('click', e => { const b = e.target.closest('[data-edit]'); if(b) openEditor(+b.dataset.edit); });
    $('#btnReset').addEventListener('click', () => {
      if(!confirm('恢复内置曲目数据？当前浏览器中的修改与导入数据将被清除。')) return;
      store.resetTracks(); logs.add('data.reset', '曲目数据', ''); PUTING.charts.renderAll(); renderList();
    });
    $('#edCancel').addEventListener('click', showList);
    $('#edSave').addEventListener('click', saveEditor);
    $('#btnDel').addEventListener('click', delTrack);
    /* 导入 */
    $('#file2').addEventListener('change', async e => {
      const f = e.target.files[0]; const st = $('#mstatus2');
      st.classList.remove('err'); pending = null; $('#mapply2').disabled = true;
      if(!f){ $('#filelabel2').textContent = '选择文件…'; return; }
      $('#filelabel2').textContent = f.name;
      try {
        pending = await handleFile(f);
        st.textContent = '已解析 ' + pending.length + ' 首曲目，选择模式后点击「导入」。';
        $('#mapply2').disabled = false;
      } catch(err){ st.textContent = err.message; st.classList.add('err'); }
    });
    $('#mapply2').addEventListener('click', () => {
      if(!pending) return;
      const mode = document.querySelector('input[name="mode2"]:checked').value;
      if(mode === 'replace' && !confirm('完全替换将清除现有全部曲目数据，确定继续？')) return;
      const r = applyImport(pending, mode);
      $('#mstatus2').textContent = '导入完成：新增 ' + r.added + ' 首，更新 ' + r.updated + ' 首。';
      pending = null; $('#mapply2').disabled = true; $('#filelabel2').textContent = '选择文件…'; $('#file2').value = '';
    });
    /* 日志 */
    const sel = $('#logType');
    Object.keys(logs.TYPES).forEach(k => { const o = document.createElement('option'); o.value = k; o.textContent = logs.TYPES[k]; sel.appendChild(o); });
    $('#logRange').addEventListener('change', renderLogs);
    $('#logType').addEventListener('change', renderLogs);
    $('#btnLogExportJson').addEventListener('click', () => exportLogs('json'));
    $('#btnLogExportCsv').addEventListener('click', () => exportLogs('csv'));
    $('#btnLogClear').addEventListener('click', () => {
      if(!confirm('清空全部操作日志？建议先导出存档。')) return;
      logs.clear(); renderLogs();
    });
    /* 顶栏导出 */
    $('#btnExportXlsx').addEventListener('click', exportXlsx);
    $('#btnExportJson').addEventListener('click', exportJson);
    $('#tplMenu').addEventListener('click', e => { const b = e.target.closest('[data-tpl]'); if(b){ downloadTemplate(b.dataset.tpl); $('#tplMenu').classList.add('hidden'); } });
  }
  return { init, open, close, exportXlsx, exportJson, downloadTemplate, renderLogs, fromRows, applyImport };
})();