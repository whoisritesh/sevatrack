#!/usr/bin/env python3
"""
SevaTrack Lightweight REST API + SQLite Persistence Backend
Zero external dependencies (Python 3 standard library only).
Run: python3 server.py
"""
import json
import sqlite3
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

DB_PATH = Path(__file__).parent / "sevatrack.db"

SEED_BATCHES = [
    (1, "SR-2601", "2026-12-09", "VS Hall Student Council", "Clothes", 140, "Lathikata Block", "Distributed", "8f4a9c2e1b70d3e5a41c98b2f04d6e19"),
    (2, "SR-2602", "2026-12-10", "Rourkela Book Trust", "Books", 85, "Jalda Block", "Collected", "3c91e7b4a208f5d1c64e29a8b710f3c2"),
    (3, "SR-2603", "2026-12-10", "Industrial Area Traders Assoc.", "Food", 200, "Lathikata Block", "Distributed", "7d20b8f1e493a6c5d12f80e3b947a1d6"),
    (4, "SR-2604", "2026-12-11", "Faculty Quarters Welfare", "Clothes", 65, "Koelnagar Hub", "Collected", "5a84d1c9f302e7b6a91d45c8e203f7b1"),
    (5, "SR-2605", "2026-12-11", "Rotary Community Chapter", "Books", 110, "Lathikata Block", "Distributed", "2e67f9a3d814c0b5e73a19d4f682c0e9"),
    (6, "SR-2606", "2026-12-11", "Sector-2 Residents Guild", "Food", 95, "Jalda Block", "Distributed", "9b13c5e8a740d2f6b81e34a9c507d2f4"),
]

SEED_STAFF = [
    (101, "Ritesh Kumar Padhan", "94370-11204", "Distribution Lead", "Lathikata Block"),
    (102, "Sneha Mohanty", "94370-88319", "Collection Hub", "Jalda Block"),
    (103, "Arjun Behera", "94370-55910", "Inventory Audit", "Koelnagar Hub"),
    (104, "Priya Nanda", "94370-77412", "Distribution Lead", "Jalda Block"),
]


def init_db(reset=False):
    with sqlite3.connect(DB_PATH) as conn:
        if reset:
            conn.execute("DROP TABLE IF EXISTS batches")
            conn.execute("DROP TABLE IF EXISTS staff")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS batches (
                id INTEGER PRIMARY KEY,
                ref TEXT,
                date TEXT,
                donor TEXT,
                category TEXT,
                qty INTEGER,
                zone TEXT,
                status TEXT,
                hash TEXT
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS staff (
                id INTEGER PRIMARY KEY,
                name TEXT,
                phone TEXT,
                role TEXT,
                zone TEXT
            )
        """)
        if conn.execute("SELECT COUNT(*) FROM batches").fetchone()[0] == 0:
            conn.executemany("INSERT INTO batches VALUES (?,?,?,?,?,?,?,?,?)", SEED_BATCHES)
        if conn.execute("SELECT COUNT(*) FROM staff").fetchone()[0] == 0:
            conn.executemany("INSERT INTO staff VALUES (?,?,?,?,?)", SEED_STAFF)


class SevaTrackHandler(SimpleHTTPRequestHandler):
    def _send_json(self, payload, status=200):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send_json({"ok": True})

    def do_GET(self):
        if self.path == "/api/state":
            with sqlite3.connect(DB_PATH) as conn:
                conn.row_factory = sqlite3.Row
                batches = [dict(r) for r in conn.execute("SELECT * FROM batches ORDER BY id DESC")]
                staff = [dict(r) for r in conn.execute("SELECT * FROM staff ORDER BY id DESC")]
            return self._send_json({"batches": batches, "staff": staff})
        return super().do_GET()

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        data = json.loads(self.rfile.read(length) or b"{}")
        with sqlite3.connect(DB_PATH) as conn:
            if self.path == "/api/batches":
                conn.execute(
                    "INSERT INTO batches VALUES (?,?,?,?,?,?,?,?,?)",
                    (data["id"], data["ref"], data["date"], data["donor"], data["category"], data["qty"], data["zone"], data["status"], data["hash"]),
                )
                return self._send_json({"created": True}, 201)
            if self.path == "/api/staff":
                conn.execute(
                    "INSERT INTO staff VALUES (?,?,?,?,?)",
                    (data["id"], data["name"], data["phone"], data["role"], data["zone"]),
                )
                return self._send_json({"created": True}, 201)
            if self.path == "/api/reset":
                init_db(reset=True)
                return self._send_json({"reset": True})
        self._send_json({"error": "Not found"}, 404)

    def do_PATCH(self):
        if self.path.startswith("/api/batches/") and self.path.endswith("/toggle"):
            batch_id = int(self.path.split("/")[3])
            with sqlite3.connect(DB_PATH) as conn:
                row = conn.execute("SELECT status FROM batches WHERE id = ?", (batch_id,)).fetchone()
                if row:
                    new_state = "Distributed" if row[0] == "Collected" else "Collected"
                    conn.execute("UPDATE batches SET status = ? WHERE id = ?", (new_state, batch_id))
            return self._send_json({"updated": True})
        self._send_json({"error": "Not found"}, 404)

    def do_DELETE(self):
        parts = self.path.strip("/").split("/")
        if len(parts) == 3 and parts[0] == "api":
            item_id = int(parts[2])
            table = "batches" if parts[1] == "batches" else "staff"
            with sqlite3.connect(DB_PATH) as conn:
                conn.execute(f"DELETE FROM {table} WHERE id = ?", (item_id,))
            return self._send_json({"deleted": True})
        self._send_json({"error": "Not found"}, 404)


if __name__ == "__main__":
    init_db()
    server = ThreadingHTTPServer(("127.0.0.1", 8000), SevaTrackHandler)
    print("SevaTrack API + Frontend serving at http://127.0.0.1:8000")
    server.serve_forever()
