"""Local HTTP server for the DNA/Protein Merge Sort Analysis Web App."""

from __future__ import annotations

import argparse
import csv
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import io
import json
import mimetypes
import os
from pathlib import Path
import re
from urllib.parse import parse_qs, urlparse

BASE_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = BASE_DIR / "public"
DATA_DIR = BASE_DIR / "data"

ALLOWED_DATA_EXTENSIONS = {".txt", ".tsv", ".csv", ".fasta", ".fa", ".faa", ".fna", ".json"}
MAX_UPLOAD_BYTES = 25 * 1024 * 1024  # 25 MB local upload safety cap

mimetypes.add_type("application/javascript; charset=utf-8", ".js")
mimetypes.add_type("text/css; charset=utf-8", ".css")


def safe_resolve(root: Path, relative_path: str) -> Path | None:
    """Resolve a relative path safely within root, returning None on traversal."""
    cleaned = relative_path.lstrip("/\\")
    try:
        candidate = (root / cleaned).resolve()
        root_resolved = root.resolve()
        if candidate == root_resolved or root_resolved in candidate.parents:
            return candidate
    except (OSError, ValueError):
        return None
    return None


def sanitize_filename(filename: str) -> str | None:
    """Normalize an uploaded filename to a safe basename inside data/."""
    base = Path(filename).name.strip()
    if not base:
        return None
    stem = re.sub(r"[^A-Za-z0-9._-]+", "_", Path(base).stem).strip("._-") or "dataset"
    ext = Path(base).suffix.lower()
    if ext not in ALLOWED_DATA_EXTENSIONS:
        return None
    return f"{stem}{ext}"


def list_data_files() -> list[dict[str, object]]:
    """Return available sequence dataset files in the data directory."""
    if not DATA_DIR.is_dir():
        return []
    files: list[dict[str, object]] = []
    for entry in sorted(DATA_DIR.iterdir(), key=lambda p: p.name.lower()):
        if entry.is_file() and entry.suffix.lower() in ALLOWED_DATA_EXTENSIONS:
            files.append(
                {
                    "name": entry.name,
                    "sizeBytes": entry.stat().st_size,
                }
            )
    return files


def detect_sequence_type(sequence: str) -> str:
    """Classify a biological sequence as DNA, RNA, or Protein."""
    upper = sequence.upper()
    chars = set(upper)
    dna_chars = set("ACGTN")
    rna_chars = set("ACGUN")
    if chars and chars.issubset(dna_chars):
        return "DNA"
    if chars and chars.issubset(rna_chars):
        return "RNA"
    return "Protein"


def _looks_like_sequence(text: str) -> bool:
    cleaned = re.sub(r"\s+", "", text)
    return len(cleaned) >= 4 and bool(re.fullmatch(r"[A-Za-z*.-]+", cleaned))


def _detect_columns(headers: list[str] | None, rows: list[list[str]]) -> tuple[int, int | None]:
    seq_col = 0
    label_col: int | None = 1 if rows and len(rows[0]) > 1 else None

    if headers:
        lower = [h.strip().lower() for h in headers]
        for idx, name in enumerate(lower):
            if name in {"sequence", "seq", "sekuens", "dna", "protein", "rna", "aa", "nt"}:
                seq_col = idx
                break
        for idx, name in enumerate(lower):
            if idx != seq_col and name in {"class", "kelas", "label", "id", "name", "nama", "gene", "accession"}:
                label_col = idx
                break
        if seq_col == 0 and rows:
            # Verify via sample row if header name was ambiguous
            sample = rows[:5]
            scores = [
                sum(1 for r in sample if idx < len(r) and _looks_like_sequence(r[idx]))
                for idx in range(len(headers))
            ]
            best_idx = max(range(len(scores)), key=lambda i: (scores[i], len(sample[0][i]) if i < len(sample[0]) else 0))
            if scores[best_idx] > 0:
                seq_col = best_idx
                if label_col == seq_col:
                    label_col = 0 if seq_col != 0 else (1 if len(headers) > 1 else None)

    return seq_col, label_col


def parse_sequence_file(path: Path) -> list[dict[str, object]]:
    """Parse TSV, CSV, FASTA, JSON, or plain-line sequence files into normalized records."""
    text = path.read_text(encoding="utf-8", errors="replace").strip()
    if not text:
        return []

    records: list[dict[str, object]] = []

    # JSON format
    if path.suffix.lower() == ".json" or text.startswith("[") or text.startswith("{"):
        try:
            payload = json.loads(text)
            items = payload.get("records", payload) if isinstance(payload, dict) else payload
            if isinstance(items, list):
                for item in items:
                    if isinstance(item, str):
                        seq = re.sub(r"\s+", "", item).upper()
                        seq_class = "-"
                    elif isinstance(item, dict):
                        seq_raw = (
                            item.get("sequence")
                            or item.get("seq")
                            or item.get("sekuens")
                            or item.get("dna")
                            or item.get("protein")
                            or ""
                        )
                        seq = re.sub(r"\s+", "", str(seq_raw)).upper()
                        cls_raw = (
                            item.get("seqClass")
                            if "seqClass" in item
                            else item.get("class", item.get("label", item.get("id", "-")))
                        )
                        seq_class = str(cls_raw) if cls_raw not in (None, "") else "-"
                    else:
                        continue
                    if not seq:
                        continue
                    records.append(
                        {
                            "index": len(records) + 1,
                            "sequence": seq,
                            "length": len(seq),
                            "seqClass": seq_class,
                            "type": detect_sequence_type(seq),
                        }
                    )
                if records:
                    return records
        except json.JSONDecodeError:
            pass

    lines = [line.strip() for line in text.splitlines() if line.strip()]
    if not lines:
        return []

    # FASTA format
    if lines[0].startswith(">"):
        current_label = ""
        seq_parts: list[str] = []
        for line in lines:
            if line.startswith(">"):
                if seq_parts:
                    seq = "".join(seq_parts).replace(" ", "").upper()
                    records.append(
                        {
                            "index": len(records) + 1,
                            "sequence": seq,
                            "length": len(seq),
                            "seqClass": current_label or "-",
                            "type": detect_sequence_type(seq),
                        }
                    )
                    seq_parts = []
                current_label = line[1:].strip()
            else:
                seq_parts.append(line)
        if seq_parts:
            seq = "".join(seq_parts).replace(" ", "").upper()
            records.append(
                {
                    "index": len(records) + 1,
                    "sequence": seq,
                    "length": len(seq),
                    "seqClass": current_label or "-",
                    "type": detect_sequence_type(seq),
                }
            )
        return records

    # Delimited TSV / CSV or plain lines
    delimiter = "\t" if "\t" in lines[0] else ("," if "," in lines[0] else None)
    if delimiter:
        reader = csv.reader(io.StringIO("\n".join(lines)), delimiter=delimiter)
        parsed_rows = [[cell.strip() for cell in row] for row in reader if any(cell.strip() for cell in row)]
        if not parsed_rows:
            return []
        first_lower = [c.lower() for c in parsed_rows[0]]
        has_header = any(
            h in {"sequence", "seq", "sekuens", "class", "kelas", "label", "id", "name", "dna", "protein"}
            for h in first_lower
        )
        headers = parsed_rows[0] if has_header else None
        data_rows = parsed_rows[1:] if has_header else parsed_rows
        seq_col, label_col = _detect_columns(headers, data_rows)
        for row in data_rows:
            if seq_col >= len(row):
                continue
            seq = re.sub(r"\s+", "", row[seq_col]).upper()
            if not seq:
                continue
            seq_class = row[label_col] if label_col is not None and label_col < len(row) and row[label_col] != "" else "-"
            records.append(
                {
                    "index": len(records) + 1,
                    "sequence": seq,
                    "length": len(seq),
                    "seqClass": seq_class,
                    "type": detect_sequence_type(seq),
                }
            )
        return records

    for line in lines:
        seq = re.sub(r"\s+", "", line).upper()
        if not seq:
            continue
        records.append(
            {
                "index": len(records) + 1,
                "sequence": seq,
                "length": len(seq),
                "seqClass": "-",
                "type": detect_sequence_type(seq),
            }
        )

    return records


class AppHandler(SimpleHTTPRequestHandler):
    """HTTP request handler serving static UI assets and dataset endpoints."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PUBLIC_DIR), **kwargs)

    def send_json(self, payload: object, status: int = HTTPStatus.OK) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            self.send_json({"status": "ok"})
            return

        if path == "/api/datasets":
            self.send_json({"datasets": list_data_files()})
            return

        if path == "/api/dataset":
            query = parse_qs(parsed.query)
            requested_file = query.get("file", ["chimpanzee.txt"])[0]
            target = safe_resolve(DATA_DIR, requested_file)
            if (
                target is None
                or not target.is_file()
                or target.suffix.lower() not in ALLOWED_DATA_EXTENSIONS
            ):
                self.send_json(
                    {"error": f"Dataset '{requested_file}' tidak ditemukan."},
                    status=HTTPStatus.NOT_FOUND,
                )
                return

            records = parse_sequence_file(target)
            self.send_json(
                {
                    "filename": target.name,
                    "totalRows": len(records),
                    "records": records,
                }
            )
            return

        if path.startswith("/data/"):
            rel = path[len("/data/") :]
            target = safe_resolve(DATA_DIR, rel)
            if (
                target is None
                or not target.is_file()
                or target.suffix.lower() not in ALLOWED_DATA_EXTENSIONS
            ):
                self.send_error(HTTPStatus.NOT_FOUND, "File dataset tidak ditemukan")
                return
            content = target.read_bytes()
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(content)))
            self.end_headers()
            self.wfile.write(content)
            return

        if path == "/":
            self.path = "/index.html"

        super().do_GET()

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path != "/api/upload":
            self.send_json({"error": "Endpoint tidak ditemukan."}, status=HTTPStatus.NOT_FOUND)
            return

        try:
            content_length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self.send_json({"error": "Content-Length tidak valid."}, status=HTTPStatus.BAD_REQUEST)
            return

        if content_length <= 0 or content_length > MAX_UPLOAD_BYTES:
            self.send_json(
                {"error": "Ukuran file tidak valid atau melebihi batas 25 MB."},
                status=HTTPStatus.BAD_REQUEST,
            )
            return

        raw_body = self.rfile.read(content_length)
        try:
            payload = json.loads(raw_body.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self.send_json({"error": "Payload JSON tidak valid."}, status=HTTPStatus.BAD_REQUEST)
            return

        filename = sanitize_filename(str(payload.get("filename", "")))
        content = payload.get("content")
        if not filename or not isinstance(content, str) or not content.strip():
            self.send_json(
                {"error": "Nama file harus berekstensi .txt/.tsv/.csv/.fasta/.json dan tidak boleh kosong."},
                status=HTTPStatus.BAD_REQUEST,
            )
            return

        DATA_DIR.mkdir(parents=True, exist_ok=True)
        target = safe_resolve(DATA_DIR, filename)
        if target is None:
            self.send_json({"error": "Nama file tidak diizinkan."}, status=HTTPStatus.BAD_REQUEST)
            return

        target.write_text(content, encoding="utf-8")
        records = parse_sequence_file(target)
        self.send_json(
            {
                "saved": True,
                "filename": target.name,
                "totalRows": len(records),
                "datasets": list_data_files(),
            },
            status=HTTPStatus.CREATED,
        )


def create_server(host: str = "127.0.0.1", port: int = 8000) -> ThreadingHTTPServer:
    """Create and return the configured ThreadingHTTPServer instance."""
    return ThreadingHTTPServer((host, port), AppHandler)


def main() -> None:
    parser = argparse.ArgumentParser(description="Server Web App Merge Sort DNA/Protein")
    parser.add_argument("--host", default=os.environ.get("HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8000")))
    args = parser.parse_args()

    server = create_server(args.host, args.port)
    print(f"Server berjalan di http://{args.host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer dihentikan.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
