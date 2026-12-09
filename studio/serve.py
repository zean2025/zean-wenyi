#!/usr/bin/env python3
"""Serve only the public studio front end.

The backend (zsxq-sync), its token data, README and launcher live under the
same directory for local development. A plain `python -m http.server` would
expose all of them, including `zsxq-sync/data/token.json`. This server exposes
only index.html and root-level .js / .css / .png assets, binds to localhost,
and returns 404 for everything else.
"""

import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
PUBLIC_SUFFIXES = {".js", ".css", ".png"}


class StudioHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def _is_public(self):
        rel = urlsplit(self.path).path.lstrip("/")
        if ".." in rel or "\\" in rel:
            return False
        if rel in ("", "index.html"):
            return True
        return "/" not in rel and Path(rel).suffix.lower() in PUBLIC_SUFFIXES

    def _reject_private(self):
        self.send_error(404)
        return False

    def do_GET(self):
        if not self._is_public():
            self._reject_private()
            return
        super().do_GET()

    def do_HEAD(self):
        if not self._is_public():
            self._reject_private()
            return
        super().do_HEAD()

    def list_directory(self, path):
        self.send_error(404)
        return None


def main():
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "8123"))
    server = ThreadingHTTPServer((host, port), StudioHandler)
    print(f"[studio] serving public front end on http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
