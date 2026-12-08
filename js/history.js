/* ============================================================
   history.js · 更新历史视图（网页端新增 / 修改 / 删除版本说明）
   数据：data/更新历史说明文档/history.json + localStorage 覆盖层
   ============================================================ */
window.PUTING = window.PUTING || {};
PUTING.history = (function(){
  const U = PUTING.utils, $ = U.$, store = PUTING.store, logs = PUTING.logs;
  let editIdx = null; /* null = 新增；否则为 store.history 下标 */

  function sortedIdx(){
    return store.history.map((v, i) => i).sort((a, b) => {
      const va = store.history[a], vb = store.history[b];
      return String(vb.date || '').localeCompare(String(va.date || '')) ||
             String(vb.version || '').localeCompare(String(va.version || ''));
    });
  }
  function render(){
    const arr = store.history, body = $('#histBody');
    if(!arr.length){ body.innerHTML = '<div class="hist-empty">暂无版本记录，点击「＋ 新增版本」添加。</div>'; return; }
    body.innerHTML = sortedIdx().map(i => {
      const v = arr[i];
      return '<div class="hist-card">' +
        '<div class="hist-top"><span class="hist-ver">v' + U.esc(v.version) + '</span>' +
        '<span class="hist-date">' + U.esc(v.date || '') + '</span>' +
        '<span class="hist-title">' + U.esc(v.title || '') + '</span>' +
        '<span class="hist-ops"><button class="btn mini" data-hedit="' + i + '" type="button"><span>编辑</span></button>' +
        '<button class="btn mini" data-hdel="' + i + '" type="button"><span>删除</span></button></span></div>' +
        '<ul class="hist-items">' + (v.items || []).map(x => '<li>' + U.esc(x) + '</li>').join('') + '</ul>' +
        (v.notes ? '<div class="hist-notes">' + U.esc(v.notes) + '</div>' : '') +
        '</div>';
    }).join('');
  }
  function openEditor(i){
    editIdx = i;
    const v = i == null ? { version: '', date: U.todayStr(), title: '', items: [], notes: '' } : store.history[i];
    $('#hfTitleHead').textContent = i == null ? '新增版本' : '编辑版本 v' + v.version;
    $('#hfVersion').value = v.version || '';
    $('#hfDate').value = v.date || U.todayStr();
    $('#hfTitle').value = v.title || '';
    $('#hfItems').value = (v.items || []).join('\n');
    $('#hfNotes').value = v.notes || '';
    const st = $('#hfStatus'); st.textContent = ''; st.classList.remove('err');
    $('#histOverlay').classList.remove('hidden');
  }
  function closeEditor(){ $('#histOverlay').classList.add('hidden'); }
  function save(){
    const version = $('#hfVersion').value.trim(), date = $('#hfDate').value, title = $('#hfTitle').value.trim();
    const items = $('#hfItems').value.split('\n').map(s => s.trim()).filter(Boolean);
    const notes = $('#hfNotes').value.trim();
    const st = $('#hfStatus'); st.classList.remove('err');
    if(!version){ st.textContent = '请填写版本号'; st.classList.add('err'); return; }
    if(!title){ st.textContent = '请填写标题'; st.classList.add('err'); return; }
    const rec = { version, date: date || U.todayStr(), title, items, notes };
    if(editIdx == null){ store.history.push(rec); logs.add('history.add', 'v' + version, title); }
    else { store.history[editIdx] = rec; logs.add('history.edit', 'v' + version, title); }
    store.saveHistory(); closeEditor(); render();
  }
  function del(i){
    const v = store.history[i];
    if(!confirm('确定删除版本 v' + v.version + '（' + (v.title || '') + '）的更新说明？')) return;
    store.history.splice(i, 1);
    logs.add('history.delete', 'v' + v.version, v.title || '');
    store.saveHistory(); render();
  }
  function exportJSON(){
    const payload = { version: 1, exportedAt: new Date().toISOString(), versions: store.history };
    U.downloadBlob('history.json', new Blob([JSON.stringify(payload, null, 1)], { type: 'application/json' }));
    logs.add('data.export', '更新历史', '导出 history.json（可替换 data/更新历史说明文档/history.json）');
  }
  function importJSON(text){
    let o; try { o = JSON.parse(text); } catch(e){ alert('JSON 解析失败：' + e.message); return; }
    const arr = Array.isArray(o) ? o : (o && Array.isArray(o.versions) ? o.versions : null);
    if(!arr || !arr.every(v => v && typeof v === 'object' && v.version != null)){ alert('格式不正确：需要 versions 数组（参见 json/history.schema.json）'); return; }
    const norm = arr.map(v => ({ version: String(v.version), date: String(v.date || ''), title: String(v.title || ''), items: Array.isArray(v.items) ? v.items.map(String) : [], notes: String(v.notes || '') }));
    if(!confirm('以导入的 ' + norm.length + ' 个版本替换当前更新历史？')) return;
    store.history.length = 0; norm.forEach(v => store.history.push(v));
    logs.add('history.import', '更新历史', norm.length + ' 个版本');
    store.saveHistory(); render();
  }
  function reset(){
    if(!confirm('恢复内置更新历史？当前修改将被清除。')) return;
    store.resetHistory(); logs.add('history.reset', '更新历史', ''); render();
  }
  function init(){
    $('#btnHistAdd').addEventListener('click', () => openEditor(null));
    $('#btnHistExport').addEventListener('click', exportJSON);
    $('#btnHistReset').addEventListener('click', reset);
    $('#histImportFile').addEventListener('change', async e => {
      const f = e.target.files[0]; if(!f) return;
      importJSON(await f.text()); e.target.value = '';
    });
    $('#histBody').addEventListener('click', e => {
      const ed = e.target.closest('[data-hedit]'); if(ed){ openEditor(+ed.dataset.hedit); return; }
      const dl = e.target.closest('[data-hdel]'); if(dl){ del(+dl.dataset.hdel); }
    });
    $('#histClose').addEventListener('click', closeEditor);
    $('#hfCancel').addEventListener('click', closeEditor);
    $('#hfSave').addEventListener('click', save);
    $('#histOverlay').addEventListener('click', e => { if(e.target === e.currentTarget) closeEditor(); });
  }
  return { init, render };
})();