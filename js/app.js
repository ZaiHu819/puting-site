/* ============================================================
   app.js · 应用入口（初始化 / 哈希路由 / 顶栏与移动端菜单）
   视图：#/query 谱面查询 · #/specs 技术规格 · #/history 更新历史
   ============================================================ */
(function(){
  const U = PUTING.utils, $ = U.$;

  function closeMenus(){
    $('#tplMenu').classList.add('hidden');
    $('#mobMenu').classList.add('hidden');
  }
  function route(){
    const h = location.hash;
    const specs = h === '#/specs', hist = h === '#/history';
    document.body.classList.toggle('specs-mode', specs);
    document.body.classList.toggle('history-mode', hist);
    $('#viewQuery').hidden = specs || hist;
    $('#viewSpecs').hidden = !specs;
    $('#viewHistory').hidden = !hist;
    $('#brandSub').textContent = specs ? '相关技术规格' : (hist ? '版本更新历史' : '收录曲目 · 谱面难度查询');
    $('#navSpecs').classList.toggle('on', specs);
    $('#navHistory').classList.toggle('on', hist);
    closeMenus();
    window.scrollTo(0, 0);
  }

  async function boot(){
    await PUTING.store.init();
    PUTING.logs.load();
    PUTING.specs.render();
    PUTING.history.render();
    PUTING.charts.renderAll();
    PUTING.charts.init();
    PUTING.history.init();
    PUTING.editor.init();

    window.addEventListener('hashchange', route);
    route();

    /* 顶栏：模板菜单 / 移动端数据菜单 */
    $('#btnTpl').addEventListener('click', e => { e.stopPropagation(); $('#mobMenu').classList.add('hidden'); $('#tplMenu').classList.toggle('hidden'); });
    $('#btnMobMenu').addEventListener('click', e => { e.stopPropagation(); $('#tplMenu').classList.add('hidden'); $('#mobMenu').classList.toggle('hidden'); });
    $('#mobMenu').addEventListener('click', e => {
      const b = e.target.closest('[data-mact]'); if(!b) return;
      const act = b.dataset.mact;
      closeMenus();
      if(act === 'mgr') PUTING.editor.open();
      else if(act === 'xlsx') PUTING.editor.exportXlsx();
      else if(act === 'json') PUTING.editor.exportJson();
      else if(act === 'tpl-xlsx') PUTING.editor.downloadTemplate('xlsx');
      else if(act === 'tpl-csv') PUTING.editor.downloadTemplate('csv');
      else if(act === 'tpl-json') PUTING.editor.downloadTemplate('json');
    });
    document.addEventListener('click', e => { if(!e.target.closest('.menu-wrap')) closeMenus(); });
    document.addEventListener('keydown', e => {
      if(e.key !== 'Escape') return;
      closeMenus();
      if(!$('#histOverlay').classList.contains('hidden')) $('#histOverlay').classList.add('hidden');
      else if(!$('#mgrOverlay').classList.contains('hidden')) PUTING.editor.close();
    });
  }
  boot();
})();