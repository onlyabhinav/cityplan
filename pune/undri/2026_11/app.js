/* PMC DP viewer – Undri Sector 4, sheets 13 + 14 */
(() => {
  const D = window.DP_DATA, M = D.meta;
  const PLAN_Z = 6, IDX_Z = 5;           // native max zoom of each tile pyramid
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fullForm = c => D.abbr[c] || '';
  const statusOf = f => f.status || 'active';
  const STATUS_TXT = {active:'', modified:'Modified', new:'New (M4)', deleted:'Deleted / shifted'};

  // ---------- map ----------
  const map = L.map('map', {crs: L.CRS.Simple, minZoom: 1, maxZoom: 8, zoomSnap: .25, zoomDelta: .5,
    wheelPxPerZoomLevel: 90, attributionControl: true, doubleClickZoom: true});
  map.attributionControl.setPrefix('');
  const px = (x, y, z = PLAN_Z) => map.unproject([x, y], z);
  const toPx = (ll, z = PLAN_Z) => map.project(ll, z);
  const unit = r => r / Math.pow(2, PLAN_Z);   // px at native zoom -> CRS units

  const planBounds = L.latLngBounds(px(0, M.h), px(M.w, 0));
  const idxBounds = L.latLngBounds(px(0, D.index.h, IDX_Z), px(D.index.w, 0, IDX_Z));
  const planTiles = L.tileLayer('tiles/combined/{z}/{x}/{y}.webp', {
    maxNativeZoom: PLAN_Z, maxZoom: 8, minZoom: 0, bounds: planBounds, noWrap: true, keepBuffer: 4,
    attribution: 'Source: <a href="https://www.pmc.gov.in" target="_blank" rel="noopener">PMC</a> Draft DP sheets 13 &amp; 14 · indicative copy'});
  const idxTiles = L.tileLayer('tiles/index/{z}/{x}/{y}.webp', {
    maxNativeZoom: IDX_Z, maxZoom: 7, minZoom: 0, bounds: idxBounds, noWrap: true,
    attribution: 'Source: PMC Draft DP index sheet · indicative copy'});

  // ---------- layers ----------
  const gRes = L.layerGroup(), gMod = L.layerGroup(), gSn = L.layerGroup(), gSeam = L.layerGroup(), gHi = L.layerGroup(), gIdx = L.layerGroup();
  const byKey = new Map();   // feature -> marker

  const resStyle = f => {
    const s = statusOf(f);
    if (s === 'deleted') return {color: '#6b7280', weight: 2, dashArray: '4 4', fillOpacity: .05};
    if (s === 'new' || s === 'modified') return {color: '#1d5fd1', weight: 2.5, fillOpacity: .06};
    return {color: '#d9472b', weight: 2, fillOpacity: .04};
  };

  function popupHtml(f) {
    if (f.t === 'res') {
      const s = statusOf(f), mods = (f.note.match(/M4\/\d+/g) || []);
      return `<div class="pop"><h3>Resv. No. ${esc(f.id)} ${s !== 'active' ? `<span class="badge ${s}">${STATUS_TXT[s]}</span>` : ''}</h3>
        ${f.code ? `<div><span class="code">${esc(f.code)}</span> – ${esc(fullForm(f.code))}</div>` : '<div><i>Use label not legible on scan</i></div>'}
        ${f.note ? `<div class="note">${esc(f.note)}</div>` : ''}
        ${mods.map(m => `<div><a data-mod="${m}">Read ${m} →</a></div>`).join('')}
        <small style="color:#667">Sheet ${f.sheet} · <a data-link="${esc(f.id)}">copy link</a></small></div>`;
    }
    if (f.t === 'mod') {
      const t = D.schedule[f.id] || [];
      return `<div class="pop"><h3 style="color:#1d5fd1">Modification ${esc(f.id)}</h3>
        <div class="modtxt">${t.map(p => `<p>${esc(p)}</p>`).join('')}</div>
        <small style="color:#667">Sheet ${f.sheet} · <a data-link="${esc(f.id)}">copy link</a></small></div>`;
    }
    return `<div class="pop"><h3>Survey No. ${esc(f.id)}</h3><small style="color:#667">Sheet ${f.sheet} · position of label on plan</small></div>`;
  }

  D.features.forEach(f => {
    const ll = px(f.x, f.y);
    let m;
    if (f.t === 'res') { m = L.circle(ll, {radius: unit(46), ...resStyle(f)}).addTo(gRes);
      m.bindTooltip(`${f.id} ${f.code ? '· ' + f.code : ''}`, {direction: 'top', offset: [0, -6]}); }
    else if (f.t === 'mod') { m = L.circle(ll, {radius: unit(46), color: '#1d5fd1', weight: 2.5, fillOpacity: .06}).addTo(gMod);
      m.bindTooltip(f.id, {direction: 'top'}); }
    else { m = L.circle(ll, {radius: unit(34), color: '#111', weight: 1.5, fillOpacity: 0, dashArray: '2 3'}).addTo(gSn);
      m.bindTooltip('S.No. ' + f.id, {direction: 'top'}); }
    m.bindPopup(() => popupHtml(f), {maxWidth: 320});
    m.on('popupopen', () => setHash(f));
    byKey.set(f, m);
  });

  // sheet join line + labels
  L.polyline([px(0, M.seam), px(M.w, M.seam)], {color: '#111', weight: 1.5, dashArray: '10 8', opacity: .7, interactive: false}).addTo(gSeam);
  L.tooltip({permanent: true, direction: 'right', className: 'sheet-label', offset: [0, -14]}).setLatLng(px(120, M.seam)).setContent('▲ Sheet 13/27').addTo(gSeam);
  L.tooltip({permanent: true, direction: 'right', className: 'sheet-label', offset: [0, 14]}).setLatLng(px(120, M.seam)).setContent('▼ Sheet 14/27').addTo(gSeam);

  // index sheet hotspots
  D.index.sheets.forEach(s => {
    const [x0, y0, x1, y1] = s.box;
    const r = L.rectangle([px(x0, y1, IDX_Z), px(x1, y0, IDX_Z)], {
      color: s.loaded ? '#1f6feb' : '#999', weight: 3, fillOpacity: s.loaded ? .12 : .05, dashArray: s.loaded ? null : '6 6'}).addTo(gIdx);
    r.bindTooltip(s.loaded ? `Sheet ${s.n} – open in plan view` : `Sheet ${s.n} – not loaded in this viewer`, {sticky: true});
    if (s.loaded) r.on('click', () => { setView('plan'); fitSheet(s.n); });
  });

  // ---------- views ----------
  let view = 'plan';
  function setView(v) {
    view = v;
    document.querySelectorAll('.views button').forEach(b => b.classList.toggle('on', b.dataset.view === v));
    [planTiles, idxTiles, gRes, gMod, gSn, gSeam, gHi, gIdx].forEach(l => map.removeLayer(l));
    if (v === 'plan') {
      planTiles.addTo(map); gHi.addTo(map); syncLayers();
      map.setMaxBounds(planBounds.pad(.3)); map.setMinZoom(1); fitPlan();
    } else {
      idxTiles.addTo(map); gIdx.addTo(map);
      map.setMaxBounds(idxBounds.pad(.3)); map.fitBounds(idxBounds);
    }
    document.querySelector('.toolbar').style.display = v === 'plan' ? '' : 'none';
  }
  const fitPlan = () => map.fitBounds(planBounds, {padding: [10, 10]});
  const fitSheet = n => map.fitBounds(n === 13 ? L.latLngBounds(px(0, M.seam), px(M.w, 0)) : L.latLngBounds(px(0, M.h), px(M.w, M.seam)));
  function syncLayers() {
    if (view !== 'plan') return;
    [[gRes, 'lRes'], [gMod, 'lMod'], [gSn, 'lSn'], [gSeam, 'lSeam']].forEach(([g, id]) => $(id).checked ? g.addTo(map) : map.removeLayer(g));
  }
  ['lRes', 'lMod', 'lSn', 'lSeam'].forEach(id => $(id).addEventListener('change', syncLayers));
  document.querySelectorAll('.views button').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  $('homeBtn').onclick = fitPlan;

  // ---------- focus a feature ----------
  function focus(f, open = true) {
    if (view !== 'plan') setView('plan');
    const layerFor = {res: 'lRes', mod: 'lMod', sn: 'lSn'}[f.t];
    if (!$(layerFor).checked) { $(layerFor).checked = true; syncLayers(); }
    const ll = px(f.x, f.y);
    map.flyTo(ll, Math.max(map.getZoom(), 5.5), {duration: .6});
    gHi.clearLayers();
    const ring = L.circle(ll, {radius: unit(70), color: '#ff2d55', weight: 4, fill: false, className: 'pulse', interactive: false}).addTo(gHi);
    setTimeout(() => gHi.hasLayer(ring) && gHi.removeLayer(ring), 4000);
    if (open) map.once('moveend', () => byKey.get(f).openPopup());
  }

  // ---------- search ----------
  const codes = [...new Set(D.features.filter(f => f.t === 'res' && f.code).map(f => f.code))].sort();
  $('fCode').innerHTML += codes.map(c => {
    const n = D.features.filter(f => f.code === c).length;
    return `<option value="${esc(c)}">${esc(c)} – ${esc(fullForm(c))} (${n})</option>`;
  }).join('');

  const norm = s => s.toLowerCase().replace(/\s+/g, '');
  function score(f, q) {
    if (!q) return 1;
    const qn = norm(q);
    const id = norm(f.id), code = norm(f.code || ''), full = (fullForm(f.code) || '').toLowerCase();
    // explicit forms
    let m;
    if ((m = qn.match(/^(?:s\.?no\.?|sno|sn|survey)(\d+)$/))) return f.t === 'sn' && f.id === m[1] ? 100 : 0;
    if ((m = qn.match(/^m4?\/?(\d+)$/)) && qn.startsWith('m')) return f.t === 'mod' && f.id === 'M4/' + m[1] ? 100 : (f.t === 'res' && (f.note || '').includes('M4/' + m[1]) ? 60 : 0);
    if ((m = qn.match(/^4\/(\d+)$/))) return f.t === 'res' && f.id === '4/' + m[1] ? 100 : 0;
    if (/^\d+$/.test(qn)) return f.t === 'res' && f.id === '4/' + qn ? 90 : f.t === 'sn' && f.id === qn ? 85 : f.t === 'mod' && f.id === 'M4/' + qn ? 70 : 0;
    if (code && code === qn) return 95;
    if (code && code.startsWith(qn)) return 60;
    if (full.includes(q.toLowerCase())) return 50;
    if ((f.note || '').toLowerCase().includes(q.toLowerCase())) return 30;
    if (f.t === 'mod' && (D.schedule[f.id] || []).join(' ').toLowerCase().includes(q.toLowerCase())) return 25;
    return 0;
  }
  let current = [];
  function runSearch() {
    const q = $('q').value.trim(), ft = $('fType').value, fc = $('fCode').value, fs = $('fStatus').value;
    current = D.features
      .filter(f => (ft === 'all' || f.t === ft) && (!fc || f.code === fc) && (!fs || (f.t === 'res' && statusOf(f) === fs)))
      .map(f => [f, score(f, q)]).filter(([, s]) => s > 0)
      .sort((a, b) => b[1] - a[1] || order(a[0]) - order(b[0])).map(([f]) => f);
    $('count').textContent = `${current.length} result${current.length === 1 ? '' : 's'}`;
    $('results').innerHTML = current.slice(0, 300).map((f, i) => {
      const s = statusOf(f);
      const label = f.t === 'res' ? `${esc(f.code || '—')} <span style="color:#667">${esc(fullForm(f.code))}</span>${s !== 'active' ? `<span class="badge ${s}">${STATUS_TXT[s]}</span>` : ''}`
        : f.t === 'mod' ? esc((D.schedule[f.id] || [''])[0].slice(0, 70)) + '…' : 'Survey number';
      const tag = f.t === 'res' ? f.id : f.t === 'mod' ? f.id : 'S.No ' + f.id;
      return `<li data-i="${i}"><span class="tag ${f.t}">${esc(tag)}</span><span class="rtext">${label}<small>Sheet ${f.sheet}</small></span></li>`;
    }).join('');
  }
  const order = f => ({res: 0, mod: 1000, sn: 2000}[f.t]) + parseInt(f.id.split('/').pop(), 10);
  $('results').addEventListener('click', e => {
    const li = e.target.closest('li'); if (!li) return;
    document.querySelectorAll('#results li.sel').forEach(x => x.classList.remove('sel'));
    li.classList.add('sel'); focus(current[+li.dataset.i]);
  });
  ['q', 'fType', 'fCode', 'fStatus'].forEach(id => $(id).addEventListener('input', runSearch));
  $('showAll').onclick = () => {
    if (!current.length) return;
    if (view !== 'plan') setView('plan');
    map.closePopup(); gHi.clearLayers();
    current.forEach(f => L.circle(px(f.x, f.y), {radius: unit(75), color: '#ff2d55', weight: 3, fill: false, interactive: false}).addTo(gHi));
    map.fitBounds(L.latLngBounds(current.map(f => px(f.x, f.y))).pad(.15), {maxZoom: 5.5});
  };

  // ---------- modifications tab ----------
  const modIds = Object.keys(D.schedule).sort((a, b) => parseInt(a.slice(3)) - parseInt(b.slice(3)));
  $('modList').innerHTML = modIds.map(id => {
    const n = D.features.filter(f => f.t === 'mod' && f.id === id).length;
    return `<div class="mod" id="mod-${id.replace('/', '-')}"><h5>${id}<button class="link" data-loc="${id}">${n ? `Locate (${n}) →` : 'no marker'}</button></h5>
      ${D.schedule[id].map(p => `<p>${esc(p)}</p>`).join('')}</div>`;
  }).join('');
  $('modList').addEventListener('click', e => {
    const id = e.target.dataset.loc; if (!id) return;
    const fs = D.features.filter(f => f.t === 'mod' && f.id === id); if (!fs.length) return;
    if (fs.length === 1) return focus(fs[0]);
    setView('plan'); gHi.clearLayers();
    fs.forEach(f => L.circle(px(f.x, f.y), {radius: unit(75), color: '#ff2d55', weight: 3, fill: false, interactive: false}).addTo(gHi));
    map.fitBounds(L.latLngBounds(fs.map(f => px(f.x, f.y))).pad(.2));
  });
  function openMod(id) {
    showTab('mods');
    const el = $('mod-' + id.replace('/', '-')); if (!el) return;
    document.querySelectorAll('.mod.sel').forEach(x => x.classList.remove('sel'));
    el.classList.add('sel'); el.scrollIntoView({behavior: 'smooth', block: 'start'});
  }

  // popup links
  map.on('popupopen', e => {
    e.popup.getElement().addEventListener('click', ev => {
      const a = ev.target.closest('a'); if (!a) return;
      if (a.dataset.mod) openMod(a.dataset.mod);
      if (a.dataset.link) {
        const url = location.href.split('#')[0] + '#' + encodeURIComponent(a.dataset.link);
        navigator.clipboard?.writeText(url).then(() => a.textContent = 'link copied ✓', () => prompt('Copy link:', url));
      }
    });
  });

  // ---------- tabs ----------
  function showTab(t) {
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    document.querySelectorAll('.tab').forEach(s => s.classList.toggle('on', s.id === 'tab-' + t));
  }
  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));

  // ---------- info / lightbox ----------
  $('srcList').innerHTML = [['Sheet 13', M.source['13']], ['Sheet 14', M.source['14']], ['Index sheet', M.source.index]]
    .map(([n, u]) => `<li>${n}: <a href="${u}" target="_blank" rel="noopener">${u.split('/').pop()}</a></li>`).join('');
  document.querySelectorAll('.panel-btn[data-img]').forEach(b => b.addEventListener('click', () => {
    $('lbImg').src = b.dataset.img; $('lbTitle').textContent = b.textContent;
    document.querySelector('.lb-body').classList.remove('full'); $('lightbox').hidden = false;
  }));
  $('lbClose').onclick = () => $('lightbox').hidden = true;
  $('lbZoom').onclick = () => document.querySelector('.lb-body').classList.toggle('full');
  $('lightbox').addEventListener('click', e => { if (e.target.classList.contains('lb-body')) $('lightbox').hidden = true; });

  // ---------- measure ----------
  let measuring = false, pts = [], mLine = null, mPoly = null, mDots = L.layerGroup().addTo(map);
  const mpp = M.mPerPx;
  const fmtArea = a => a >= 10000 ? `${(a / 10000).toFixed(3)} ha (${Math.round(a).toLocaleString()} m²)` : `${Math.round(a).toLocaleString()} m²`;
  function updMeasure() {
    const p = pts.map(ll => toPx(ll));
    let len = 0; for (let i = 1; i < p.length; i++) len += p[i].distanceTo(p[i - 1]);
    $('mLen').textContent = (len * mpp).toFixed(1);
    if (p.length >= 3) { let a = 0; for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; a += p[i].x * p[j].y - p[j].x * p[i].y; }
      $('mArea').textContent = fmtArea(Math.abs(a) / 2 * mpp * mpp); } else $('mArea').textContent = '–';
    if (mLine) map.removeLayer(mLine); if (mPoly) map.removeLayer(mPoly);
    mLine = L.polyline(pts, {color: '#ff2d55', weight: 3}).addTo(map);
    if (pts.length >= 3) mPoly = L.polygon(pts, {color: '#ff2d55', weight: 0, fillOpacity: .12, interactive: false}).addTo(map);
  }
  function setMeasure(on) {
    measuring = on; $('measureBtn').classList.toggle('on', on); $('measureBox').hidden = !on && !pts.length;
    map.getContainer().style.cursor = on ? 'crosshair' : '';
    on ? map.doubleClickZoom.disable() : map.doubleClickZoom.enable();
  }
  function clearMeasure() { pts = []; mDots.clearLayers(); if (mLine) map.removeLayer(mLine); if (mPoly) map.removeLayer(mPoly); mLine = mPoly = null; $('mLen').textContent = '0'; $('mArea').textContent = '–'; }
  $('measureBtn').onclick = () => { if (!measuring) { clearMeasure(); setMeasure(true); } else setMeasure(false); };
  $('mClear').onclick = () => { clearMeasure(); if (!measuring) $('measureBox').hidden = true; };
  map.on('click', e => { if (!measuring) return; pts.push(e.latlng); L.circleMarker(e.latlng, {radius: 4, color: '#ff2d55', fillOpacity: 1}).addTo(mDots); updMeasure(); });
  map.on('dblclick', () => measuring && setMeasure(false));

  // coords readout (in metres from plan top-left) – handy for notes
  map.on('mousemove', e => {
    if (view !== 'plan') { $('coords').textContent = ''; return; }
    const p = toPx(e.latlng);
    if (p.x < 0 || p.y < 0 || p.x > M.w || p.y > M.h) { $('coords').textContent = ''; return; }
    $('coords').textContent = `Sheet ${p.y < M.seam ? 13 : 14} · x ${Math.round(p.x * mpp)} m, y ${Math.round(p.y * mpp)} m · px ${Math.round(p.x)}, ${Math.round(p.y)} · zoom ${map.getZoom().toFixed(1)}`;
  });

  // ---------- keyboard ----------
  document.addEventListener('keydown', e => {
    if (e.target.matches('input,select,textarea')) { if (e.key === 'Escape') e.target.blur(); return; }
    if (e.key === '/') { e.preventDefault(); showTab('search'); $('q').focus(); }
    else if (e.key === 'Escape') { if (!$('lightbox').hidden) $('lightbox').hidden = true; else if (measuring) setMeasure(false); else map.closePopup(); }
    else if (e.key === 'm' || e.key === 'M') $('measureBtn').click();
    else if (e.key === 'h' || e.key === 'H') fitPlan();
  });

  // ---------- deep links: #4/12  #M4/19  #sn22 ----------
  let hashLock = false;
  function setHash(f) { hashLock = true; history.replaceState(null, '', '#' + encodeURIComponent(f.t === 'sn' ? 'sn' + f.id : f.id)); setTimeout(() => hashLock = false, 50); }
  function fromHash() {
    if (hashLock) return;
    const h = decodeURIComponent(location.hash.slice(1)); if (!h) return;
    if (h === 'index') return setView('index');
    const f = h.startsWith('sn') ? D.features.find(x => x.t === 'sn' && x.id === h.slice(2))
      : D.features.find(x => x.id.toLowerCase() === h.toLowerCase() && x.status !== 'deleted') || D.features.find(x => x.id.toLowerCase() === h.toLowerCase());
    if (f) { $('q').value = f.t === 'sn' ? 'S.No ' + f.id : f.id; runSearch(); focus(f); }
  }
  window.addEventListener('hashchange', fromHash);

  // ---------- init ----------
  setView('plan'); runSearch(); fromHash();
})();
