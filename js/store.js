/* ============================================================
   store.js · 数据层
   加载顺序：data/*.json（服务器数据）→ 失败时用 js/data-fallback.js
   网页端修改保存在 localStorage（覆盖层），「恢复内置」回到数据文件。
   后期扩充：新增数据集时在 config.paths/keys 注册并在此加载即可。
   ============================================================ */
window.PUTING = window.PUTING || {};
PUTING.store = (function(){
  const cfg = PUTING.config, U = PUTING.utils;
  const state = { tracks: [], specs: null, history: [] };
  const baseline = { tracks: null, specs: null, history: null };
  const custom = { tracks: false, history: false };
  const source = { tracks: 'fallback', specs: 'fallback', history: 'fallback' };

  const clone = o => JSON.parse(JSON.stringify(o));
  async function fetchJSON(p){
    const r = await fetch(p, { cache: 'no-cache' });
    if(!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  const validTracks = d => Array.isArray(d) && d.length && typeof d[0] === 'object' && 't' in d[0] && 'd' in d[0];
  const validHistory = d => Array.isArray(d) && d.every(v => v && typeof v === 'object' && 'version' in v);

  async function init(){
    for(const k of ['tracks', 'specs', 'history']){
      let base = null, src = 'fallback';
      try { base = await fetchJSON(cfg.paths[k]); src = 'file'; }
      catch(e){ base = clone((PUTING.fallback || {})[k]); }
      if(k === 'history' && base && Array.isArray(base.versions)) base = base.versions;
      if(k === 'tracks') base = (base || []).map(U.normTrack);
      baseline[k] = base; source[k] = src;
      if(k === 'specs'){ state.specs = base; continue; }
      let loaded = false;
      try {
        const raw = localStorage.getItem(cfg.keys[k]);
        if(raw){
          const d = JSON.parse(raw);
          if(k === 'tracks' && validTracks(d)){ state.tracks = d.map(U.normTrack); custom.tracks = true; loaded = true; }
          if(k === 'history' && validHistory(d)){ state.history = d; custom.history = true; loaded = true; }
        }
      } catch(e){}
      if(!loaded) state[k] = clone(base) || [];
    }
  }
  function persist(k){ try { localStorage.setItem(cfg.keys[k], JSON.stringify(state[k])); } catch(e){} }

  return {
    init,
    get tracks(){ return state.tracks; },
    get specs(){ return state.specs; },
    get history(){ return state.history; },
    isCustom(k){ return !!custom[k]; },
    sourceOf(k){ return source[k]; },
    setTracks(arr){ state.tracks = arr.map(U.normTrack); },
    saveTracks(){ custom.tracks = true; persist('tracks'); },
    resetTracks(){ state.tracks = clone(baseline.tracks || []); custom.tracks = false; try { localStorage.removeItem(cfg.keys.tracks); } catch(e){} },
    saveHistory(){ custom.history = true; persist('history'); },
    resetHistory(){ state.history = clone(baseline.history || []); custom.history = false; try { localStorage.removeItem(cfg.keys.history); } catch(e){} }
  };
})();