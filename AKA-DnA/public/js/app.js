/**
 * Main controller for DNA/Protein Merge Sort Web App.
 * Guided flow: 01 Concept -> 02 Highlighted Input -> 03 Simulation -> 04 Zoomable Results & Conclusion.
 * Does NOT auto-run sorting on initial page load; waits for user action ("MULAI SORTING").
 */

(function () {
  "use strict";

  const {
    mergeSortTopDown,
    mergeSortBottomUp,
    isSortedByLength,
    areIdenticalOrder,
  } = window.MergeSortAlgorithms;
  const {
    computeComposition,
    parseDatasetWithMetadata,
    buildRecordsFromTable,
    summarizeRecords,
  } = window.SequenceParser;
  const { drawLineChart, attachChartInteractions } = window.ComplexityChart;

  const MIXED_PROTEIN_DNA_SAMPLE = `>Protein_Human_Insulin
MALWMRLLPLLALLALWGPDPAAAFVNQHLCGSHLVEALYLVCGERGFFYTPKT
>Protein_Hemoglobin_Alpha
MVLSPADKTNVKAAWGKVGAHAGEYGAEALERMFLSFPTTKTYFPHFDLSHGSAQVKGHGKKVADALTNAVAHVDDMPNALSALSDLHAHKLRVDPVNFKLLSHCLLVTLAAHLPAEFTPAVHASLDKFLASVSTVLTSKYR
>Protein_Ubiquitin
MQIFVKTLTGKTITLEVEPSDTIENVKAKIQDKEGIPPDQQRLIFAGKQLEDGRTLSDYNIQKESTLHLVLRLRGG
>DNA_Short_Promoter
ATGCCCCAACTAAATACCGCCGTATGACCCACCATAATTACCCCCATACTCC
>Protein_GFP_Aequorea
MSKGEELFTGVVPILVELDGDVNGHKFSVSGEGEGDATYGKLTLKFICTTGKLPVPWPTLVTTFSYGVQCFSRYPDHMKQHDFFKSAMPEGYVQERTIFFKDDGNYKTRAEVKFEGDTLVNRIELKGIDFKEDGNILGHKLEYNYNSHNVYIMADKQKNGIKVNFKIRHNIEDGSVQLADHYQQNTPIGDGPVLLPDNHYLSTQSALSKDPNEKRDHMVLLEFVTAAGITHGMDELYK
>DNA_Mito_Fragment
ATGAACGAAAATCTATTCGCTTCATTCGCTGCCCCCACAATCCTAGGCTTACCCGCCGCAGTACTAATCATTCTATTCCCCCCTCTACTGGTCCCCACTTCTAAACATCTCATCAACAACCGACTAATTACCACCCAACAATGACTAATTCAACTGACCTCAAAACAAATAATAACTATACACAGCACTAAAGGACGAACCTGATCTCTCATACTAGTATCCTTAATCATTTTTATTACCACAACC
>Protein_Cytochrome_C
MGDVEKGKKIFIMKCSQCHTVEKGGKHKTGPNLHGLFGRKTGQAPGYSYTAANKNKGIIWGEDTLMEYLENPKKYIPGTKMIFVGIKKKEERADLIAYLKKATNE
>Protein_Beta_Amyloid
DAEFRHDSGYEVHHQKLVFFAEDVGSNKGAIIGLMVGGVVIA
>DNA_Kinase_Motif
ATGCCGATGTACCAGGTAAAGCCCTATCACGGGGGCGGCGCGCCTCTCCGTGTGGAGCTTCCCACCTGCATGTACCGGCTCCCCAACGTGCACGGCAGGAGCTGCGGCCCAGCGCCGGGCGCTGGCCACGTGCAGGAAGAGTCTAACCTGTCTCTGCAAGCTCTTGAGTCCCGCCAAGATGATATTTTAAAACGTCTGTATGAGTTGAAAGCTGCAGTTGATGGCCTCTCCAAGATGATTCAAACACCAGATGCA
>Protein_Lysozyme
MKALIVLGLVLLSVTVQGKVFERCELARTLKRLGMDGYRGISLANWMCLAKWESGYNTRATNYNAGDRSTDYGIFQINSRYWCNDGKTPGAVNACHLSCSALLQDNIADAVACAKRVVRDPQGIRAWVAWRNRCQNRDVRQYVQGCGV`;

  const state = {
    allRecords: [],
    filteredRecords: [],
    sortedRecords: [],
    sourceLabel: "",
    ascending: true,
    hasExecuted: false,
    benchmarkPoints: [],
    currentPage: 1,
    pageSize: 25,
    searchQuery: "",
    uploadedRaw: null,
  };

  const dom = {
    datasetBadge: document.getElementById("datasetBadge"),
    podMiniBars: document.getElementById("podMiniBars"),
    podStatusText: document.getElementById("podStatusText"),
    podOrderBadge: document.getElementById("podOrderBadge"),

    activeSourceName: document.getElementById("activeSourceName"),
    statTotalCount: document.getElementById("statTotalCount"),
    statMinMax: document.getElementById("statMinMax"),
    statTypes: document.getElementById("statTypes"),

    dropZone: document.getElementById("dropZone"),
    fileUploadInput: document.getElementById("fileUploadInput"),
    serverFileSelect: document.getElementById("serverFileSelect"),
    sortOrderSelect: document.getElementById("sortOrderSelect"),
    runSortBtn: document.getElementById("runSortBtn"),
    toggleAdvancedBtn: document.getElementById("toggleAdvancedBtn"),
    advancedDrawer: document.getElementById("advancedDrawer"),

    loadProteinSampleBtn: document.getElementById("loadProteinSampleBtn"),
    toggleManualBtn: document.getElementById("toggleManualBtn"),
    manualDrawer: document.getElementById("manualDrawer"),
    manualSequenceInput: document.getElementById("manualSequenceInput"),
    parseManualBtn: document.getElementById("parseManualBtn"),

    uploadExtrasBar: document.getElementById("uploadExtrasBar"),
    uploadFormatLabel: document.getElementById("uploadFormatLabel"),
    columnMapperGroup: document.getElementById("columnMapperGroup"),
    seqColSelect: document.getElementById("seqColSelect"),
    labelColSelect: document.getElementById("labelColSelect"),
    saveToDataBtn: document.getElementById("saveToDataBtn"),

    classFilterSelect: document.getElementById("classFilterSelect"),
    sampleSizeLabel: document.getElementById("sampleSizeLabel"),
    sampleSizeSlider: document.getElementById("sampleSizeSlider"),
    sampleSizeInput: document.getElementById("sampleSizeInput"),
    presetBtns: document.querySelectorAll(".pill-btn[data-n]"),

    simWaitingGate: document.getElementById("simWaitingGate"),
    simContent: document.getElementById("simContent"),
    resultsWaitingGate: document.getElementById("resultsWaitingGate"),
    resultsContent: document.getElementById("resultsContent"),

    vizCountSelect: document.getElementById("vizCountSelect"),
    vizReloadBtn: document.getElementById("vizReloadBtn"),
    vizResetBtn: document.getElementById("vizResetBtn"),
    vizPrevBtn: document.getElementById("vizPrevBtn"),
    vizPlayBtn: document.getElementById("vizPlayBtn"),
    vizNextBtn: document.getElementById("vizNextBtn"),
    vizStepCounter: document.getElementById("vizStepCounter"),
    vizSpeedSlider: document.getElementById("vizSpeedSlider"),
    vizTopBars: document.getElementById("vizTopBars"),
    vizTopStatus: document.getElementById("vizTopStatus"),
    vizBottomBars: document.getElementById("vizBottomBars"),
    vizBottomStatus: document.getElementById("vizBottomStatus"),

    correctnessBanner: document.getElementById("correctnessBanner"),
    tdTime: document.getElementById("tdTime"),
    tdComparisons: document.getElementById("tdComparisons"),
    tdWrites: document.getElementById("tdWrites"),
    tdMerges: document.getElementById("tdMerges"),
    tdCalls: document.getElementById("tdCalls"),
    tdDepth: document.getElementById("tdDepth"),
    tdAux: document.getElementById("tdAux"),
    tdTotalSpace: document.getElementById("tdTotalSpace"),

    buTime: document.getElementById("buTime"),
    buComparisons: document.getElementById("buComparisons"),
    buWrites: document.getElementById("buWrites"),
    buMerges: document.getElementById("buMerges"),
    buPasses: document.getElementById("buPasses"),
    buDepth: document.getElementById("buDepth"),
    buAux: document.getElementById("buAux"),
    buTotalSpace: document.getElementById("buTotalSpace"),

    benchmarkTrialsSelect: document.getElementById("benchmarkTrialsSelect"),
    runBenchmarkBtn: document.getElementById("runBenchmarkBtn"),

    timeChart: document.getElementById("timeChart"),
    timeChartTooltip: document.getElementById("timeChartTooltip"),
    timeZoomBadge: document.getElementById("timeZoomBadge"),
    timePanLeftBtn: document.getElementById("timePanLeftBtn"),
    timePanRightBtn: document.getElementById("timePanRightBtn"),
    timeZoomOutBtn: document.getElementById("timeZoomOutBtn"),
    timeZoomInBtn: document.getElementById("timeZoomInBtn"),
    timeResetBtn: document.getElementById("timeResetBtn"),

    spaceMetricSelect: document.getElementById("spaceMetricSelect"),
    spaceChartHeading: document.getElementById("spaceChartHeading"),
    spaceChartLegend: document.getElementById("spaceChartLegend"),
    spaceChart: document.getElementById("spaceChart"),
    spaceChartTooltip: document.getElementById("spaceChartTooltip"),
    spaceZoomBadge: document.getElementById("spaceZoomBadge"),
    spacePanLeftBtn: document.getElementById("spacePanLeftBtn"),
    spacePanRightBtn: document.getElementById("spacePanRightBtn"),
    spaceZoomOutBtn: document.getElementById("spaceZoomOutBtn"),
    spaceZoomInBtn: document.getElementById("spaceZoomInBtn"),
    spaceResetBtn: document.getElementById("spaceResetBtn"),

    benchmarkTableBody: document.getElementById("benchmarkTableBody"),
    conclusionText: document.getElementById("conclusionText"),

    tableSummaryText: document.getElementById("tableSummaryText"),
    tableSearchInput: document.getElementById("tableSearchInput"),
    pageSizeSelect: document.getElementById("pageSizeSelect"),
    sortedTableBody: document.getElementById("sortedTableBody"),
    paginationInfo: document.getElementById("paginationInfo"),
    prevPageBtn: document.getElementById("prevPageBtn"),
    nextPageBtn: document.getElementById("nextPageBtn"),
    exportTsvBtn: document.getElementById("exportTsvBtn"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),

    sequenceModal: document.getElementById("sequenceModal"),
    closeModalBtn: document.getElementById("closeModalBtn"),
    modalTitle: document.getElementById("modalTitle"),
    modalSubtitle: document.getElementById("modalSubtitle"),
    modalComposition: document.getElementById("modalComposition"),
    modalSequenceContent: document.getElementById("modalSequenceContent"),
  };

  const visualizer = new window.MergeSortVisualizer({
    topBars: dom.vizTopBars,
    topStatus: dom.vizTopStatus,
    bottomBars: dom.vizBottomBars,
    bottomStatus: dom.vizBottomStatus,
    stepCounter: dom.vizStepCounter,
    prevBtn: dom.vizPrevBtn,
    nextBtn: dom.vizNextBtn,
    playBtn: dom.vizPlayBtn,
  });

  function formatInt(val) {
    return Number(val || 0).toLocaleString("id-ID");
  }

  function formatMs(val) {
    const num = Number(val || 0);
    if (num > 0 && num < 0.01) {
      return `${(num * 1000).toFixed(1)} µs`;
    }
    return `${num.toFixed(3)} ms`;
  }

  function measureAverageMs(sortFn, items, ascending, minDurationMs = 12, maxRepeats = 100) {
    const tStart = performance.now();
    let runs = 0;
    while (runs < maxRepeats) {
      sortFn(items, { ascending });
      runs += 1;
      if (runs >= 5 && performance.now() - tStart >= minDurationMs) {
        break;
      }
    }
    return (performance.now() - tStart) / runs;
  }

  function setStatusBadge(text, mode = "ready") {
    dom.datasetBadge.textContent = text;
    dom.datasetBadge.className = `status-chip is-${mode}`;
  }

  function renderPodIdle(records) {
    const stage = dom.podMiniBars;
    if (!stage) return;
    const sample = records.slice(0, 18);
    if (sample.length === 0) {
      stage.innerHTML = "";
      dom.podStatusText.textContent = "MENUNGGU DATA";
      dom.podOrderBadge.textContent = "IDLE";
      return;
    }
    const maxLen = Math.max(1, ...sample.map((r) => r.length));
    stage.innerHTML = "";
    sample.forEach((item, idx) => {
      const bar = document.createElement("div");
      bar.className = `pod-bar ${idx % 4 === 0 ? "is-accent" : ""}`;
      bar.style.height = `${Math.max(14, Math.round((item.length / maxLen) * 100))}%`;
      stage.appendChild(bar);
    });
    dom.podStatusText.textContent = `${formatInt(records.length)} SEKUENS SIAP`;
    dom.podOrderBadge.textContent = "SIAP";
  }

  function animatePodSorted(unsortedSlice, sortedSlice, ascending) {
    const stage = dom.podMiniBars;
    if (!stage) return;
    const count = Math.min(18, sortedSlice.length);
    if (count === 0) return;

    const before = unsortedSlice.slice(0, count);
    const after = sortedSlice.slice(0, count);
    const maxLen = Math.max(1, ...after.map((r) => r.length), ...before.map((r) => r.length));

    dom.podOrderBadge.textContent = ascending ? "ASC" : "DESC";
    dom.podStatusText.textContent = `MENGURUTKAN ${formatInt(sortedSlice.length)}...`;

    stage.innerHTML = "";
    const bars = before.map((item, idx) => {
      const bar = document.createElement("div");
      bar.className = `pod-bar ${idx % 4 === 0 ? "is-accent" : ""}`;
      bar.style.height = `${Math.max(14, Math.round((item.length / maxLen) * 100))}%`;
      stage.appendChild(bar);
      return bar;
    });

    requestAnimationFrame(() => {
      setTimeout(() => {
        bars.forEach((bar, idx) => {
          const item = after[idx];
          if (!item) return;
          bar.style.height = `${Math.max(14, Math.round((item.length / maxLen) * 100))}%`;
        });
        dom.podStatusText.textContent = `TERURUT // ${formatInt(sortedSlice.length)} SEKUENS`;
      }, 100);
    });
  }

  function lockSimulationAndResults(reasonText) {
    state.hasExecuted = false;
    state.sortedRecords = [];
    state.benchmarkPoints = [];
    visualizer.stop();

    dom.simWaitingGate.hidden = false;
    dom.simContent.hidden = true;
    dom.vizReloadBtn.disabled = true;

    dom.resultsWaitingGate.hidden = false;
    dom.resultsContent.hidden = true;

    if (reasonText) {
      setStatusBadge(reasonText, "ready");
    }
  }

  function applyDataset(records, label, uploadInfo = null) {
    state.allRecords = records;
    state.sourceLabel = label;
    state.uploadedRaw = uploadInfo;

    if (uploadInfo) {
      dom.uploadExtrasBar.hidden = false;
      dom.uploadFormatLabel.textContent = `${uploadInfo.filename} (${uploadInfo.meta.format} • ${formatInt(
        records.length
      )} sekuens)`;
      dom.saveToDataBtn.disabled = false;
      dom.saveToDataBtn.textContent = "Simpan ke folder data/";

      const headers = uploadInfo.meta.headers || [];
      if (headers.length > 1) {
        dom.columnMapperGroup.hidden = false;
        dom.seqColSelect.innerHTML = "";
        dom.labelColSelect.innerHTML = '<option value="-1">(Tanpa Label)</option>';
        headers.forEach((h, idx) => {
          const opt1 = document.createElement("option");
          opt1.value = String(idx);
          opt1.textContent = h || `Kolom ${idx + 1}`;
          dom.seqColSelect.appendChild(opt1);

          const opt2 = document.createElement("option");
          opt2.value = String(idx);
          opt2.textContent = h || `Kolom ${idx + 1}`;
          dom.labelColSelect.appendChild(opt2);
        });
        dom.seqColSelect.value = String(uploadInfo.meta.seqCol);
        dom.labelColSelect.value = String(uploadInfo.meta.labelCol);
      } else {
        dom.columnMapperGroup.hidden = true;
      }
    } else {
      dom.uploadExtrasBar.hidden = true;
      dom.columnMapperGroup.hidden = true;
    }

    const summary = summarizeRecords(records);
    dom.activeSourceName.textContent = label;
    dom.statTotalCount.textContent = formatInt(summary.count);
    dom.statMinMax.textContent =
      summary.count > 0 ? `${formatInt(summary.minLength)} / ${formatInt(summary.maxLength)}` : "-";
    const typeEntries = Object.entries(summary.types).map(([t, c]) => `${t} (${c})`);
    dom.statTypes.textContent = typeEntries.join(", ") || "-";

    dom.classFilterSelect.innerHTML = `<option value="__all__">Semua Kelas (${summary.count})</option>`;
    for (const cls of summary.classes) {
      const opt = document.createElement("option");
      opt.value = cls;
      opt.textContent = `Kelas ${cls}`;
      dom.classFilterSelect.appendChild(opt);
    }

    updateFilteredPool(true);
    renderPodIdle(state.filteredRecords);
    // Do NOT auto-run sorting — wait for user to click MULAI SORTING!
    lockSimulationAndResults(`SIAP: ${label} (${formatInt(records.length)})`);
  }

  function updateFilteredPool(resetSampleToMax = false) {
    const selectedClass = dom.classFilterSelect.value;
    if (selectedClass === "__all__") {
      state.filteredRecords = state.allRecords.slice();
    } else {
      state.filteredRecords = state.allRecords.filter(
        (r) => String(r.seqClass) === selectedClass
      );
    }

    const maxN = Math.max(1, state.filteredRecords.length);
    dom.sampleSizeSlider.max = String(maxN);
    dom.sampleSizeInput.max = String(maxN);

    let currentN = Number(dom.sampleSizeInput.value) || maxN;
    if (resetSampleToMax || currentN > maxN) {
      currentN = maxN;
    }
    setSampleSize(currentN);
  }

  function setSampleSize(n) {
    const maxN = Math.max(1, state.filteredRecords.length);
    const clamped = Math.max(1, Math.min(maxN, Math.floor(n)));
    dom.sampleSizeSlider.value = String(clamped);
    dom.sampleSizeInput.value = String(clamped);
    dom.sampleSizeLabel.textContent = formatInt(clamped);
  }

  function executeSortingWorkflow(shouldScroll = false) {
    const n = Math.min(
      state.filteredRecords.length,
      Math.max(1, Number(dom.sampleSizeInput.value) || state.filteredRecords.length)
    );
    if (n === 0) {
      alert("Tidak ada sekuens yang tersedia untuk diurutkan.");
      return;
    }

    const ascending = dom.sortOrderSelect.value === "asc";
    state.ascending = ascending;
    state.hasExecuted = true;

    dom.simWaitingGate.hidden = true;
    dom.simContent.hidden = false;
    dom.vizReloadBtn.disabled = false;

    dom.resultsWaitingGate.hidden = true;
    dom.resultsContent.hidden = false;

    const subset = state.filteredRecords.slice(0, n);
    const tdResult = mergeSortTopDown(subset, { ascending });
    const buResult = mergeSortBottomUp(subset, { ascending });

    const tdAvgMs =
      tdResult.metrics.durationMs >= 2
        ? tdResult.metrics.durationMs
        : measureAverageMs(mergeSortTopDown, subset, ascending);
    const buAvgMs =
      buResult.metrics.durationMs >= 2
        ? buResult.metrics.durationMs
        : measureAverageMs(mergeSortBottomUp, subset, ascending);

    const tdSortedOk = isSortedByLength(tdResult.sorted, ascending);
    const buSortedOk = isSortedByLength(buResult.sorted, ascending);
    const identicalOk = areIdenticalOrder(tdResult.sorted, buResult.sorted);

    state.sortedRecords = buResult.sorted;
    state.currentPage = 1;

    if (tdSortedOk && buSortedOk && identicalOk) {
      dom.correctnessBanner.className = "status-banner is-success";
      dom.correctnessBanner.textContent = `✓ VALIDASI SUKSES (N = ${formatInt(
        n
      )}): Top-Down dan Bottom-Up sama-sama terurut ${
        ascending ? "ascending" : "descending"
      } dan menghasilkan urutan stabil yang identik.`;
      setStatusBadge(`TERURUT (${formatInt(n)} SEKUENS)`, "done");
    } else {
      dom.correctnessBanner.className = "status-banner is-error";
      dom.correctnessBanner.textContent = "Peringatan: Ditemukan ketidaksesuaian pada hasil pengurutan!";
      setStatusBadge("VALIDASI GAGAL", "error");
    }

    dom.tdTime.textContent = formatMs(tdAvgMs);
    dom.tdComparisons.textContent = formatInt(tdResult.metrics.comparisons);
    dom.tdWrites.textContent = formatInt(tdResult.metrics.writes);
    dom.tdMerges.textContent = formatInt(tdResult.metrics.merges);
    dom.tdCalls.textContent = formatInt(tdResult.metrics.recursiveCalls);
    dom.tdDepth.textContent = `${tdResult.metrics.maxStackDepth} frame`;
    dom.tdAux.textContent = `${formatInt(tdResult.metrics.auxSize)} slot`;
    dom.tdTotalSpace.textContent = `${formatInt(tdResult.metrics.totalSpaceUnits)} unit`;

    dom.buTime.textContent = formatMs(buAvgMs);
    dom.buComparisons.textContent = formatInt(buResult.metrics.comparisons);
    dom.buWrites.textContent = formatInt(buResult.metrics.writes);
    dom.buMerges.textContent = formatInt(buResult.metrics.merges);
    dom.buPasses.textContent = `${formatInt(buResult.metrics.passes)} pass`;
    dom.buDepth.textContent = "0 (O(1))";
    dom.buAux.textContent = `${formatInt(buResult.metrics.auxSize)} slot`;
    dom.buTotalSpace.textContent = `${formatInt(buResult.metrics.totalSpaceUnits)} unit`;

    animatePodSorted(subset, buResult.sorted, ascending);
    refreshVisualizerSample(false);
    runScalingBenchmark(true);
    renderConclusion(n, tdAvgMs, buAvgMs, tdResult.metrics, buResult.metrics);
    renderSortedTable();

    if (shouldScroll) {
      document.getElementById("sec-simulation").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function renderConclusion(n, tdMs, buMs, tdM, buM) {
    const faster = buMs <= tdMs ? "Merge Sort Iteratif (Bottom-Up)" : "Merge Sort Rekursif (Top-Down)";
    const diffMs = Math.abs(tdMs - buMs);
    const stackSaved = tdM.maxStackDepth;

    dom.conclusionText.innerHTML = `
      <p>
        <strong>1. Kompleksitas Waktu — &Theta;(n log n):</strong>
        Pada <strong>N = ${formatInt(n)}</strong> sekuens dari <code>${escapeHtml(state.sourceLabel)}</code>,
        <strong>${faster}</strong> tercatat lebih cepat dengan selisih rata-rata <code>${formatMs(diffMs)}</code>
        (Top-Down: <code>${formatMs(tdMs)}</code> dengan ${formatInt(tdM.comparisons)} perbandingan;
        Bottom-Up: <code>${formatMs(buMs)}</code> dengan ${formatInt(buM.comparisons)} perbandingan).
        Keduanya konsisten mengikuti pertumbuhan asimtotik <em>O(n log n)</em>.
      </p>
      <p>
        <strong>2. Kompleksitas Ruang (Space) — O(n + log n) vs O(n + 1):</strong>
        Kedua algoritma menggunakan array bantu (<em>auxiliary buffer</em>) sebesar <code>${formatInt(n)}</code> slot untuk proses <em>merge</em>.
        Namun, versi <strong>Top-Down</strong> memakai <strong>${stackSaved} frame</strong> <em>call stack</em> rekursif (<em>O(log n)</em>),
        sedangkan versi <strong>Bottom-Up</strong> berjalan secara iteratif dalam ${buM.passes} <em>pass</em> dengan <strong>0 frame rekursif</strong> (<em>O(1)</em> ruang ekstra di luar array bantu), sehingga lebih aman dari risiko <em>stack overflow</em> pada dataset masif.
      </p>
      <p>
        <strong>3. Kestabilan (Stability):</strong>
        Kedua algoritma mempertahankan urutan relatif sekuens yang memiliki panjang identik dan menghasilkan daftar terurut yang 100% sama.
      </p>
    `;
  }

  function buildBenchmarkSizes(maxN) {
    if (maxN <= 16) return [maxN];
    const candidates = [10, 25, 50, 100, 250, 500, 800, 1200, 1682, maxN];
    const unique = Array.from(
      new Set(candidates.filter((x) => x > 1 && x <= maxN))
    ).sort((a, b) => a - b);
    if (unique[unique.length - 1] !== maxN) unique.push(maxN);
    if (unique.length > 8) {
      const sampled = [];
      for (let i = 0; i < 7; i++) {
        sampled.push(unique[Math.floor((i * (unique.length - 1)) / 7)]);
      }
      sampled.push(maxN);
      return Array.from(new Set(sampled));
    }
    return unique;
  }

  function runScalingBenchmark(resetZoom = false) {
    if (!state.hasExecuted) return;
    const pool = state.filteredRecords;
    if (!pool || pool.length === 0) {
      state.benchmarkPoints = [];
      renderCharts(resetZoom);
      renderBenchmarkTable();
      return;
    }

    const trials = Math.max(1, Number(dom.benchmarkTrialsSelect.value) || 10);
    const ascending = dom.sortOrderSelect.value === "asc";
    const sizes = buildBenchmarkSizes(pool.length);
    const points = [];

    mergeSortTopDown(pool.slice(0, Math.min(32, pool.length)), { ascending });
    mergeSortBottomUp(pool.slice(0, Math.min(32, pool.length)), { ascending });

    for (const n of sizes) {
      const slice = pool.slice(0, n);
      const lastTd = mergeSortTopDown(slice, { ascending });
      const lastBu = mergeSortBottomUp(slice, { ascending });

      const tdMs = measureAverageMs(
        mergeSortTopDown,
        slice,
        ascending,
        Math.max(6, trials * 1.5),
        Math.max(trials * 15, 150)
      );
      const buMs = measureAverageMs(
        mergeSortBottomUp,
        slice,
        ascending,
        Math.max(6, trials * 1.5),
        Math.max(trials * 15, 150)
      );

      points.push({
        n,
        tdMs,
        buMs,
        tdSpace: lastTd.metrics.totalSpaceUnits,
        buSpace: lastBu.metrics.totalSpaceUnits,
        tdDepth: lastTd.metrics.maxStackDepth,
        buStack: 0,
        tdComp: lastTd.metrics.comparisons,
        buComp: lastBu.metrics.comparisons,
        buPasses: lastBu.metrics.passes,
        nLogN: n > 1 ? n * Math.log2(n) : 0,
      });
    }

    state.benchmarkPoints = points;
    renderCharts(resetZoom);
    renderBenchmarkTable();
  }

  function renderCharts(resetZoom = false) {
    drawLineChart(
      dom.timeChart,
      {
        points: state.benchmarkPoints,
        xLabel: "Ukuran Input N (jumlah sekuens)",
        formatY: (v) => `${v.toFixed(3)} ms`,
        series: [
          { key: "tdMs", label: "Top-Down (Rekursif)", color: "#111111" },
          { key: "buMs", label: "Bottom-Up (Iteratif)", color: "#ff6b1a" },
        ],
      },
      resetZoom
    );

    const spaceMode = dom.spaceMetricSelect.value;
    if (spaceMode === "stackDepth") {
      dom.spaceChartHeading.textContent = "2. KEDALAMAN CALL STACK (O(log n) vs O(1))";
      dom.spaceChartLegend.innerHTML =
        '<span><i class="dot dot-topdown"></i>Top-Down (Frame Rekursif)</span><span><i class="dot dot-bottomup"></i>Bottom-Up (0 Frame)</span>';
      drawLineChart(
        dom.spaceChart,
        {
          points: state.benchmarkPoints,
          xLabel: "Ukuran Input N (jumlah sekuens)",
          formatY: (v) => `${Math.round(v)} frame`,
          series: [
            { key: "tdDepth", label: "Stack Top-Down", color: "#111111" },
            { key: "buStack", label: "Stack Bottom-Up", color: "#ff6b1a" },
          ],
        },
        resetZoom
      );
    } else if (spaceMode === "comparisons") {
      dom.spaceChartHeading.textContent = "2. PERBANDINGAN C(n) vs KURVA n log₂ n";
      dom.spaceChartLegend.innerHTML =
        '<span><i class="dot dot-topdown"></i>Top-Down</span><span><i class="dot dot-bottomup"></i>Bottom-Up</span><span><i class="dot dot-theory"></i>n log₂ n</span>';
      drawLineChart(
        dom.spaceChart,
        {
          points: state.benchmarkPoints,
          xLabel: "Ukuran Input N (jumlah sekuens)",
          formatY: (v) => Math.round(v).toLocaleString("id-ID"),
          series: [
            { key: "tdComp", label: "Top-Down C(n)", color: "#111111" },
            { key: "buComp", label: "Bottom-Up C(n)", color: "#ff6b1a" },
            { key: "nLogN", label: "n log₂ n", color: "#1d4ed8", dashed: true },
          ],
        },
        resetZoom
      );
    } else {
      dom.spaceChartHeading.textContent = "2. SKALABILITAS RUANG MEMORI S(n)";
      dom.spaceChartLegend.innerHTML =
        '<span><i class="dot dot-topdown"></i>Top-Down (n + log n)</span><span><i class="dot dot-bottomup"></i>Bottom-Up (n + 0 stack)</span>';
      drawLineChart(
        dom.spaceChart,
        {
          points: state.benchmarkPoints,
          xLabel: "Ukuran Input N (jumlah sekuens)",
          formatY: (v) => `${Math.round(v).toLocaleString("id-ID")} unit`,
          series: [
            { key: "tdSpace", label: "Ruang Top-Down", color: "#111111" },
            { key: "buSpace", label: "Ruang Bottom-Up", color: "#ff6b1a" },
          ],
        },
        resetZoom
      );
    }
  }

  function renderBenchmarkTable() {
    const tbody = dom.benchmarkTableBody;
    if (state.benchmarkPoints.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="8" class="empty-cell">Belum ada data benchmark.</td></tr>';
      return;
    }

    tbody.innerHTML = state.benchmarkPoints
      .map(
        (p) => `
      <tr>
        <td><strong>${formatInt(p.n)}</strong></td>
        <td><code>${p.tdMs.toFixed(4)}</code></td>
        <td><code>${p.buMs.toFixed(4)}</code></td>
        <td>${formatInt(p.tdSpace)}</td>
        <td>${formatInt(p.buSpace)}</td>
        <td>${p.tdDepth} frame</td>
        <td>${p.buPasses} pass</td>
        <td>${formatInt(p.tdComp)} / ${formatInt(p.buComp)}</td>
      </tr>`
      )
      .join("");
  }

  function refreshVisualizerSample(randomize = false) {
    if (!state.hasExecuted) return;
    const pool = state.filteredRecords;
    if (!pool || pool.length === 0) {
      visualizer.load([], state.ascending);
      return;
    }

    const count = Math.min(pool.length, Number(dom.vizCountSelect.value) || 16);
    let sample;
    if (randomize) {
      const copy = pool.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      sample = copy.slice(0, count);
    } else {
      sample = pool.slice(0, count);
    }
    visualizer.load(sample, dom.sortOrderSelect.value === "asc");
  }

  function getFilteredTableRows() {
    const query = state.searchQuery.trim().toUpperCase();
    if (!query) return state.sortedRecords;
    return state.sortedRecords.filter((item) => {
      return (
        item.sequence.toUpperCase().includes(query) ||
        String(item.seqClass).toUpperCase().includes(query) ||
        String(item.type).toUpperCase().includes(query) ||
        `#${item.index}`.includes(query)
      );
    });
  }

  function renderSortedTable() {
    const matches = getFilteredTableRows();
    const pageSize = Number(dom.pageSizeSelect.value) || 25;
    const totalPages = Math.max(1, Math.ceil(matches.length / pageSize));
    state.currentPage = Math.max(1, Math.min(totalPages, state.currentPage));

    const start = (state.currentPage - 1) * pageSize;
    const slice = matches.slice(start, start + pageSize);

    dom.tableSummaryText.textContent = `Menampilkan ${formatInt(matches.length)} dari ${formatInt(
      state.sortedRecords.length
    )} sekuens terurut (${state.ascending ? "terpendek ke terpanjang" : "terpanjang ke terpendek"}).`;

    if (slice.length === 0) {
      dom.sortedTableBody.innerHTML =
        '<tr><td colspan="8" style="text-align:center;padding:20px;color:#666;">Tidak ada sekuens yang cocok dengan pencarian.</td></tr>';
    } else {
      const frag = document.createDocumentFragment();
      slice.forEach((item, idx) => {
        const rank = start + idx + 1;
        const comp = computeComposition(item.sequence, item.type);
        const metricText =
          comp.gcPercent !== null
            ? `GC ${comp.gcPercent.toFixed(1)}%`
            : `Hidrofobik ${comp.hydrophobicPercent.toFixed(1)}%`;

        const preview =
          item.sequence.length > 42
            ? `${item.sequence.slice(0, 24)}...${item.sequence.slice(-12)}`
            : item.sequence;

        const badgeClass =
          item.type === "Protein"
            ? "type-protein"
            : item.type === "RNA"
            ? "type-rna"
            : "type-dna";

        const unit = item.type === "Protein" ? "aa" : "bp";

        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td><strong>${formatInt(rank)}</strong></td>
          <td><code>#${item.index}</code></td>
          <td><span class="type-badge ${badgeClass}">${item.type}</span></td>
          <td>${escapeHtml(String(item.seqClass))}</td>
          <td><strong>${formatInt(item.length)}</strong> ${unit}</td>
          <td>${metricText}</td>
          <td class="seq-preview">${escapeHtml(preview)}</td>
          <td><button type="button" class="btn-outline-tech btn-sm">Detail</button></td>
        `;
        tr.querySelector("button").addEventListener("click", () => openSequenceModal(item, rank));
        frag.appendChild(tr);
      });
      dom.sortedTableBody.innerHTML = "";
      dom.sortedTableBody.appendChild(frag);
    }

    dom.paginationInfo.textContent = `Halaman ${state.currentPage} dari ${totalPages}`;
    dom.prevPageBtn.disabled = state.currentPage <= 1;
    dom.nextPageBtn.disabled = state.currentPage >= totalPages;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function openSequenceModal(item, rank) {
    const unit = item.type === "Protein" ? "aa" : "bp";
    dom.modalTitle.textContent = `Sekuens #${item.index} (Peringkat ${rank})`;
    dom.modalSubtitle.textContent = `Jenis: ${item.type} • Kelas/Label: ${item.seqClass} • Panjang: ${formatInt(
      item.length
    )} ${unit}`;

    const comp = computeComposition(item.sequence, item.type);
    const chips = Object.entries(comp.counts)
      .sort((a, b) => b[1] - a[1])
      .map(([res, cnt]) => {
        const pct = ((cnt / item.length) * 100).toFixed(1);
        return `<span class="comp-chip"><strong>${escapeHtml(res)}</strong>: ${formatInt(cnt)} (${pct}%)</span>`;
      });

    if (comp.gcPercent !== null) {
      chips.unshift(
        `<span class="comp-chip"><strong>GC Content</strong>: ${comp.gcPercent.toFixed(2)}%</span>`
      );
    }
    dom.modalComposition.innerHTML = chips.join("");

    if (item.type === "DNA" || item.type === "RNA") {
      const rendered = [];
      for (let i = 0; i < item.sequence.length; i++) {
        const ch = item.sequence[i];
        const cls = ["A", "T", "U", "G", "C", "N"].includes(ch) ? `nt-${ch}` : "";
        rendered.push(cls ? `<span class="${cls}">${ch}</span>` : escapeHtml(ch));
      }
      dom.modalSequenceContent.innerHTML = rendered.join("");
    } else {
      dom.modalSequenceContent.textContent = item.sequence;
    }

    dom.sequenceModal.hidden = false;
  }

  function closeSequenceModal() {
    dom.sequenceModal.hidden = true;
  }

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportSorted(format) {
    if (!state.sortedRecords.length) return;
    if (format === "json") {
      downloadFile(
        JSON.stringify(state.sortedRecords, null, 2),
        "sorted_sequences.json",
        "application/json;charset=utf-8"
      );
      return;
    }

    const sep = format === "tsv" ? "\t" : ",";
    const header = ["rank", "original_index", "type", "class", "length", "sequence"].join(sep);
    const rows = state.sortedRecords.map((r, i) => {
      const cls = format === "csv" ? `"${String(r.seqClass).replace(/"/g, '""')}"` : r.seqClass;
      return [i + 1, r.index, r.type, cls, r.length, r.sequence].join(sep);
    });
    downloadFile(
      [header, ...rows].join("\n"),
      `sorted_sequences.${format}`,
      "text/plain;charset=utf-8"
    );
  }

  async function handleUploadedFile(file) {
    if (!file) return;
    const rawText = await file.text();
    const meta = parseDatasetWithMetadata(rawText, file.name);
    if (!meta.records || meta.records.length === 0) {
      alert(`Berkas "${file.name}" tidak mengandung sekuens yang valid.`);
      return;
    }
    applyDataset(meta.records, file.name, { filename: file.name, rawText, meta });
  }

  function handleColumnRemap() {
    if (!state.uploadedRaw || !state.uploadedRaw.meta.rows.length) return;
    const seqCol = Number(dom.seqColSelect.value);
    const labelCol = Number(dom.labelColSelect.value);
    state.uploadedRaw.meta.seqCol = seqCol;
    state.uploadedRaw.meta.labelCol = labelCol;
    const records = buildRecordsFromTable(state.uploadedRaw.meta.rows, seqCol, labelCol);
    if (records.length === 0) {
      alert("Kolom terpilih tidak berisi sekuens yang valid.");
      return;
    }
    state.uploadedRaw.meta.records = records;
    applyDataset(records, state.uploadedRaw.filename, state.uploadedRaw);
  }

  async function saveUploadedToDataFolder() {
    if (!state.uploadedRaw) return;
    dom.saveToDataBtn.disabled = true;
    dom.saveToDataBtn.textContent = "Menyimpan...";
    try {
      const resp = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: state.uploadedRaw.filename,
          content: state.uploadedRaw.rawText,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || `HTTP ${resp.status}`);
      }
      populateServerSelect(data.datasets || [], data.filename);
      dom.saveToDataBtn.textContent = `Tersimpan: data/${data.filename}`;
    } catch (err) {
      dom.saveToDataBtn.disabled = false;
      dom.saveToDataBtn.textContent = "Simpan ke folder data/";
      alert(`Gagal menyimpan ke server lokal: ${err.message}`);
    }
  }

  function populateServerSelect(files, selectName = null) {
    dom.serverFileSelect.innerHTML = "";
    if (files.length === 0) {
      dom.serverFileSelect.innerHTML = '<option value="">Folder data/ kosong</option>';
      return;
    }
    for (const f of files) {
      const opt = document.createElement("option");
      opt.value = f.name;
      opt.textContent = `${f.name} (${(f.sizeBytes / 1024).toFixed(1)} KB)`;
      dom.serverFileSelect.appendChild(opt);
    }
    if (selectName) {
      dom.serverFileSelect.value = selectName;
    }
  }

  async function loadServerDatasetsList() {
    try {
      const resp = await fetch("/api/datasets");
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const files = data.datasets || [];
      populateServerSelect(files);

      if (files.length === 0) {
        setStatusBadge("FOLDER DATA/ KOSONG", "error");
        return;
      }

      await loadServerDataset(files[0].name);
    } catch (err) {
      setStatusBadge("SERVER LOKAL TERPUTUS", "error");
      dom.activeSourceName.textContent = "Gagal memuat dari server (unggah manual tersedia)";
    }
  }

  async function loadServerDataset(filename) {
    if (!filename) return;
    setStatusBadge(`MEMUAT ${filename.toUpperCase()}...`, "ready");
    try {
      const resp = await fetch(`/api/dataset?file=${encodeURIComponent(filename)}`);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      applyDataset(data.records || [], `data/${data.filename}`, null);
    } catch (err) {
      setStatusBadge(`GAGAL MEMUAT ${filename}`, "error");
    }
  }

  function bindChartZoomControls() {
    attachChartInteractions(dom.timeChart, {
      tooltipEl: dom.timeChartTooltip,
      zoomLabelEl: dom.timeZoomBadge,
      zoomInBtn: dom.timeZoomInBtn,
      zoomOutBtn: dom.timeZoomOutBtn,
      panLeftBtn: dom.timePanLeftBtn,
      panRightBtn: dom.timePanRightBtn,
      resetBtn: dom.timeResetBtn,
    });

    attachChartInteractions(dom.spaceChart, {
      tooltipEl: dom.spaceChartTooltip,
      zoomLabelEl: dom.spaceZoomBadge,
      zoomInBtn: dom.spaceZoomInBtn,
      zoomOutBtn: dom.spaceZoomOutBtn,
      panLeftBtn: dom.spacePanLeftBtn,
      panRightBtn: dom.spacePanRightBtn,
      resetBtn: dom.spaceResetBtn,
    });
  }

  function bindEvents() {
    // Drag & Drop Zone
    dom.dropZone.addEventListener("click", () => dom.fileUploadInput.click());
    dom.dropZone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        dom.fileUploadInput.click();
      }
    });
    dom.dropZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dom.dropZone.classList.add("is-dragover");
    });
    dom.dropZone.addEventListener("dragleave", () => {
      dom.dropZone.classList.remove("is-dragover");
    });
    dom.dropZone.addEventListener("drop", (e) => {
      e.preventDefault();
      dom.dropZone.classList.remove("is-dragover");
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleUploadedFile(file);
    });
    dom.fileUploadInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleUploadedFile(file);
    });

    dom.seqColSelect.addEventListener("change", handleColumnRemap);
    dom.labelColSelect.addEventListener("change", handleColumnRemap);
    dom.saveToDataBtn.addEventListener("click", saveUploadedToDataFolder);

    dom.loadProteinSampleBtn.addEventListener("click", () => {
      const meta = parseDatasetWithMetadata(MIXED_PROTEIN_DNA_SAMPLE, "contoh_protein_dna.fasta");
      applyDataset(meta.records, "Contoh Protein + DNA", null);
    });

    dom.toggleManualBtn.addEventListener("click", () => {
      dom.manualDrawer.hidden = !dom.manualDrawer.hidden;
    });

    dom.toggleAdvancedBtn.addEventListener("click", () => {
      dom.advancedDrawer.hidden = !dom.advancedDrawer.hidden;
    });

    dom.parseManualBtn.addEventListener("click", () => {
      const text = dom.manualSequenceInput.value;
      const meta = parseDatasetWithMetadata(text, "manual_input.txt");
      if (!meta.records.length) {
        alert("Masukkan minimal satu sekuens DNA atau protein.");
        return;
      }
      applyDataset(meta.records, "Input Manual", null);
      dom.manualDrawer.hidden = true;
    });

    dom.serverFileSelect.addEventListener("change", () => {
      loadServerDataset(dom.serverFileSelect.value);
    });

    dom.classFilterSelect.addEventListener("change", () => {
      updateFilteredPool(true);
      renderPodIdle(state.filteredRecords);
      lockSimulationAndResults(`FILTER SIAP (${formatInt(state.filteredRecords.length)})`);
    });

    dom.sampleSizeSlider.addEventListener("input", () => {
      setSampleSize(Number(dom.sampleSizeSlider.value));
    });
    dom.sampleSizeInput.addEventListener("change", () => {
      setSampleSize(Number(dom.sampleSizeInput.value));
    });
    dom.presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const val =
          btn.dataset.n === "max"
            ? state.filteredRecords.length
            : Number(btn.dataset.n);
        setSampleSize(val);
      });
    });

    dom.runSortBtn.addEventListener("click", () => executeSortingWorkflow(true));
    dom.runBenchmarkBtn.addEventListener("click", () => runScalingBenchmark(true));
    dom.spaceMetricSelect.addEventListener("change", () => renderCharts(true));

    // Visualizer controls
    dom.vizCountSelect.addEventListener("change", () => refreshVisualizerSample(false));
    dom.vizReloadBtn.addEventListener("click", () => refreshVisualizerSample(true));
    dom.vizPlayBtn.addEventListener("click", () => visualizer.togglePlay());
    dom.vizNextBtn.addEventListener("click", () => visualizer.next());
    dom.vizPrevBtn.addEventListener("click", () => visualizer.prev());
    dom.vizResetBtn.addEventListener("click", () => visualizer.reset());
    dom.vizSpeedSlider.addEventListener("input", () => {
      const raw = Number(dom.vizSpeedSlider.value);
      visualizer.setSpeed(980 - raw);
    });

    // Table controls
    dom.tableSearchInput.addEventListener("input", () => {
      state.searchQuery = dom.tableSearchInput.value;
      state.currentPage = 1;
      renderSortedTable();
    });
    dom.pageSizeSelect.addEventListener("change", () => {
      state.currentPage = 1;
      renderSortedTable();
    });
    dom.prevPageBtn.addEventListener("click", () => {
      state.currentPage -= 1;
      renderSortedTable();
    });
    dom.nextPageBtn.addEventListener("click", () => {
      state.currentPage += 1;
      renderSortedTable();
    });

    dom.exportTsvBtn.addEventListener("click", () => exportSorted("tsv"));
    dom.exportCsvBtn.addEventListener("click", () => exportSorted("csv"));
    dom.exportJsonBtn.addEventListener("click", () => exportSorted("json"));

    dom.closeModalBtn.addEventListener("click", closeSequenceModal);
    dom.sequenceModal.addEventListener("click", (e) => {
      if (e.target === dom.sequenceModal) closeSequenceModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !dom.sequenceModal.hidden) {
        closeSequenceModal();
      }
    });

    window.addEventListener("resize", () => {
      if (state.hasExecuted) {
        renderCharts(false);
      }
    });
  }

  function init() {
    bindChartZoomControls();
    bindEvents();
    loadServerDatasetsList();
  }

  init();
})();
