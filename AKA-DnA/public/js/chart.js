/**
 * Interactive Zoomable & Pannable High-DPI Canvas Line Chart
 * for Time T(n) and Space S(n) complexity benchmarks.
 */

(function (global) {
  "use strict";

  const chartInstances = new WeakMap();

  function getOrCreateState(canvas) {
    let state = chartInstances.get(canvas);
    if (!state) {
      state = {
        xMin: null,
        xMax: null,
        yMin: null,
        yMax: null,
        fullBounds: null,
        dragStart: null,
        dragCurrent: null,
        isPanning: false,
        panStart: null,
        config: null,
        tooltipEl: null,
        zoomLabelEl: null,
      };
      chartInstances.set(canvas, state);
    }
    return state;
  }

  function computeFullBounds(points, seriesList) {
    const xValues = points.map((p) => p.n);
    let minX = Math.min(...xValues);
    let maxX = Math.max(...xValues);
    if (minX === maxX) {
      minX = Math.max(0, minX - 1);
      maxX = maxX + 1;
    }

    let maxY = 0;
    for (const s of seriesList) {
      for (const p of points) {
        const v = p[s.key];
        if (typeof v === "number" && v > maxY) maxY = v;
      }
    }
    maxY = maxY > 0 ? maxY * 1.15 : 1;

    return { minX, maxX, minY: 0, maxY };
  }

  function renderChart(canvas) {
    if (!canvas) return;
    const state = getOrCreateState(canvas);
    const config = state.config;
    if (!config) return;

    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(300, Math.floor(rect.width || canvas.width || 540));
    const height = Math.max(220, Math.floor(rect.height || canvas.height || 270));

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = { top: 22, right: 20, bottom: 44, left: 68 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    ctx.clearRect(0, 0, width, height);

    const points = config.points || [];
    const seriesList = config.series || [];

    if (points.length === 0 || seriesList.length === 0) {
      ctx.fillStyle = "#6e6e6e";
      ctx.font = '12px "IBM Plex Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText("Jalankan sorting untuk melihat grafik skalabilitas.", width / 2, height / 2);
      if (state.zoomLabelEl) state.zoomLabelEl.textContent = "1.0x";
      return;
    }

    const full = computeFullBounds(points, seriesList);
    state.fullBounds = full;

    const viewMinX = state.xMin !== null ? state.xMin : full.minX;
    const viewMaxX = state.xMax !== null ? state.xMax : full.maxX;
    const viewMinY = state.yMin !== null ? state.yMin : full.minY;
    const viewMaxY = state.yMax !== null ? state.yMax : full.maxY;

    const xSpan = viewMaxX - viewMinX || 1;
    const ySpan = viewMaxY - viewMinY || 1;

    const zoomFactor = (full.maxX - full.minX) / xSpan;
    if (state.zoomLabelEl) {
      state.zoomLabelEl.textContent = `${zoomFactor.toFixed(1)}x`;
    }

    function xPos(n) {
      return pad.left + ((n - viewMinX) / xSpan) * plotW;
    }

    function yPos(val) {
      return pad.top + plotH - ((val - viewMinY) / ySpan) * plotH;
    }

    // Y Grid & Labels
    const yTicks = 5;
    ctx.strokeStyle = "#e5e5e5";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#6e6e6e";
    ctx.font = '10.5px "IBM Plex Mono", monospace';
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    for (let i = 0; i <= yTicks; i++) {
      const ratio = i / yTicks;
      const val = viewMinY + ySpan * ratio;
      const y = yPos(val);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();

      const formatted = config.formatY ? config.formatY(val) : val.toFixed(2);
      ctx.fillText(formatted, pad.left - 8, y);
    }

    // X Grid & Ticks (evenly across visible view or data points inside view)
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const visiblePoints = points.filter((p) => p.n >= viewMinX - xSpan * 0.02 && p.n <= viewMaxX + xSpan * 0.02);
    const tickSources =
      visiblePoints.length >= 2 && visiblePoints.length <= 9
        ? visiblePoints.map((p) => p.n)
        : Array.from({ length: 6 }, (_, i) => Math.round(viewMinX + (xSpan * i) / 5));

    const seenTick = new Set();
    for (const xVal of tickSources) {
      if (seenTick.has(xVal)) continue;
      seenTick.add(xVal);
      const x = xPos(xVal);
      if (x < pad.left - 2 || x > pad.left + plotW + 2) continue;
      ctx.strokeStyle = "#efefef";
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, pad.top + plotH);
      ctx.stroke();

      ctx.strokeStyle = "#9ca3af";
      ctx.beginPath();
      ctx.moveTo(x, pad.top + plotH);
      ctx.lineTo(x, pad.top + plotH + 4);
      ctx.stroke();
      ctx.fillStyle = "#404040";
      ctx.fillText(String(xVal), x, pad.top + plotH + 8);
    }

    // Axes frame
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

    // X axis label
    ctx.fillStyle = "#111111";
    ctx.font = '600 10.5px "IBM Plex Mono", monospace';
    ctx.fillText(config.xLabel || "Ukuran Input (N)", pad.left + plotW / 2, height - 14);

    // Clipped plot region for data lines & points
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.left, pad.top, plotW, plotH);
    ctx.clip();

    for (const s of seriesList) {
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.dashed ? 1.8 : 2.4;
      if (s.dashed) ctx.setLineDash([5, 4]);

      ctx.beginPath();
      points.forEach((p, idx) => {
        const x = xPos(p.n);
        const y = yPos(p[s.key] ?? 0);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();

      if (!s.dashed) {
        for (const p of points) {
          const x = xPos(p.n);
          const y = yPos(p[s.key] ?? 0);
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }

    // Drag-to-zoom selection box
    if (state.dragStart && state.dragCurrent) {
      const rx = Math.min(state.dragStart.x, state.dragCurrent.x);
      const rw = Math.abs(state.dragCurrent.x - state.dragStart.x);
      if (rw > 4) {
        ctx.fillStyle = "rgba(255, 107, 26, 0.14)";
        ctx.fillRect(rx, pad.top, rw, plotH);
        ctx.strokeStyle = "#ff6b1a";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(rx, pad.top, rw, plotH);
      }
    }

    ctx.restore();

    canvas._chartMeta = {
      points,
      seriesList,
      xPos,
      yPos,
      pad,
      plotW,
      plotH,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
      config,
    };
  }

  function applyZoomScale(canvas, factor, anchorRatioX = 0.5, anchorRatioY = 0.5) {
    const state = getOrCreateState(canvas);
    if (!state.fullBounds) return;
    const full = state.fullBounds;

    const curMinX = state.xMin !== null ? state.xMin : full.minX;
    const curMaxX = state.xMax !== null ? state.xMax : full.maxX;
    const curMinY = state.yMin !== null ? state.yMin : full.minY;
    const curMaxY = state.yMax !== null ? state.yMax : full.maxY;

    const fullSpanX = full.maxX - full.minX || 1;
    const fullSpanY = full.maxY - full.minY || 1;
    const curSpanX = curMaxX - curMinX;
    const curSpanY = curMaxY - curMinY;

    const nextSpanX = Math.max(fullSpanX / 20, Math.min(fullSpanX, curSpanX * factor));
    const nextSpanY = Math.max(fullSpanY / 20, Math.min(fullSpanY, curSpanY * factor));

    const anchorX = curMinX + curSpanX * anchorRatioX;
    const anchorY = curMinY + curSpanY * (1 - anchorRatioY);

    let nextMinX = anchorX - nextSpanX * anchorRatioX;
    let nextMaxX = nextMinX + nextSpanX;
    if (nextMinX < full.minX) {
      nextMinX = full.minX;
      nextMaxX = full.minX + nextSpanX;
    }
    if (nextMaxX > full.maxX) {
      nextMaxX = full.maxX;
      nextMinX = Math.max(full.minX, full.maxX - nextSpanX);
    }

    let nextMinY = anchorY - nextSpanY * (1 - anchorRatioY);
    let nextMaxY = nextMinY + nextSpanY;
    if (nextMinY < full.minY) {
      nextMinY = full.minY;
      nextMaxY = full.minY + nextSpanY;
    }
    if (nextMaxY > full.maxY) {
      nextMaxY = full.maxY;
      nextMinY = Math.max(full.minY, full.maxY - nextSpanY);
    }

    if (nextSpanX >= fullSpanX * 0.999 && nextSpanY >= fullSpanY * 0.999) {
      resetChartZoom(canvas);
      return;
    }

    state.xMin = nextMinX;
    state.xMax = nextMaxX;
    state.yMin = nextMinY;
    state.yMax = nextMaxY;
    renderChart(canvas);
  }

  function panChart(canvas, directionRatio) {
    const state = getOrCreateState(canvas);
    if (!state.fullBounds || state.xMin === null) return;
    const full = state.fullBounds;
    const spanX = state.xMax - state.xMin;
    const delta = spanX * directionRatio;
    let nextMinX = state.xMin + delta;
    let nextMaxX = state.xMax + delta;
    if (nextMinX < full.minX) {
      nextMinX = full.minX;
      nextMaxX = full.minX + spanX;
    }
    if (nextMaxX > full.maxX) {
      nextMaxX = full.maxX;
      nextMinX = full.maxX - spanX;
    }
    state.xMin = nextMinX;
    state.xMax = nextMaxX;
    renderChart(canvas);
  }

  function resetChartZoom(canvas) {
    const state = getOrCreateState(canvas);
    state.xMin = null;
    state.xMax = null;
    state.yMin = null;
    state.yMax = null;
    renderChart(canvas);
  }

  function drawLineChart(canvas, config, resetZoom = false) {
    if (!canvas) return;
    const state = getOrCreateState(canvas);
    state.config = config;
    if (resetZoom) {
      state.xMin = null;
      state.xMax = null;
      state.yMin = null;
      state.yMax = null;
    }
    renderChart(canvas);
  }

  function attachChartInteractions(canvas, options = {}) {
    if (!canvas || canvas._interactionsBound) return;
    canvas._interactionsBound = true;

    const state = getOrCreateState(canvas);
    state.tooltipEl = options.tooltipEl || null;
    state.zoomLabelEl = options.zoomLabelEl || null;

    if (options.zoomInBtn) {
      options.zoomInBtn.addEventListener("click", () => applyZoomScale(canvas, 0.7));
    }
    if (options.zoomOutBtn) {
      options.zoomOutBtn.addEventListener("click", () => applyZoomScale(canvas, 1.4));
    }
    if (options.panLeftBtn) {
      options.panLeftBtn.addEventListener("click", () => panChart(canvas, -0.25));
    }
    if (options.panRightBtn) {
      options.panRightBtn.addEventListener("click", () => panChart(canvas, 0.25));
    }
    if (options.resetBtn) {
      options.resetBtn.addEventListener("click", () => resetChartZoom(canvas));
    }

    canvas.addEventListener(
      "wheel",
      (e) => {
        const meta = canvas._chartMeta;
        if (!meta || !meta.points.length) return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const rx = Math.max(0, Math.min(1, (e.clientX - rect.left - meta.pad.left) / meta.plotW));
        const ry = Math.max(0, Math.min(1, (e.clientY - rect.top - meta.pad.top) / meta.plotH));
        const factor = e.deltaY < 0 ? 0.8 : 1.25;
        applyZoomScale(canvas, factor, rx, ry);
      },
      { passive: false }
    );

    canvas.addEventListener("mousedown", (e) => {
      const meta = canvas._chartMeta;
      if (!meta || !meta.points.length) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < meta.pad.left || x > meta.pad.left + meta.plotW) return;

      if (e.shiftKey && state.xMin !== null) {
        state.isPanning = true;
        state.panStart = { x, xMin: meta.viewMinX, xMax: meta.viewMaxX };
      } else {
        state.dragStart = { x, y };
        state.dragCurrent = { x, y };
      }
    });

    window.addEventListener("mousemove", (e) => {
      const meta = canvas._chartMeta;
      if (!meta) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (state.isPanning && state.panStart) {
        const dxRatio = (state.panStart.x - x) / meta.plotW;
        const span = state.panStart.xMax - state.panStart.xMin;
        const full = state.fullBounds;
        let nextMin = state.panStart.xMin + dxRatio * span;
        let nextMax = nextMin + span;
        if (nextMin < full.minX) {
          nextMin = full.minX;
          nextMax = full.minX + span;
        }
        if (nextMax > full.maxX) {
          nextMax = full.maxX;
          nextMin = full.maxX - span;
        }
        state.xMin = nextMin;
        state.xMax = nextMax;
        renderChart(canvas);
        return;
      }

      if (state.dragStart) {
        state.dragCurrent = {
          x: Math.max(meta.pad.left, Math.min(meta.pad.left + meta.plotW, x)),
          y,
        };
        renderChart(canvas);
      }
    });

    window.addEventListener("mouseup", () => {
      const meta = canvas._chartMeta;
      if (state.isPanning) {
        state.isPanning = false;
        state.panStart = null;
      }
      if (state.dragStart && state.dragCurrent && meta) {
        const x1 = Math.min(state.dragStart.x, state.dragCurrent.x);
        const x2 = Math.max(state.dragStart.x, state.dragCurrent.x);
        state.dragStart = null;
        state.dragCurrent = null;

        if (x2 - x1 > 14) {
          const span = meta.viewMaxX - meta.viewMinX;
          const r1 = (x1 - meta.pad.left) / meta.plotW;
          const r2 = (x2 - meta.pad.left) / meta.plotW;
          const nextMin = meta.viewMinX + r1 * span;
          const nextMax = meta.viewMinX + r2 * span;
          if (nextMax - nextMin >= 1) {
            state.xMin = nextMin;
            state.xMax = nextMax;
          }
        }
        renderChart(canvas);
      }
    });

    canvas.addEventListener("dblclick", () => resetChartZoom(canvas));

    // Hover Tooltip
    if (state.tooltipEl) {
      canvas.addEventListener("mousemove", (e) => {
        if (state.dragStart || state.isPanning) {
          state.tooltipEl.hidden = true;
          return;
        }
        const meta = canvas._chartMeta;
        if (!meta || !meta.points.length) {
          state.tooltipEl.hidden = true;
          return;
        }

        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        if (
          mouseX < meta.pad.left ||
          mouseX > meta.pad.left + meta.plotW ||
          mouseY < meta.pad.top ||
          mouseY > meta.pad.top + meta.plotH
        ) {
          state.tooltipEl.hidden = true;
          return;
        }

        let nearest = meta.points[0];
        let bestDist = Infinity;
        for (const p of meta.points) {
          const dist = Math.abs(meta.xPos(p.n) - mouseX);
          if (dist < bestDist) {
            bestDist = dist;
            nearest = p;
          }
        }

        const fmt = meta.config.formatY || ((v) => v.toFixed(2));
        const lines = [`<strong>N = ${nearest.n} sekuens</strong>`];
        for (const s of meta.seriesList) {
          lines.push(
            `<span style="color:${s.color}">●</span> ${s.label}: <strong>${fmt(nearest[s.key] ?? 0)}</strong>`
          );
        }

        state.tooltipEl.innerHTML = lines.join("<br>");
        state.tooltipEl.hidden = false;

        const left = Math.min(rect.width - 210, Math.max(8, mouseX + 12));
        const top = Math.max(8, mouseY - 16);
        state.tooltipEl.style.left = `${left}px`;
        state.tooltipEl.style.top = `${top}px`;
      });

      canvas.addEventListener("mouseleave", () => {
        state.tooltipEl.hidden = true;
      });
    }
  }

  global.ComplexityChart = {
    drawLineChart,
    attachChartInteractions,
    resetChartZoom,
  };
})(window);
