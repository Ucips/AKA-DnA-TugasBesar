/**
 * Client-side parser and bioinformatics helper for DNA / RNA / Protein sequences.
 * Supports TSV, CSV (comma or semicolon, including quoted cells), FASTA, JSON, and plain lines.
 */

(function (global) {
  "use strict";

  const DNA_SET = new Set(["A", "C", "G", "T", "N"]);
  const RNA_SET = new Set(["A", "C", "G", "U", "N"]);

  function detectSequenceType(seq) {
    const upper = seq.toUpperCase();
    if (!upper) return "DNA";
    let isDna = true;
    let isRna = true;
    for (let i = 0; i < upper.length; i++) {
      const ch = upper[i];
      if (!DNA_SET.has(ch)) isDna = false;
      if (!RNA_SET.has(ch)) isRna = false;
      if (!isDna && !isRna) return "Protein";
    }
    if (isDna) return "DNA";
    if (isRna) return "RNA";
    return "Protein";
  }

  function computeComposition(seq, type) {
    const upper = seq.toUpperCase();
    const counts = Object.create(null);
    for (let i = 0; i < upper.length; i++) {
      const ch = upper[i];
      counts[ch] = (counts[ch] || 0) + 1;
    }

    const total = upper.length || 1;
    if (type === "DNA" || type === "RNA") {
      const gc = (counts.G || 0) + (counts.C || 0);
      return {
        counts,
        gcPercent: (gc / total) * 100,
      };
    }

    const hydrophobicSet = new Set(["A", "V", "I", "L", "M", "F", "Y", "W"]);
    let hydrophobic = 0;
    for (const [aa, cnt] of Object.entries(counts)) {
      if (hydrophobicSet.has(aa)) hydrophobic += cnt;
    }
    return {
      counts,
      gcPercent: null,
      hydrophobicPercent: (hydrophobic / total) * 100,
    };
  }

  function parseDelimitedLine(line, delimiter) {
    if (delimiter === "\t") {
      return line.split("\t").map((cell) => cell.trim());
    }
    const cells = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  }

  function looksLikeBioSequence(value) {
    const cleaned = String(value || "").replace(/\s+/g, "");
    return cleaned.length >= 4 && /^[A-Za-z*.-]+$/.test(cleaned);
  }

  function detectColumns(headers, rows) {
    let seqCol = 0;
    let labelCol = headers.length > 1 ? 1 : -1;

    const lower = headers.map((h) => String(h).trim().toLowerCase());
    const seqNames = new Set(["sequence", "seq", "sekuens", "dna", "protein", "rna", "aa", "nt"]);
    const labelNames = new Set(["class", "kelas", "label", "id", "name", "nama", "gene", "accession"]);

    const foundSeqIdx = lower.findIndex((h) => seqNames.has(h));
    if (foundSeqIdx !== -1) {
      seqCol = foundSeqIdx;
    } else if (rows.length > 0) {
      const sample = rows.slice(0, 8);
      let bestIdx = 0;
      let bestScore = -1;
      for (let col = 0; col < headers.length; col++) {
        let score = 0;
        let avgLen = 0;
        for (const r of sample) {
          if (col < r.length && looksLikeBioSequence(r[col])) {
            score += 1;
            avgLen += String(r[col]).replace(/\s+/g, "").length;
          }
        }
        const combined = score * 10000 + avgLen;
        if (score > 0 && combined > bestScore) {
          bestScore = combined;
          bestIdx = col;
        }
      }
      seqCol = bestIdx;
    }

    const foundLabelIdx = lower.findIndex((h, i) => i !== seqCol && labelNames.has(h));
    if (foundLabelIdx !== -1) {
      labelCol = foundLabelIdx;
    } else if (headers.length > 1) {
      labelCol = seqCol === 0 ? 1 : 0;
    } else {
      labelCol = -1;
    }

    return { seqCol, labelCol };
  }

  function buildRecordsFromTable(rows, seqCol, labelCol) {
    const records = [];
    for (const row of rows) {
      if (seqCol < 0 || seqCol >= row.length) continue;
      const seq = String(row[seqCol] || "").replace(/\s+/g, "").toUpperCase();
      if (!seq) continue;
      const seqClass =
        labelCol >= 0 && labelCol < row.length && row[labelCol] !== ""
          ? String(row[labelCol])
          : "-";
      records.push({
        index: records.length + 1,
        sequence: seq,
        length: seq.length,
        seqClass,
        type: detectSequenceType(seq),
      });
    }
    return records;
  }

  function parseDatasetWithMetadata(rawText, filename = "") {
    const trimmed = String(rawText || "").trim();
    if (!trimmed) {
      return { format: "empty", headers: [], rows: [], seqCol: 0, labelCol: -1, records: [] };
    }

    const lowerName = filename.toLowerCase();

    // JSON format
    if (lowerName.endsWith(".json") || trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed);
        const items = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.records) ? parsed.records : null;
        if (items) {
          const records = [];
          for (const item of items) {
            let seq = "";
            let seqClass = "-";
            if (typeof item === "string") {
              seq = item.replace(/\s+/g, "").toUpperCase();
            } else if (item && typeof item === "object") {
              const rawSeq =
                item.sequence || item.seq || item.sekuens || item.dna || item.protein || "";
              seq = String(rawSeq).replace(/\s+/g, "").toUpperCase();
              const rawCls =
                item.seqClass !== undefined
                  ? item.seqClass
                  : item.class ?? item.label ?? item.id ?? "-";
              seqClass = rawCls !== null && rawCls !== "" ? String(rawCls) : "-";
            }
            if (!seq) continue;
            records.push({
              index: records.length + 1,
              sequence: seq,
              length: seq.length,
              seqClass,
              type: detectSequenceType(seq),
            });
          }
          return { format: "JSON", headers: [], rows: [], seqCol: 0, labelCol: -1, records };
        }
      } catch (_) {
        // Fallback to line parser
      }
    }

    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length === 0) {
      return { format: "empty", headers: [], rows: [], seqCol: 0, labelCol: -1, records: [] };
    }

    // FASTA format
    if (lines[0].startsWith(">")) {
      const records = [];
      let currentLabel = "";
      let parts = [];
      for (const line of lines) {
        if (line.startsWith(">")) {
          if (parts.length > 0) {
            const seq = parts.join("").replace(/\s+/g, "").toUpperCase();
            records.push({
              index: records.length + 1,
              sequence: seq,
              length: seq.length,
              seqClass: currentLabel || "-",
              type: detectSequenceType(seq),
            });
            parts = [];
          }
          currentLabel = line.slice(1).trim();
        } else {
          parts.push(line);
        }
      }
      if (parts.length > 0) {
        const seq = parts.join("").replace(/\s+/g, "").toUpperCase();
        records.push({
          index: records.length + 1,
          sequence: seq,
          length: seq.length,
          seqClass: currentLabel || "-",
          type: detectSequenceType(seq),
        });
      }
      return { format: "FASTA", headers: [], rows: [], seqCol: 0, labelCol: -1, records };
    }

    // Delimited TSV / CSV / Semicolon-CSV
    const first = lines[0];
    const delimiter = first.includes("\t")
      ? "\t"
      : first.includes(",")
      ? ","
      : first.includes(";")
      ? ";"
      : null;

    if (delimiter) {
      const allRows = lines.map((line) => parseDelimitedLine(line, delimiter));
      const firstCols = allRows[0].map((c) => c.toLowerCase());
      const headerKeywords = new Set([
        "sequence",
        "seq",
        "sekuens",
        "class",
        "kelas",
        "label",
        "id",
        "name",
        "nama",
        "dna",
        "protein",
        "length",
      ]);
      const hasHeader =
        firstCols.some((c) => headerKeywords.has(c)) ||
        (allRows.length > 1 && !looksLikeBioSequence(allRows[0][0]) && looksLikeBioSequence(allRows[1][0]));

      const headers = hasHeader
        ? allRows[0]
        : allRows[0].map((_, idx) => `Kolom ${idx + 1}`);
      const dataRows = hasHeader ? allRows.slice(1) : allRows;
      const { seqCol, labelCol } = detectColumns(headers, dataRows);
      const records = buildRecordsFromTable(dataRows, seqCol, labelCol);

      const fmt = delimiter === "\t" ? "TSV" : "CSV";
      return {
        format: fmt,
        headers,
        rows: dataRows,
        seqCol,
        labelCol,
        records,
      };
    }

    // Plain lines
    const records = [];
    for (const line of lines) {
      const seq = line.replace(/\s+/g, "").toUpperCase();
      if (!seq) continue;
      records.push({
        index: records.length + 1,
        sequence: seq,
        length: seq.length,
        seqClass: "-",
        type: detectSequenceType(seq),
      });
    }
    return { format: "TXT", headers: [], rows: [], seqCol: 0, labelCol: -1, records };
  }

  function parseSequenceText(rawText, filename = "") {
    return parseDatasetWithMetadata(rawText, filename).records;
  }

  function summarizeRecords(records) {
    if (!records || records.length === 0) {
      return {
        count: 0,
        minLength: 0,
        maxLength: 0,
        avgLength: 0,
        totalResidues: 0,
        classes: [],
        types: {},
      };
    }

    let minLen = Infinity;
    let maxLen = -Infinity;
    let total = 0;
    const classSet = new Set();
    const types = Object.create(null);

    for (const r of records) {
      if (r.length < minLen) minLen = r.length;
      if (r.length > maxLen) maxLen = r.length;
      total += r.length;
      if (r.seqClass !== undefined && r.seqClass !== null && r.seqClass !== "") {
        classSet.add(String(r.seqClass));
      }
      const t = r.type || "DNA";
      types[t] = (types[t] || 0) + 1;
    }

    return {
      count: records.length,
      minLength: minLen,
      maxLength: maxLen,
      avgLength: total / records.length,
      totalResidues: total,
      classes: Array.from(classSet).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
      types,
    };
  }

  const exported = {
    detectSequenceType,
    computeComposition,
    parseDatasetWithMetadata,
    buildRecordsFromTable,
    parseSequenceText,
    summarizeRecords,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  } else {
    global.SequenceParser = exported;
  }
})(typeof window !== "undefined" ? window : globalThis);
