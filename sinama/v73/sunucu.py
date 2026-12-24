# Test sunucusu: metin türleri UTF-8 ile sunulur (yayın platformu gibi). python3 sunucu.py PORT (çalışma klasörü kök)
import http.server, sys
H = http.server.SimpleHTTPRequestHandler
H.extensions_map = dict(H.extensions_map, **{".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
                                              ".json": "application/json; charset=utf-8", ".csv": "text/csv; charset=utf-8", ".md": "text/markdown; charset=utf-8", ".txt": "text/plain; charset=utf-8"})
H.log_message = lambda *a: None
http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), H).serve_forever()
