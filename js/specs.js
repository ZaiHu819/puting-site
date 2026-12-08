/* ============================================================
   specs.js · 技术规格视图
   依据 data/技术规格/specs.json 渲染；修改规格只需改数据文件。
   block 类型：h3 / p / ul / ol / note / quote / chips
   （p/ul/ol/note 内的 html 为站点自维护的可信内容）
   ============================================================ */
window.PUTING = window.PUTING || {};
PUTING.specs = (function(){
  const U = PUTING.utils, $ = U.$;
  function blockHTML(b){
    switch(b.type){
      case 'h3': return '<h3>' + U.esc(b.text) + '</h3>';
      case 'p': return '<p' + (b.muted ? ' class="muted"' : '') + '>' + (b.html || '') + '</p>';
      case 'ul': return '<ul>' + (b.items || []).map(i => '<li>' + i + '</li>').join('') + '</ul>';
      case 'ol': return '<ol>' + (b.items || []).map(i => '<li>' + i + '</li>').join('') + '</ol>';
      case 'note': return '<div class="note-card">' + (b.paragraphs || []).map(p => '<p>' + p + '</p>').join('') + '</div>';
      case 'quote': return '<div class="quote">' + U.esc(b.text || '') +
        ((b.buttons && b.buttons.length) ? '<div class="quote-btns">' + b.buttons.map(x => '<span>' + U.esc(x) + '</span>').join('') + '</div>' : '') + '</div>';
      case 'chips': return '<p>' + (b.items || []).map(i => '<span class="code-chip">' + U.esc(i) + '</span>').join('') + '</p>';
      default: return '';
    }
  }
  function render(){
    const s = PUTING.store.specs;
    if(!s){ $('#specsBody').innerHTML = '<p class="muted">规格数据缺失，请检查 data/技术规格/specs.json。</p>'; return; }
    let h = '<h1>' + U.esc(s.title || '技术规格') + '</h1>' +
      '<p class="lead">整理自 ' + U.esc(s.source || '') + ' · 难度定数以曲目表格单元格为准</p>';
    (s.sections || []).forEach(sec => {
      h += '<section><h2>' + U.esc(sec.title || '') + '</h2>' + (sec.blocks || []).map(blockHTML).join('') + '</section>';
    });
    $('#specsBody').innerHTML = h;
  }
  return { render };
})();