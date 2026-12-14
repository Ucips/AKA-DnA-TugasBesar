/**
 * Main controller for DNA/Protein Merge Sort Web App (Architectural Grid Edition).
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
  const { drawLineChart, attachChartTooltip } = window.ComplexityChart;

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
    benchmarkPoints: [],
    currentPage: 1,
    pageSize: 25,
    searchQuery: "",
    uploadedRaw: null, // { filename, rawText, meta }
  };

  const dom = {
    datasetBadge: document.getElementById("datasetBadge"),
    navModeBtns: document.querySelectorAll(".nav-mode-btn[data-mode]"),
    modeViews: {
      main: document.getElementById("mode-main"),
      lab: document.getElementById("mode-lab"),
    },
    topRunBtn: document.getElementById("topRunBtn"),
    focusUploadBtn: document.getElementById("focusUploadBtn"),
    uploadSection: document.getElementById("uploadSection"),

    podMiniBars: document.getElementById("podMiniBars"),
    podStatusText: document.getElementById("podStatusText"),
    podOrderBadge: document.getElementById("podOrderBadge"),

    tdTime: document.getElementById("tdTime"),
    tdComparisons: document.getElementById("tdComparisons"),
    tdWrites: document.getElementById("tdWrites"),
    tdDepth: document.getElementById("tdDepth"),

    buTime: document.getElementById("buTime"),
    buComparisons: document.getElementById("buComparisons"),
    buWrites: document.getElementById("buWrites"),
    buPassesStack: document.getElementById("buPassesStack"),

    statTotalCount: document.getElementById("statTotalCount"),
    statMinMax: document.getElementById("statMinMax"),
    statAvgLen: document.getElementById("statAvgLen"),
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

    correctnessBanner: document.getElementById("correctnessBanner"),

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

    benchmarkTrialsSelect: document.getElementById("benchmarkTrialsSelect"),
    runBenchmarkBtn: document.getElementById("runBenchmarkBtn"),
    timeChart: document.getElementById("timeChart"),
    timeChartTooltip: document.getElementById("timeChartTooltip"),
    compChart: document.getElementById("compChart"),
    compChartTooltip: document.getElementById("compChartTooltip"),
    benchmarkTableBody: document.getElementById("benchmarkTableBody"),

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
    dom.datasetBadge.className = `status-chip ${mode === "error" ? "is-error" : "is-ready"}`;
  }

  function switchMode(modeName) {
    dom.navModeBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === modeName);
    });
    Object.entries(dom.modeViews).forEach(([key, view]) => {
      view.hidden = key !== modeName;
    });
    if (modeName === "lab") {
      renderCharts();
    }
  }

  function animatePodBars(unsortedSlice, sortedSlice, ascending) {
    const stage = dom.podMiniBars;
    if (!stage) return;

    const previewCount = Math.min(18, sortedSlice.length);
    if (previewCount === 0) {
      stage.innerHTML = "";
      dom.podStatusText.textContent = "MENUNGGU DATA";
      return;
    }

    const before = unsortedSlice.slice(0, previewCount);
    const after = sortedSlice.slice(0, previewCount);
    const maxLen = Math.max(1, ...after.map((r) => r.length), ...before.map((r) => r.length));

    dom.podOrderBadge.textContent = ascending ? "ASC" : "DESC";
    dom.podStatusText.textContent = `SORTING ${formatInt(sortedSlice.length)} SEKUENS...`;

    // Render unsorted heights briefly, then transition smoothly to sorted heights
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
          const targetItem = after[idx];
          if (!targetItem) return;
          bar.style.height = `${Math.max(14, Math.round((targetItem.length / maxLen) * 100))}%`;
          bar.title = `#${targetItem.index} (${targetItem.length} bp/aa)`;
        });
        dom.podStatusText.textContent = `TERURUT // ${formatInt(sortedSlice.length)} SEKUENS`;
      }, 120);
    });
  }

  function applyDataset(records, label, uploadInfo = null) {
    state.allRecords = records;
    state.sourceLabel = label;
    state.uploadedRaw = uploadInfo;

    // Configure optional upload bar (column mapper + save button)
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
    dom.statTotalCount.textContent = formatInt(summary.count);
    dom.statMinMax.textContent =
      summary.count > 0 ? `${formatInt(summary.minLength)} / ${formatInt(summary.maxLength)}` : "-";
    dom.statAvgLen.textContent =
      summary.count > 0 ? `${summary.avgLength.toFixed(1)} bp/aa` : "-";

    const typeEntries = Object.entries(summary.types).map(([t, c]) => `${t} (${c})`);
    dom.statTypes.textContent = typeEntries.join(", ") || "-";

    dom.classFilterSelect.innerHTML = `<option value="__all__">Semua Kelas (${summary.count})</option>`;
    for (const cls of summary.classes) {
      const opt = document.createElement("option");
      opt.value = cls;
      opt.textContent = `Kelas ${cls}`;
      dom.classFilterSelect.appendChild(opt);
    }

    setStatusBadge(`${label} (${formatInt(records.length)})`, "ready");
    updateFilteredPool(true);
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

    runSortingComparison();
    refreshVisualizerSample(false);
    runScalingBenchmark();
  }

  function setSampleSize(n) {
    const maxN = Math.max(1, state.filteredRecords.length);
    const clamped = Math.max(1, Math.min(maxN, Math.floor(n)));
    dom.sampleSizeSlider.value = String(clamped);
    dom.sampleSizeInput.value = String(clamped);
    dom.sampleSizeLabel.textContent = formatInt(clamped);
  }

  function runSortingComparison() {
    const n = Math.min(
      state.filteredRecords.length,
      Math.max(1, Number(dom.sampleSizeInput.value) || state.filteredRecords.length)
    );
    const ascending = dom.sortOrderSelect.value === "asc";
    state.ascending = ascending;

    const subset = state.filteredRecords.slice(0, n);
    if (subset.length === 0) {
      state.sortedRecords = [];
      dom.correctnessBanner.className = "grid-row status-banner is-error";
      dom.correctnessBanner.textContent = "Tidak ada sekuens yang cocok dengan filter.";
      renderSortedTable();
      return;
    }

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
      dom.correctnessBanner.className = "grid-row status-banner is-success";
      dom.correctnessBanner.textContent = `✓ VALIDASI SUKSES (N = ${formatInt(
        n
      )}): Top-Down dan Bottom-Up sama-sama terurut ${
        ascending ? "ascending" : "descending"
      } dan menghasilkan urutan stabil yang identik.`;
    } else {
      dom.correctnessBanner.className = "grid-row status-banner is-error";
      dom.correctnessBanner.textContent = "Peringatan: Ditemukan ketidaksesuaian pada hasil pengurutan!";
    }

    dom.tdTime.textContent = formatMs(tdAvgMs);
    dom.tdComparisons.textContent = formatInt(tdResult.metrics.comparisons);
    dom.tdWrites.textContent = formatInt(tdResult.metrics.writes);
    dom.tdDepth.textContent = `${tdResult.metrics.maxStackDepth} (O(log n))`;

    dom.buTime.textContent = formatMs(buAvgMs);
    dom.buComparisons.textContent = formatInt(buResult.metrics.comparisons);
    dom.buWrites.textContent = formatInt(buResult.metrics.writes);
    dom.buPassesStack.textContent = `${formatInt(buResult.metrics.passes)} / 0`;

    animatePodBars(subset, buResult.sorted, ascending);
    renderSortedTable();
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

  function runScalingBenchmark() {
    const pool = state.filteredRecords;
    if (!pool || pool.length === 0) {
      state.benchmarkPoints = [];
      renderCharts();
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
        tdComp: lastTd.metrics.comparisons,
        buComp: lastBu.metrics.comparisons,
        tdDepth: lastTd.metrics.maxStackDepth,
        buPasses: lastBu.metrics.passes,
        nLogN: n > 1 ? n * Math.log2(n) : 0,
      });
    }

    state.benchmarkPoints = points;
    renderCharts();
    renderBenchmarkTable();
  }

  function renderCharts() {
    drawLineChart(dom.timeChart, {
      points: state.benchmarkPoints,
      xLabel: "Ukuran Input N (jumlah sekuens)",
      formatY: (v) => `${v.toFixed(3)} ms`,
      series: [
        { key: "tdMs", label: "Top-Down (Rekursif)", color: "#111111" },
        { key: "buMs", label: "Bottom-Up (Iteratif)", color: "#ff6b1a" },
      ],
    });

    drawLineChart(dom.compChart, {
      points: state.benchmarkPoints,
      xLabel: "Ukuran Input N (jumlah sekuens)",
      formatY: (v) => Math.round(v).toLocaleString("id-ID"),
      series: [
        { key: "tdComp", label: "Perbandingan Top-Down", color: "#111111" },
        { key: "buComp", label: "Perbandingan Bottom-Up", color: "#ff6b1a" },
        { key: "nLogN", label: "Referensi n log₂ n", color: "#1d4ed8", dashed: true },
      ],
    });

    attachChartTooltip(dom.timeChart, dom.timeChartTooltip);
    attachChartTooltip(dom.compChart, dom.compChartTooltip);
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
        <td>${formatInt(p.tdComp)}</td>
        <td>${formatInt(p.buComp)}</td>
        <td>${p.tdDepth}</td>
        <td>${p.buPasses}</td>
        <td>${formatInt(Math.round(p.nLogN))}</td>
      </tr>`
      )
      .join("");
  }

  function refreshVisualizerSample(randomize = false) {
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
        '<tr><td colspan="8" class="empty-cell">Tidak ada sekuens yang cocok dengan pencarian.</td></tr>';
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
      setStatusBadge(`data/${data.filename} (${formatInt(data.totalRows)})`, "ready");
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
      dom.correctnessBanner.className = "grid-row status-banner is-error";
      dom.correctnessBanner.textContent =
        "Gagal memuat dataset dari server. Pastikan menjalankan `python server.py` lalu buka http://127.0.0.1:8000 (atau unggah file langsung di atas).";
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

  function bindEvents() {
    dom.navModeBtns.forEach((btn) => {
      btn.addEventListener("click", () => switchMode(btn.dataset.mode));
    });

    dom.topRunBtn.addEventListener("click", runSortingComparison);
    dom.focusUploadBtn.addEventListener("click", () => {
      dom.uploadSection.scrollIntoView({ behavior: "smooth", block: "start" });
      dom.fileUploadInput.click();
    });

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

    dom.classFilterSelect.addEventListener("change", () => updateFilteredPool(true));
    dom.sortOrderSelect.addEventListener("change", () => {
      runSortingComparison();
      refreshVisualizerSample(false);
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
        runSortingComparison();
      });
    });

    dom.runSortBtn.addEventListener("click", runSortingComparison);
    dom.runBenchmarkBtn.addEventListener("click", runScalingBenchmark);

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
      if (!dom.modeViews.lab.hidden) {
        renderCharts();
      }
    });
  }

  function init() {
    bindEvents();
    loadServerDatasetsList();
  }

  init();
})();
