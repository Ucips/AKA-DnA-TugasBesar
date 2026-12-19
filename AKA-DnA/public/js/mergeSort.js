/**
 * Merge Sort (Recursive Top-Down & Iterative Bottom-Up) for DNA/Protein sequences.
 * Sorts stably by sequence length (`item.length`), preserving relative order on ties.
 */

(function (global) {
  "use strict";

  function shouldTakeLeft(leftLen, rightLen, ascending) {
    // Using <= / >= preserves stability when lengths are equal.
    return ascending ? leftLen <= rightLen : leftLen >= rightLen;
  }

  /**
   * Recursive (Top-Down) Merge Sort with execution metrics.
   * @param {Array<{length: number}>} items
   * @param {{ascending?: boolean, recordSteps?: boolean}} options
   */
  function mergeSortTopDown(items, options = {}) {
    const ascending = options.ascending !== false;
    const recordSteps = Boolean(options.recordSteps);
    const arr = items.slice();
    const n = arr.length;
    const aux = new Array(n);
    const steps = [];

    const metrics = {
      algorithm: "top-down",
      label: "Merge Sort Rekursif (Top-Down)",
      n,
      comparisons: 0,
      writes: 0,
      merges: 0,
      recursiveCalls: 0,
      maxStackDepth: 0,
      auxSize: n,
      totalSpaceUnits: n,
      passes: 0,
      durationMs: 0,
    };

    if (recordSteps && n > 0) {
      steps.push({
        type: "init",
        array: arr.map((x) => ({ ...x })),
        range: [0, n - 1],
        active: [],
        message: `Mulai Merge Sort Rekursif (Top-Down) pada ${n} sekuens.`,
      });
    }

    const t0 = performance.now();

    function merge(left, mid, right, depth) {
      metrics.merges += 1;
      for (let k = left; k <= right; k++) {
        aux[k] = arr[k];
      }

      if (recordSteps) {
        steps.push({
          type: "merge-start",
          array: arr.map((x) => ({ ...x })),
          leftRange: [left, mid],
          rightRange: [mid + 1, right],
          depth,
          message: `Merge subarray [${left}..${mid}] dan [${mid + 1}..${right}] (kedalaman rekursi ${depth}).`,
        });
      }

      let i = left;
      let j = mid + 1;
      let k = left;

      while (i <= mid && j <= right) {
        metrics.comparisons += 1;
        if (shouldTakeLeft(aux[i].length, aux[j].length, ascending)) {
          arr[k] = aux[i];
          i += 1;
        } else {
          arr[k] = aux[j];
          j += 1;
        }
        metrics.writes += 1;
        k += 1;
      }

      while (i <= mid) {
        arr[k] = aux[i];
        metrics.writes += 1;
        i += 1;
        k += 1;
      }

      while (j <= right) {
        arr[k] = aux[j];
        metrics.writes += 1;
        j += 1;
        k += 1;
      }

      if (recordSteps) {
        steps.push({
          type: "merge-done",
          array: arr.map((x) => ({ ...x })),
          mergedRange: [left, right],
          depth,
          message: `Selesai menggabungkan [${left}..${right}] (ukuran ${right - left + 1}).`,
        });
      }
    }

    function sort(left, right, depth) {
      metrics.recursiveCalls += 1;
      if (depth > metrics.maxStackDepth) {
        metrics.maxStackDepth = depth;
      }
      if (left >= right) {
        return;
      }

      const mid = left + ((right - left) >> 1);
      if (recordSteps) {
        steps.push({
          type: "split",
          array: arr.map((x) => ({ ...x })),
          leftRange: [left, mid],
          rightRange: [mid + 1, right],
          depth,
          message: `Bagi [${left}..${right}] di mid=${mid} (kedalaman ${depth}).`,
        });
      }

      sort(left, mid, depth + 1);
      sort(mid + 1, right, depth + 1);
      merge(left, mid, right, depth);
    }

    if (n > 0) {
      sort(0, n - 1, 1);
    }

    metrics.durationMs = performance.now() - t0;
    metrics.totalSpaceUnits = metrics.auxSize + metrics.maxStackDepth;

    if (recordSteps && n > 0) {
      steps.push({
        type: "done",
        array: arr.map((x) => ({ ...x })),
        mergedRange: [0, n - 1],
        message: `Selesai! ${n} sekuens terurut (${metrics.comparisons} perbandingan, kedalaman maks ${metrics.maxStackDepth}).`,
      });
    }

    return { sorted: arr, metrics, steps };
  }

  /**
   * Iterative (Bottom-Up) Merge Sort with execution metrics.
   * @param {Array<{length: number}>} items
   * @param {{ascending?: boolean, recordSteps?: boolean}} options
   */
  function mergeSortBottomUp(items, options = {}) {
    const ascending = options.ascending !== false;
    const recordSteps = Boolean(options.recordSteps);
    const arr = items.slice();
    const n = arr.length;
    const aux = new Array(n);
    const steps = [];

    const metrics = {
      algorithm: "bottom-up",
      label: "Merge Sort Iteratif (Bottom-Up)",
      n,
      comparisons: 0,
      writes: 0,
      merges: 0,
      recursiveCalls: 0,
      maxStackDepth: 0,
      auxSize: n,
      totalSpaceUnits: n,
      passes: 0,
      durationMs: 0,
    };

    if (recordSteps && n > 0) {
      steps.push({
        type: "init",
        array: arr.map((x) => ({ ...x })),
        range: [0, n - 1],
        message: `Mulai Merge Sort Iteratif (Bottom-Up) pada ${n} sekuens (mulai dari ukuran blok = 1).`,
      });
    }

    const t0 = performance.now();

    function merge(left, mid, right, width, passNum) {
      metrics.merges += 1;
      for (let k = left; k <= right; k++) {
        aux[k] = arr[k];
      }

      if (recordSteps) {
        steps.push({
          type: "merge-start",
          array: arr.map((x) => ({ ...x })),
          leftRange: [left, mid],
          rightRange: [mid + 1, right],
          width,
          passNum,
          message: `Pass ${passNum} (width=${width}): merge [${left}..${mid}] dan [${mid + 1}..${right}].`,
        });
      }

      let i = left;
      let j = mid + 1;
      let k = left;

      while (i <= mid && j <= right) {
        metrics.comparisons += 1;
        if (shouldTakeLeft(aux[i].length, aux[j].length, ascending)) {
          arr[k] = aux[i];
          i += 1;
        } else {
          arr[k] = aux[j];
          j += 1;
        }
        metrics.writes += 1;
        k += 1;
      }

      while (i <= mid) {
        arr[k] = aux[i];
        metrics.writes += 1;
        i += 1;
        k += 1;
      }

      while (j <= right) {
        arr[k] = aux[j];
        metrics.writes += 1;
        j += 1;
        k += 1;
      }

      if (recordSteps) {
        steps.push({
          type: "merge-done",
          array: arr.map((x) => ({ ...x })),
          mergedRange: [left, right],
          width,
          passNum,
          message: `Pass ${passNum}: selesai menggabungkan [${left}..${right}].`,
        });
      }
    }

    for (let width = 1; width < n; width *= 2) {
      metrics.passes += 1;
      if (recordSteps) {
        steps.push({
          type: "pass",
          array: arr.map((x) => ({ ...x })),
          width,
          passNum: metrics.passes,
          message: `Memulai Pass ${metrics.passes} dengan ukuran sub-blok width = ${width}.`,
        });
      }
      for (let left = 0; left < n - width; left += 2 * width) {
        const mid = left + width - 1;
        const right = Math.min(left + 2 * width - 1, n - 1);
        merge(left, mid, right, width, metrics.passes);
      }
    }

    metrics.durationMs = performance.now() - t0;
    metrics.totalSpaceUnits = metrics.auxSize + metrics.maxStackDepth;

    if (recordSteps && n > 0) {
      steps.push({
        type: "done",
        array: arr.map((x) => ({ ...x })),
        mergedRange: [0, n - 1],
        message: `Selesai! ${n} sekuens terurut dalam ${metrics.passes} pass (${metrics.comparisons} perbandingan, stack rekursi = 0).`,
      });
    }

    return { sorted: arr, metrics, steps };
  }

  /**
   * Verify that an array is sorted by sequence length in the requested direction.
   */
  function isSortedByLength(items, ascending = true) {
    for (let i = 1; i < items.length; i++) {
      if (ascending ? items[i - 1].length > items[i].length : items[i - 1].length < items[i].length) {
        return false;
      }
    }
    return true;
  }

  /**
   * Verify that two sorted arrays contain identical sequence order (stability check).
   */
  function areIdenticalOrder(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i].index !== b[i].index || a[i].length !== b[i].length) {
        return false;
      }
    }
    return true;
  }

  const exported = {
    mergeSortTopDown,
    mergeSortBottomUp,
    isSortedByLength,
    areIdenticalOrder,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  } else {
    global.MergeSortAlgorithms = exported;
  }
})(typeof window !== "undefined" ? window : globalThis);
