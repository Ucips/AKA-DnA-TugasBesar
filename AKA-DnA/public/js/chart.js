/**
 * Lightweight high-DPI Canvas line chart for algorithm complexity benchmarks.
 */

(function (global) {
  "use strict";

  function drawLineChart(canvas, config) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(320, Math.floor(rect.width || canvas.width || 560));
    const height = Math.max(220, Math.floor(rect.height || canvas.height || 280));

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = { top: 24, right: 20, bottom: 44, left: 64 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    ctx.clearRect(0, 0, width, height);

    const points = config.points || [];
    const seriesList = config.series || [];
    if (points.length === 0 || seriesList.length === 0) {
      ctx.fillStyle = "#64748b";
      ctx.font = "13px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Jalankan benchmark untuk melihat grafik.", width / 2, height / 2);
      return;
    }

    const xValues = points.map((p) => p.n);
    const minX = Math.min(...xValues);
    const maxX = Math.max(...xValues);
    const xSpan = maxX - minX || 1;

    let maxY = 0;
    for (const s of seriesList) {
      for (const p of points) {
        const v = p[s.key];
        if (typeof v === "number" && v > maxY) maxY = v;
      }
    }
    maxY = maxY > 0 ? maxY * 1.12 : 1;

    function xPos(n) {
      if (points.length === 1) return pad.left + plotW / 2;
      return pad.left + ((n - minX) / xSpan) * plotW;
    }

    function yPos(val) {
      return pad.top + plotH - (val / maxY) * plotH;
    }

    // Horizontal grid lines & Y labels
    const yTicks = 5;
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#64748b";
    ctx.font = "11px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    for (let i = 0; i <= yTicks; i++) {
      const ratio = i / yTicks;
      const val = maxY * ratio;
      const y = yPos(val);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();

      const formatted = config.formatY ? config.formatY(val) : val.toFixed(2);
      ctx.fillText(formatted, pad.left - 8, y);
    }

    // Axes
    ctx.strokeStyle = "#94a3b8";
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

    // X ticks
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#475569";
    for (const p of points) {
      const x = xPos(p.n);
      ctx.beginPath();
      ctx.moveTo(x, pad.top + plotH);
      ctx.lineTo(x, pad.top + plotH + 4);
      ctx.stroke();
      ctx.fillText(String(p.n), x, pad.top + plotH + 8);
    }

    // X axis title
    ctx.fillStyle = "#334155";
    ctx.font = "600 11px system-ui, -apple-system, sans-serif";
    ctx.fillText(config.xLabel || "Ukuran Input (N)", pad.left + plotW / 2, height - 14);

    // Draw series
    for (const s of seriesList) {
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.dashed ? 1.75 : 2.5;
      if (s.dashed) ctx.setLineDash([5, 4]);

      ctx.beginPath();
      points.forEach((p, idx) => {
        const x = xPos(p.n);
        const y = yPos(p[s.key] || 0);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();

      if (!s.dashed) {
        for (const p of points) {
          const x = xPos(p.n);
          const y = yPos(p[s.key] || 0);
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

    // Store geometry for hover inspection
    canvas._chartMeta = { points, seriesList, xPos, yPos, pad, plotW, plotH, config };
  }

  function attachChartTooltip(canvas, tooltipEl) {
    if (!canvas || !tooltipEl || canvas._tooltipBound) return;
    canvas._tooltipBound = true;

    canvas.addEventListener("mousemove", (e) => {
      const meta = canvas._chartMeta;
      if (!meta || !meta.points.length) {
        tooltipEl.hidden = true;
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
        tooltipEl.hidden = true;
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
          `<span style="color:${s.color}">●</span> ${s.label}: <strong>${fmt(nearest[s.key] || 0)}</strong>`
        );
      }

      tooltipEl.innerHTML = lines.join("<br>");
      tooltipEl.hidden = false;

      const left = Math.min(rect.width - 190, Math.max(8, mouseX + 12));
      const top = Math.max(8, mouseY - 16);
      tooltipEl.style.left = `${left}px`;
      tooltipEl.style.top = `${top}px`;
    });

    canvas.addEventListener("mouseleave", () => {
      tooltipEl.hidden = true;
    });
  }

  global.ComplexityChart = {
    drawLineChart,
    attachChartTooltip,
  };
})(window);
