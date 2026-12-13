import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import webbrowser


BRAILLE_LETTERS = {
    "a": "1", "b": "12", "c": "14", "d": "145", "e": "15",
    "f": "124", "g": "1245", "h": "125", "i": "24", "j": "245",
    "k": "13", "l": "123", "m": "134", "n": "1345", "o": "135",
    "p": "1234", "q": "12345", "r": "1235", "s": "234", "t": "2345",
    "u": "136", "v": "1236", "w": "2456", "x": "1346", "y": "13456",
    "z": "1356",
}


class BrailleRequestHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path != "/api/letters":
            return super().do_GET()

        payload = json.dumps(BRAILLE_LETTERS).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


def main():
    directory = Path(__file__).resolve().parent
    handler = partial(BrailleRequestHandler, directory=str(directory))

    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        url = "http://127.0.0.1:{}/index.html".format(server.server_port)
        print("Braille learning app: {}".format(url))
        if not webbrowser.open(url):
            print("Open this address in your browser: {}".format(url))

        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nBraille learning app stopped.")


if __name__ == "__main__":
    main()
