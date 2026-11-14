#!/usr/bin/env python3
"""
Pocket Option Strategy Terminal - Standalone Web Server
Launches a dedicated local link for the Ichimoku + ADX Scanner & Charting Dashboard.
Usage: python3 server.py
"""

import http.server
import socketserver
import os
import webbrowser
import sys

PORT = 8080
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def do_GET(self):
        # Redirect root to dashboard.html
        if self.path == '/' or self.path == '':
            self.send_response(302)
            self.send_header('Location', '/dashboard.html')
            self.end_headers()
            return
        return super().do_GET()

def start_server():
    socketserver.TCPServer.allow_reuse_address = True
    port = PORT
    for _ in range(10):
        try:
            with socketserver.TCPServer(("", port), Handler) as httpd:
                url = f"http://localhost:{port}/dashboard.html"
                print("=" * 65)
                print(f"  ⚡ POCKET OPTION STRATEGY TERMINAL (SEPARATE LINK)")
                print(f"  Access Dashboard at: {url}")
                print("=" * 65)
                print("  • 24/7 OTC Market Scanner active")
                print("  • Japanese Candlestick Chart (1M) with Ichimoku Cloud (5,10,20)")
                print("  • ADX (7) Sub-Panel (+DI Green vs -DI Red)")
                print("  • Golden Rule Filter (Inside Cloud = NO TRADE)")
                print("  • Live Pocket Option Feed Bridge (BroadcastChannel & WebSocket)")
                print("=" * 65)
                print("Press Ctrl+C to stop the server.\n")

                try:
                    webbrowser.open(url)
                except Exception:
                    pass

                httpd.serve_forever()
                break
        except OSError as e:
            if e.errno == 98: # Address already in use
                port += 1
            else:
                raise e

if __name__ == '__main__':
    start_server()
