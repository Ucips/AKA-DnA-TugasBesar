"""Integration and unit tests for the local DNA/Protein Merge Sort web app."""

from __future__ import annotations

import json
from pathlib import Path
import sys
import tempfile
import threading
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

import server  # noqa: E402


class TestSequenceParserAndServer(unittest.TestCase):
    """Verify dataset parsing, upload endpoint, and local HTTP server routes."""

    @classmethod
    def setUpClass(cls) -> None:
        cls.httpd = server.create_server("127.0.0.1", 0)
        cls.port = cls.httpd.server_address[1]
        cls.thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.thread.start()
        cls.base_url = f"http://127.0.0.1:{cls.port}"

    @classmethod
    def tearDownClass(cls) -> None:
        cls.httpd.shutdown()
        cls.httpd.server_close()

    def test_detect_sequence_type(self) -> None:
        self.assertEqual(server.detect_sequence_type("ATGCN"), "DNA")
        self.assertEqual(server.detect_sequence_type("AUGCN"), "RNA")
        self.assertEqual(server.detect_sequence_type("MALWMRLLPLLALLALWGPDPAAAF"), "Protein")

    def test_parse_fasta_csv_and_json(self) -> None:
        with tempfile.TemporaryDirectory() as tmpdir:
            fasta_path = Path(tmpdir) / "sample.fasta"
            fasta_path.write_text(
                ">ProtA\nMALWMRLL\nPLLALL\n>DnaB\nATGCGTAC\n", encoding="utf-8"
            )
            records = server.parse_sequence_file(fasta_path)
            self.assertEqual(len(records), 2)
            self.assertEqual(records[0]["seqClass"], "ProtA")
            self.assertEqual(records[0]["type"], "Protein")
            self.assertEqual(records[0]["length"], 14)
            self.assertEqual(records[1]["type"], "DNA")
            self.assertEqual(records[1]["length"], 8)

            csv_path = Path(tmpdir) / "multi.csv"
            csv_path.write_text(
                "id,notes,sequence\nP1,insulin,MALWMRLLPLL\nD1,promo,ATGCGATCGA\n",
                encoding="utf-8",
            )
            csv_records = server.parse_sequence_file(csv_path)
            self.assertEqual(len(csv_records), 2)
            self.assertEqual(csv_records[0]["seqClass"], "P1")
            self.assertEqual(csv_records[0]["type"], "Protein")
            self.assertEqual(csv_records[1]["type"], "DNA")

            json_path = Path(tmpdir) / "seqs.json"
            json_path.write_text(
                json.dumps([{"label": "G1", "sequence": "ATGCATGC"}, {"label": "P2", "sequence": "MVLSPADK"}]),
                encoding="utf-8",
            )
            json_records = server.parse_sequence_file(json_path)
            self.assertEqual(len(json_records), 2)
            self.assertEqual(json_records[0]["seqClass"], "G1")
            self.assertEqual(json_records[1]["type"], "Protein")

    def test_health_and_static_assets(self) -> None:
        with urlopen(f"{self.base_url}/api/health") as resp:
            self.assertEqual(resp.status, 200)
            payload = json.loads(resp.read().decode("utf-8"))
            self.assertEqual(payload["status"], "ok")

        for asset in ["/", "/styles.css", "/js/mergeSort.js", "/js/sequenceParser.js", "/js/chart.js", "/js/visualizer.js", "/js/app.js"]:
            with urlopen(f"{self.base_url}{asset}") as resp:
                self.assertEqual(resp.status, 200)
                body = resp.read().decode("utf-8")
                self.assertGreater(len(body), 50)

    def test_datasets_and_chimpanzee_api(self) -> None:
        with urlopen(f"{self.base_url}/api/datasets") as resp:
            data = json.loads(resp.read().decode("utf-8"))
            names = [item["name"] for item in data["datasets"]]
            self.assertIn("chimpanzee.txt", names)

        with urlopen(f"{self.base_url}/api/dataset?file=chimpanzee.txt") as resp:
            data = json.loads(resp.read().decode("utf-8"))
            self.assertEqual(data["filename"], "chimpanzee.txt")
            self.assertEqual(data["totalRows"], 1682)
            records = data["records"]
            self.assertEqual(len(records), 1682)
            lengths = [r["length"] for r in records]
            self.assertEqual(min(lengths), 105)
            self.assertEqual(max(lengths), 18921)
            self.assertTrue(all(r["type"] == "DNA" for r in records))

    def test_upload_endpoint_save_and_cleanup(self) -> None:
        temp_name = "unit_test_upload.csv"
        target = server.DATA_DIR / temp_name
        try:
            payload = json.dumps(
                {
                    "filename": temp_name,
                    "content": "label,sequence\nProtTest,MALWMRLLPLL\nDnaTest,ATGCCCAAATAA\n",
                }
            ).encode("utf-8")
            req = Request(
                f"{self.base_url}/api/upload",
                data=payload,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urlopen(req) as resp:
                self.assertEqual(resp.status, 201)
                data = json.loads(resp.read().decode("utf-8"))
                self.assertTrue(data["saved"])
                self.assertEqual(data["filename"], temp_name)
                self.assertEqual(data["totalRows"], 2)

            # Reject unsupported extension
            bad_payload = json.dumps({"filename": "hack.exe", "content": "ATGC"}).encode("utf-8")
            bad_req = Request(
                f"{self.base_url}/api/upload",
                data=bad_payload,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with self.assertRaises(HTTPError) as ctx:
                urlopen(bad_req)
            self.assertEqual(ctx.exception.code, 400)
        finally:
            if target.exists():
                target.unlink()

    def test_path_traversal_blocked(self) -> None:
        with self.assertRaises(HTTPError) as ctx:
            urlopen(f"{self.base_url}/api/dataset?file=../server.py")
        self.assertEqual(ctx.exception.code, 404)

        with self.assertRaises(HTTPError) as ctx2:
            urlopen(f"{self.base_url}/data/../server.py")
        self.assertEqual(ctx2.exception.code, 404)


if __name__ == "__main__":
    unittest.main()
