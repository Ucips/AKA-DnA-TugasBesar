/**
 * Interactive side-by-side step-by-step Merge Sort Visualizer
 * comparing Top-Down (Recursive) vs Bottom-Up (Iterative).
 */

(function (global) {
  "use strict";

  class MergeSortVisualizer {
    constructor(elements) {
      this.el = elements;
      this.topSteps = [];
      this.bottomSteps = [];
      this.stepIndex = 0;
      this.maxSteps = 0;
      this.timerId = null;
      this.speedMs = 380;
    }

    load(sampleItems, ascending) {
      this.stop();
      const topRes = global.MergeSortAlgorithms.mergeSortTopDown(sampleItems, {
        ascending,
        recordSteps: true,
      });
      const bottomRes = global.MergeSortAlgorithms.mergeSortBottomUp(sampleItems, {
        ascending,
        recordSteps: true,
      });

      this.topSteps = topRes.steps;
      this.bottomSteps = bottomRes.steps;
      this.maxSteps = Math.max(this.topSteps.length, this.bottomSteps.length);
      this.stepIndex = 0;
      this.render();
    }

    setSpeed(ms) {
      this.speedMs = ms;
      if (this.timerId !== null) {
        this.stop();
        this.play();
      }
    }

    play() {
      if (this.timerId !== null || this.maxSteps === 0) return;
      if (this.stepIndex >= this.maxSteps - 1) {
        this.stepIndex = 0;
      }
      this.el.playBtn.textContent = "Jeda";
      this.timerId = setInterval(() => {
        if (this.stepIndex < this.maxSteps - 1) {
          this.stepIndex += 1;
          this.render();
        } else {
          this.stop();
        }
      }, this.speedMs);
    }

    stop() {
      if (this.timerId !== null) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
      if (this.el.playBtn) {
        this.el.playBtn.textContent = "Putar";
      }
    }

    togglePlay() {
      if (this.timerId !== null) {
        this.stop();
      } else {
        this.play();
      }
    }

    next() {
      this.stop();
      if (this.stepIndex < this.maxSteps - 1) {
        this.stepIndex += 1;
        this.render();
      }
    }

    prev() {
      this.stop();
      if (this.stepIndex > 0) {
        this.stepIndex -= 1;
        this.render();
      }
    }

    reset() {
      this.stop();
      this.stepIndex = 0;
      this.render();
    }

    renderLane(container, statusEl, steps, idx) {
      if (!container || !statusEl) return;
      if (!steps || steps.length === 0) {
        container.innerHTML = "";
        statusEl.textContent = "Belum ada data.";
        return;
      }

      const clampedIdx = Math.min(idx, steps.length - 1);
      const step = steps[clampedIdx];
      statusEl.textContent = `[Langkah ${clampedIdx + 1}/${steps.length}] ${step.message}`;

      const items = step.array || [];
      const maxLen = Math.max(1, ...items.map((item) => item.length));

      const frag = document.createDocumentFragment();
      items.forEach((item, pos) => {
        const barWrap = document.createElement("div");
        barWrap.className = "viz-bar-wrap";

        let stateClass = "is-default";
        if (step.type === "done") {
          stateClass = "is-done";
        } else if (step.mergedRange && pos >= step.mergedRange[0] && pos <= step.mergedRange[1]) {
          stateClass = "is-merged";
        } else if (step.leftRange && pos >= step.leftRange[0] && pos <= step.leftRange[1]) {
          stateClass = "is-left";
        } else if (step.rightRange && pos >= step.rightRange[0] && pos <= step.rightRange[1]) {
          stateClass = "is-right";
        }

        const heightPct = Math.max(12, Math.round((item.length / maxLen) * 100));
        const bar = document.createElement("div");
        bar.className = `viz-bar ${stateClass}`;
        bar.style.height = `${heightPct}%`;
        bar.title = `Idx Asal #${item.index} | Kelas ${item.seqClass} | Panjang: ${item.length}`;

        const label = document.createElement("span");
        label.className = "viz-bar-label";
        label.textContent = item.length;

        const sub = document.createElement("span");
        sub.className = "viz-bar-sub";
        sub.textContent = `#${item.index}`;

        barWrap.appendChild(label);
        barWrap.appendChild(bar);
        barWrap.appendChild(sub);
        frag.appendChild(barWrap);
      });

      container.innerHTML = "";
      container.appendChild(frag);
    }

    render() {
      this.renderLane(this.el.topBars, this.el.topStatus, this.topSteps, this.stepIndex);
      this.renderLane(this.el.bottomBars, this.el.bottomStatus, this.bottomSteps, this.stepIndex);
      if (this.el.stepCounter) {
        this.el.stepCounter.textContent = `Langkah ${Math.min(this.stepIndex + 1, Math.max(1, this.maxSteps))} / ${Math.max(1, this.maxSteps)}`;
      }
      if (this.el.prevBtn) this.el.prevBtn.disabled = this.stepIndex <= 0;
      if (this.el.nextBtn) this.el.nextBtn.disabled = this.stepIndex >= this.maxSteps - 1;
    }
  }

  global.MergeSortVisualizer = MergeSortVisualizer;
})(window);
