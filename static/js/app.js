/**
 * app.js — Frontend Application Controller
 * Berkomunikasi dengan Flask API, mengelola state, dan memperbarui UI.
 */

/* ── State ─────────────────────────────────────────────── */
const State = {
  algo:      'hc',
  running:   false,
  demands:   [],
  results:   {},        // { hc, sa, ga }
  histories: { hc: [], sa: [], ga: [] },
  tempHist:  { sa: [], ga_best: [], ga_avg: [] },
  view:      'map',
};

/* ── Canvases ───────────────────────────────────────────── */
let mapCanvas, convCanvas, tempCanvas, barCanvas;

/* ── LOG ─────────────────────────────────────────────────── */
const logLines = [];
function log(msg, cls = '') {
  logLines.push({ msg, cls });
  if (logLines.length > 50) logLines.shift();
  const box = document.getElementById('log-box');
  if (!box) return;
  box.innerHTML = logLines.map(l => `<div class="${l.cls}">${l.msg}</div>`).join('');
  box.scrollTop = box.scrollHeight;
}

/* ── Loading bar ─────────────────────────────────────────── */
function showLoading(show) {
  const bar  = document.getElementById('loading-bar');
  const fill = document.getElementById('loading-fill');
  if (!bar) return;
  bar.style.display = show ? '' : 'none';
  if (show) {
    fill.style.width = '0%';
    setTimeout(() => { fill.style.width = '85%'; }, 50);
  } else {
    fill.style.width = '100%';
    setTimeout(() => { bar.style.display = 'none'; }, 400);
  }
}

/* ── Stats ───────────────────────────────────────────────── */
function setStats(iter, fit, cov, time) {
  const s = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  s('s-iter', iter ?? '—');
  s('s-fit',  typeof fit  === 'number' ? fit.toFixed(2)  : (fit  ?? '—'));
  s('s-cov',  typeof cov  === 'number' ? cov + '%'       : (cov  ?? '—'));
  s('s-time', typeof time === 'number' ? time + ' ms'    : (time ?? '—'));
}

/* ── API helpers ─────────────────────────────────────────── */
async function apiPost(url, body = {}) {
  const res = await fetch(url, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/* ── Read params from UI ─────────────────────────────────── */
function getParams(algo) {
  const v  = id => +document.getElementById(id)?.value;
  const sv = id => document.getElementById(id)?.value;
  if (algo === 'hc') return {
    numStations: v('hc-stations'),
    maxIter:     v('hc-iter'),
    restarts:    v('hc-restart'),
    variant:     sv('hc-variant'),
    snapEvery:   8,
  };
  if (algo === 'sa') return {
    numStations: v('sa-stations'),
    T0:          v('sa-t0'),
    coolingRate: v('sa-cool') / 100,
    Tmin:        v('sa-tmin'),
    snapEvery:   30,
  };
  if (algo === 'ga') return {
    numStations:    v('ga-stations'),
    populationSize: v('ga-pop'),
    maxGenerations: v('ga-gen'),
    crossoverProb:  v('ga-cross') / 100,
    mutationProb:   v('ga-mut')   / 100,
    snapEvery:      3,
  };
}

/* ── Run algorithm ───────────────────────────────────────── */
async function runAlgo(algo) {
  const params = getParams(algo);
  const labels = { hc: 'Hill Climbing', sa: 'Simulated Annealing', ga: 'Genetic Algorithm' };

  log(`─── ${labels[algo]} dimulai ───`, 'log-info');
  showLoading(true);
  document.getElementById('btn-run').disabled = true;

  const t0 = Date.now();
  try {
    const data = await apiPost(`/api/run/${algo}`, params);

    if (!data.ok) throw new Error(data.error || 'Unknown error');

    const res    = data.result;
    const elapsed = Date.now() - t0;

    // Simpan state
    State.demands = data.demands;
    State.results[algo] = { ...res, time: elapsed };
    State.histories[algo] = res.history || [];

    if (algo === 'sa') {
      State.tempHist.sa = res.temp_history || [];
    }
    if (algo === 'ga') {
      State.tempHist.ga_best = res.gen_best || [];
      State.tempHist.ga_avg  = res.gen_avg  || [];
    }

    // Update peta dengan posisi terbaik
    Renderer.drawMap(mapCanvas, res.stations_best, State.demands);
    setStats(res.iterations, res.fitness_best, res.coverage, elapsed);

    // Log dari backend
    (res.log || []).forEach(l => log(l, 'log-good'));
    log(`✅ Selesai! Waktu: ${elapsed}ms`, 'log-good');

    // Refresh charts jika view aktif
    refreshCharts(algo);

    return res;

  } catch (err) {
    log(`❌ Error: ${err.message}`, 'log-err');
    console.error(err);
  } finally {
    showLoading(false);
    document.getElementById('btn-run').disabled = false;
    State.running = false;
  }
}

/* ── Refresh charts ─────────────────────────────────────── */
function refreshCharts(algo) {
  const C = { hc: '#1D9E75', sa: '#BA7517', ga: '#534AB7' };
  const L = { hc: 'Hill Climbing', sa: 'Simulated Annealing', ga: 'Genetic Algorithm' };

  // Convergence
  Renderer.drawLineChart(convCanvas,
    [{ data: State.histories[algo], color: C[algo], label: `${L[algo]} — Fitness Terbaik` }],
    { xLabel: 'Iterasi / Generasi', yLabel: 'Fitness' }
  );

  // Temp / Gen
  if (algo === 'sa') {
    Renderer.drawLineChart(tempCanvas,
      [{ data: State.tempHist.sa, color: '#BA7517', label: 'Suhu T', intY: true }],
      { xLabel: 'Iterasi', yLabel: 'Suhu', intY: true }
    );
  } else if (algo === 'ga') {
    Renderer.drawLineChart(tempCanvas, [
      { data: State.tempHist.ga_best, color: '#534AB7', label: 'Fitness Terbaik' },
      { data: State.tempHist.ga_avg,  color: '#3B8BD4', label: 'Rata-rata Populasi', dashed: true, labelOffset: 160 },
    ], { xLabel: 'Generasi', yLabel: 'Fitness' });
  } else {
    Renderer.drawLineChart(tempCanvas,
      [{ data: State.histories.hc, color: '#1D9E75', label: 'Hill Climbing — Fitness' }],
      { xLabel: 'Iterasi', yLabel: 'Fitness' }
    );
  }
}

/* ── Comparison table ────────────────────────────────────── */
function updateCmpTable() {
  const tbody = document.getElementById('cmp-body');
  if (!tbody) return;

  const rows = [
    { id: 'hc', name: '⛰️ Hill Climbing',       color: '#1D9E75' },
    { id: 'sa', name: '🌡️ Simulated Annealing', color: '#BA7517' },
    { id: 'ga', name: '🧬 Genetic Algorithm',   color: '#534AB7' },
  ];

  const ran = rows.filter(r => State.results[r.id]);
  if (!ran.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="cmp-empty">Belum ada data — klik ⚡ Bandingkan Semua</td></tr>';
    document.getElementById('bar-wrap').style.display = 'none';
    return;
  }

  const bestFit  = Math.max(...ran.map(r => State.results[r.id].fitness_best));
  const bestCov  = Math.max(...ran.map(r => State.results[r.id].coverage));
  const bestTime = Math.min(...ran.map(r => State.results[r.id].time));

  tbody.innerHTML = rows.map(row => {
    const r = State.results[row.id];
    if (!r) return `<tr><td colspan="5" style="color:var(--txt-t);padding:12px 14px">${row.name} — belum dijalankan</td></tr>`;
    const bf = r.fitness_best;
    const bc = r.coverage;
    const bt = r.time;
    return `<tr>
      <td style="font-weight:600">${row.name}</td>
      <td class="${Math.abs(bf - bestFit) < .001 ? 'cmp-best' : ''}">${bf.toFixed(2)}${Math.abs(bf - bestFit) < .001 ? ' 🏆' : ''}</td>
      <td class="${bc >= bestCov ? 'cmp-best' : ''}">${bc}%${bc >= bestCov ? ' 🏆' : ''}</td>
      <td>${r.iterations}</td>
      <td class="${bt <= bestTime ? 'cmp-best' : ''}">${bt}ms${bt <= bestTime ? ' ⚡' : ''}</td>
    </tr>`;
  }).join('');

  // Bar chart
  const barWrap = document.getElementById('bar-wrap');
  barWrap.style.display = '';
  setTimeout(() => {
    Renderer.resize(barCanvas);
    Renderer.drawBarChart(
      barCanvas,
      ran.map(r => r.name.replace(/^\S+\s/, '')),
      ran.map(r => State.results[r.id].fitness_best),
      ran.map(r => r.color),
      'Perbandingan Best Fitness'
    );
  }, 60);
}

/* ── UI module ───────────────────────────────────────────── */
const UI = {
  setAlgo(a) {
    State.algo = a;
    ['hc','sa','ga'].forEach(id => {
      document.getElementById('tab-' + id)?.classList.toggle('active', id === a);
      document.getElementById('params-' + id).style.display = id === a ? '' : 'none';
    });
    const labels = { hc: 'Hill Climbing', sa: 'Simulated Annealing', ga: 'Genetic Algorithm' };
    const pill = document.getElementById('algo-pill');
    if (pill) pill.textContent = labels[a];
  },

  switchView(v) {
    State.view = v;
    ['map','conv','temp','cmp','info'].forEach(id => {
      document.getElementById('view-' + id)?.classList.toggle('active', id === v);
      document.getElementById('vt-' + id)?.classList.toggle('active', id === v);
    });
    setTimeout(() => {
      [mapCanvas, convCanvas, tempCanvas, barCanvas].forEach(c => Renderer.resize(c));
      Renderer.drawMap(mapCanvas, State.results[State.algo]?.stations_best || [], State.demands);
      refreshCharts(State.algo);
      if (v === 'cmp') updateCmpTable();
    }, 50);
  },
};

/* ── App module ─────────────────────────────────────────── */
const App = {
  async run() {
    if (State.running) return;
    State.running = true;
    await runAlgo(State.algo);
  },

  async newCity() {
    if (State.running) return;
    log('🏙️ Membuat kota baru...', 'log-info');
    showLoading(true);
    try {
      const data = await apiPost('/api/city');
      State.demands = data.demands;
      State.results = {};
      State.histories = { hc: [], sa: [], ga: [] };
      State.tempHist  = { sa: [], ga_best: [], ga_avg: [] };
      setStats(null, null, null, null);
      Renderer.drawMap(mapCanvas, [], State.demands);
      refreshCharts(State.algo);
      updateCmpTable();
      log(`✅ Kota baru: ${data.count} titik permintaan`, 'log-good');
    } catch (err) {
      log(`❌ ${err.message}`, 'log-err');
    } finally {
      showLoading(false);
    }
  },

  async runAll() {
    if (State.running) return;
    State.running = true;
    log('⚡ Menjalankan semua algoritma...', 'log-warn');
    showLoading(true);
    document.getElementById('btn-run').disabled = true;

    const t0 = Date.now();
    try {
      const params = {
        hc: getParams('hc'),
        sa: getParams('sa'),
        ga: getParams('ga'),
      };

      const data = await apiPost('/api/run/all', params);
      if (!data.ok) throw new Error(data.error);

      State.demands = data.demands;
      const res = data.result;

      // Simpan semua hasil
      ['hc','sa','ga'].forEach(a => {
        const r = res[a];
        State.results[a]   = { ...r, time: Math.round((Date.now() - t0) / 3) };
        State.histories[a] = r.history || [];
      });
      State.tempHist.sa      = res.sa.temp_history || [];
      State.tempHist.ga_best = res.ga.gen_best || [];
      State.tempHist.ga_avg  = res.ga.gen_avg  || [];

      // Tampilkan terbaik (GA biasanya terbaik)
      const best = ['ga','sa','hc'].find(a => State.results[a]?.stations_best);
      if (best) Renderer.drawMap(mapCanvas, State.results[best].stations_best, State.demands);

      log(`✅ Semua selesai! Waktu total: ${Date.now()-t0}ms`, 'log-good');

      UI.switchView('cmp');
      updateCmpTable();

    } catch (err) {
      log(`❌ Error: ${err.message}`, 'log-err');
    } finally {
      showLoading(false);
      document.getElementById('btn-run').disabled = false;
      State.running = false;
    }
  },
};

/* ── Bootstrap ───────────────────────────────────────────── */
window.addEventListener('load', async () => {
  mapCanvas  = document.getElementById('map-canvas');
  convCanvas = document.getElementById('conv-canvas');
  tempCanvas = document.getElementById('temp-canvas');
  barCanvas  = document.getElementById('bar-canvas');

  // Resize semua canvas
  [mapCanvas, convCanvas, tempCanvas].forEach(c => Renderer.resize(c));

  // Muat kota dari server
  try {
    const data = await apiPost('/api/city');
    State.demands = data.demands;
    Renderer.drawMap(mapCanvas, [], State.demands);
    log('✅ Aplikasi siap!', 'log-good');
    log(`🏙️ Kota dimuat: ${data.count} titik permintaan`, 'log-info');
    log('Pilih algoritma dan klik ▶ Jalankan', 'log-info');
  } catch (err) {
    log('❌ Gagal memuat kota: ' + err.message, 'log-err');
  }

  // Resize on window resize
  window.addEventListener('resize', () => {
    [mapCanvas, convCanvas, tempCanvas, barCanvas].forEach(c => Renderer.resize(c));
    Renderer.drawMap(mapCanvas, State.results[State.algo]?.stations_best || [], State.demands);
    refreshCharts(State.algo);
  });

  UI.setAlgo('hc');
});
