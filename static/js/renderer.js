/**
 * renderer.js — Canvas Rendering Module
 * Menangani semua gambar: peta kota, grafik konvergensi,
 * kurva suhu/generasi, dan bar chart perbandingan.
 */

const Renderer = (() => {

  const COVERAGE_RADIUS = 0.12;

  const DEMAND_COLOR = {
    residential: '#3B8BD4',
    office:      '#EF9F27',
    mall:        '#D4537E',
  };

  function isDark() {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  }
  function textColor()  { return isDark() ? '#d0cec6' : '#1c1c18'; }
  function secColor()   { return isDark() ? '#7a7870' : '#9c9a92'; }
  function bgColor()    { return isDark() ? '#242420' : '#ffffff'; }
  function gridColor()  { return isDark() ? 'rgba(255,255,200,.06)' : 'rgba(0,0,0,.06)'; }

  /* ── resize canvas ke container ─────────────────── */
  function resize(canvas) {
    if (!canvas) return;
    const p = canvas.parentElement;
    canvas.width  = p.clientWidth  || 600;
    canvas.height = p.clientHeight || 400;
  }

  /* ════════════════════════════════════════════════
     MAP
  ════════════════════════════════════════════════ */
  function drawMap(canvas, stations, demands) {
    if (!canvas) return;
    resize(canvas);
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;

    ctx.clearRect(0, 0, W, H);

    // Background grid
    ctx.strokeStyle = 'rgba(100,100,80,.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 50) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
    for (let y = 0; y < H; y += 50) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }

    // Arterial roads
    ctx.strokeStyle = 'rgba(180,170,140,.28)';
    ctx.lineWidth = 2.5;
    [.25,.50,.75].forEach(f => {
      ctx.beginPath(); ctx.moveTo(f*W,0); ctx.lineTo(f*W,H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0,f*H); ctx.lineTo(W,f*H); ctx.stroke();
    });

    // Coverage circles
    (stations || []).forEach(s => {
      const sx = s.x * W, sy = s.y * H;
      const r  = COVERAGE_RADIUS * Math.max(W, H);
      const g  = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      g.addColorStop(0,   'rgba(29,158,117,.22)');
      g.addColorStop(.6,  'rgba(29,158,117,.10)');
      g.addColorStop(1,   'rgba(29,158,117,.00)');
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI*2);
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(29,158,117,.35)';
      ctx.lineWidth = 1; ctx.setLineDash([5,4]);
      ctx.stroke(); ctx.setLineDash([]);
    });

    // Demand points
    (demands || []).forEach(d => {
      const px = d.x * W, py = d.y * H;
      const col = DEMAND_COLOR[d.type] || '#888';
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.75;

      if (d.type === 'mall') {
        ctx.fillRect(px - 5, py - 5, 10, 10);
      } else if (d.type === 'office') {
        ctx.beginPath();
        ctx.moveTo(px, py - 6); ctx.lineTo(px + 5, py + 4); ctx.lineTo(px - 5, py + 4);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI*2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    });

    // Stations
    (stations || []).forEach((s, i) => {
      const sx = s.x * W, sy = s.y * H;
      const r  = 10;

      // Shadow
      ctx.beginPath(); ctx.arc(sx+1, sy+2, r, 0, Math.PI*2);
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fill();

      // Circle
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI*2);
      ctx.fillStyle = '#1D9E75'; ctx.fill();
      ctx.strokeStyle = '#085041'; ctx.lineWidth = 1.5; ctx.stroke();

      // Icon
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('⚡', sx, sy);

      // Label
      ctx.fillStyle = '#1D9E75';
      ctx.font = '9px sans-serif';
      ctx.textBaseline = 'top';
      ctx.fillText(`S${i+1}`, sx, sy + r + 3);
    });

    // Empty hint
    if (!stations || stations.length === 0) {
      ctx.fillStyle = secColor();
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Klik ▶ Jalankan untuk memulai simulasi', W/2, H/2);
    }
  }

  /* ════════════════════════════════════════════════
     LINE CHART — convergence / temperature / generation
  ════════════════════════════════════════════════ */
  function drawLineChart(canvas, datasets, opts = {}) {
    if (!canvas) return;
    resize(canvas);
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = bgColor(); ctx.fillRect(0, 0, W, H);

    const noData = !datasets || datasets.every(d => !d.data || d.data.length === 0);
    if (noData) {
      ctx.fillStyle = secColor(); ctx.font = '13px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Jalankan algoritma untuk melihat grafik', W/2, H/2);
      return;
    }

    const PAD = { top: 40, right: 30, bottom: 50, left: 62 };
    const cW  = W - PAD.left - PAD.right;
    const cH  = H - PAD.top  - PAD.bottom;

    // Global min/max
    let minV = Infinity, maxV = -Infinity;
    datasets.forEach(d => {
      if (d.data?.length) { minV = Math.min(minV, ...d.data); maxV = Math.max(maxV, ...d.data); }
    });
    if (minV === maxV) { minV -= 1; maxV += 1; }
    const range  = maxV - minV;
    const maxLen = Math.max(...datasets.map(d => d.data?.length || 0));

    // Grid Y
    ctx.strokeStyle = gridColor(); ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y   = PAD.top + cH * i / 5;
      const val = maxV - range * i / 5;
      ctx.beginPath(); ctx.moveTo(PAD.left, y); ctx.lineTo(PAD.left+cW, y); ctx.stroke();
      ctx.fillStyle = secColor(); ctx.font = '10px sans-serif';
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(opts.intY ? Math.round(val) : val.toFixed(2), PAD.left - 8, y);
    }

    // Grid X labels
    const steps = Math.min(6, maxLen - 1);
    for (let i = 0; i <= steps; i++) {
      const x = PAD.left + cW * i / steps;
      ctx.fillStyle = secColor(); ctx.font = '10px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(Math.round((maxLen-1) * i/steps), x, PAD.top + cH + 8);
    }

    // Axes
    ctx.strokeStyle = isDark() ? 'rgba(255,255,200,.18)' : 'rgba(0,0,0,.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD.left, PAD.top); ctx.lineTo(PAD.left, PAD.top+cH);
    ctx.lineTo(PAD.left+cW, PAD.top+cH); ctx.stroke();

    // Lines
    datasets.forEach(ds => {
      const data = ds.data;
      if (!data || data.length < 2) return;
      const n = data.length;

      ctx.beginPath();
      data.forEach((v, i) => {
        const x = PAD.left + cW * i / (n-1);
        const y = PAD.top  + cH * (1 - (v - minV) / range);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      if (ds.dashed) ctx.setLineDash([5, 4]);
      ctx.strokeStyle = ds.color; ctx.lineWidth = ds.lineWidth || 2; ctx.stroke();
      ctx.setLineDash([]);

      // Area fill
      if (!ds.dashed) {
        ctx.lineTo(PAD.left + cW, PAD.top + cH);
        ctx.lineTo(PAD.left, PAD.top + cH);
        ctx.closePath(); ctx.fillStyle = ds.color + '18'; ctx.fill();
      }

      // Legend
      if (ds.label) {
        const lx = PAD.left + 8 + (ds.labelOffset || 0);
        ctx.fillStyle = ds.color; ctx.font = '11px sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText(ds.label, lx, 12);
      }
    });

    // Axis titles
    if (opts.xLabel) {
      ctx.fillStyle = secColor(); ctx.font = '11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(opts.xLabel, PAD.left + cW/2, H - 4);
    }
    if (opts.yLabel) {
      ctx.save(); ctx.translate(14, PAD.top + cH/2); ctx.rotate(-Math.PI/2);
      ctx.fillStyle = secColor(); ctx.font = '11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(opts.yLabel, 0, 0); ctx.restore();
    }
  }

  /* ════════════════════════════════════════════════
     BAR CHART — comparison
  ════════════════════════════════════════════════ */
  function drawBarChart(canvas, labels, values, colors, title) {
    if (!canvas || !values?.length) return;
    resize(canvas);
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = bgColor(); ctx.fillRect(0, 0, W, H);

    const PAD    = { top: 40, right: 30, bottom: 50, left: 60 };
    const cW     = W - PAD.left - PAD.right;
    const cH     = H - PAD.top  - PAD.bottom;
    const maxVal = Math.max(...values) * 1.12 || 1;

    if (title) {
      ctx.fillStyle = textColor(); ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(title, W/2, 10);
    }

    // Grid
    for (let i = 0; i <= 4; i++) {
      const y = PAD.top + cH * i / 4;
      ctx.strokeStyle = gridColor(); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(PAD.left, y); ctx.lineTo(PAD.left+cW, y); ctx.stroke();
      ctx.fillStyle = secColor(); ctx.font = '10px sans-serif';
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText((maxVal * (1 - i/4)).toFixed(1), PAD.left - 8, y);
    }

    // Bars
    const gap  = cW / labels.length;
    const barW = gap * 0.55;
    labels.forEach((lbl, i) => {
      const barH = (values[i] / maxVal) * cH;
      const bx   = PAD.left + gap * i + (gap - barW) / 2;
      const by   = PAD.top  + cH - barH;

      // Rounded bar
      ctx.fillStyle = colors[i] || '#185FA5';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, barW, barH, [4,4,0,0]);
      else ctx.rect(bx, by, barW, barH);
      ctx.fill();

      // Value
      ctx.fillStyle = textColor(); ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(values[i].toFixed(2), bx + barW/2, by - 3);

      // Label
      ctx.fillStyle = secColor(); ctx.font = '11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(lbl, bx + barW/2, PAD.top + cH + 8);
    });

    // Axes
    ctx.strokeStyle = isDark() ? 'rgba(255,255,200,.18)' : 'rgba(0,0,0,.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD.left, PAD.top); ctx.lineTo(PAD.left, PAD.top+cH);
    ctx.lineTo(PAD.left+cW, PAD.top+cH); ctx.stroke();
  }

  return { drawMap, drawLineChart, drawBarChart, resize };

})();
