"""December Post. Run python3 main.py from an extracted copy of this project."""
import argparse
import json
import mimetypes
import secrets
import sqlite3
import threading
import webbrowser
from datetime import date
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent


class Calendar:
    def __init__(self, preview=None):
        self.preview = preview
        self.database = ROOT / "progress.sqlite3"
        self.practice = set()
        self.lock = threading.Lock()
        if preview is None:
            with sqlite3.connect(self.database) as db:
                db.execute("CREATE TABLE IF NOT EXISTS doors (day INTEGER PRIMARY KEY)")

    def today(self):
        return date(2026, 12, self.preview) if self.preview else date.today()

    def opened(self):
        if self.preview:
            return sorted(self.practice)
        with sqlite3.connect(self.database) as db:
            return [row[0] for row in db.execute("SELECT day FROM doors ORDER BY day")]

    def unlock(self, day):
        with self.lock:
            today = self.today()
            if day in self.opened():
                return True
            if today.month != 12 or today.day != day or not 1 <= day <= 24:
                return False
            if self.preview:
                self.practice.add(day)
            else:
                with sqlite3.connect(self.database) as db:
                    db.execute("INSERT OR IGNORE INTO doors VALUES (?)", (day,))
            return True


class Handler(BaseHTTPRequestHandler):
    def send_bytes(self, data, mime, status=200):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def reply(self, obj, status=200):
        self.send_bytes(json.dumps(obj).encode(), "application/json", status)

    def do_GET(self):
        path = unquote(urlsplit(self.path).path)
        calendar = self.server.calendar
        if path == "/state":
            config = json.loads((ROOT / "calendar.json").read_text(encoding="utf8"))
            return self.reply(dict(config=config, date=str(calendar.today()), unlocked=calendar.opened(),
                                   preview=bool(calendar.preview), token=self.server.token))
        if path.startswith("/letter/"):
            day = path[8:]
            if not day.isdecimal() or int(day) not in calendar.opened():
                return self.reply({}, 403)
            note = ROOT / "letters" / f"{int(day):02}.txt"
            return self.reply(dict(text=note.read_text(encoding="utf8") if note.is_file() else ""))
        if path == "/":
            path = "/ui/index.html"
        if not path.startswith(("/ui/", "/photos/", "/stickers/")):
            return self.reply({}, 404)
        base = (ROOT / path.split("/")[1]).resolve()
        file = (ROOT / path.lstrip("/")).resolve()
        if base not in file.parents or not file.is_file():
            return self.reply({}, 404)
        self.send_bytes(file.read_bytes(), mimetypes.guess_type(file.name)[0] or "application/octet-stream")

    def do_POST(self):
        if self.headers.get("X-Calendar-Token") != self.server.token:
            return self.reply({}, 403)
        parts = self.path.split("/")
        if len(parts) != 3 or parts[1] != "unlock" or parts[2] not in map(str, range(1, 25)):
            return self.reply({}, 404)
        ok = self.server.calendar.unlock(int(parts[2]))
        self.reply(dict(ok=ok), 200 if ok else 403)

    def log_message(self, *args):
        pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview", type=int, choices=range(1, 25), metavar="DAY",
                        help="rehearse a December day with temporary progress")
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        server.calendar = Calendar(args.preview)
        server.token = secrets.token_urlsafe()
        address = f"http://127.0.0.1:{server.server_port}/"
        print(f"December Post is open at {address}\nPress Ctrl+C to close.", flush=True)
        threading.Timer(0.4, webbrowser.open, args=(address,)).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
