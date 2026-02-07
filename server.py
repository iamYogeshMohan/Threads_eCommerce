import http.server
import socketserver
import urllib.request
import urllib.error
import urllib.parse
import json
import sys

PORT = 8000
API_BASE = "http://xianze.tech/api/buildathon/data/"

class ProxyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith("/api/"):
            self.proxy_api()
        else:
            super().do_GET()

    def proxy_api(self):
        # Extract endpoint from path (e.g., /api/buildathon/data/products -> products)
        # We need to map /api/buildathon/data/X to http://xianze.tech/api/buildathon/data/X
        
        # Actually, let's keep it simple. Frontend asks for /api/products, we fetch real URL.
        # But wait, script.js was using full URLs. I will change script.js to use relative paths.
        
        # Let's say frontend requests: /api/proxy?endpoint=products
        # Or more clean: /api/products -> http://xianze.tech/api/buildathon/data/products
        
        endpoint = self.path.replace("/api/", "")
        target_url = API_BASE + endpoint
        
        print(f"Proxying: {self.path} -> {target_url}")
        
        try:
            with urllib.request.urlopen(target_url) as response:
                self.send_response(response.status)
                
                # Forward headers (filter some out)
                for header, value in response.getheaders():
                    if header.lower() not in ['content-encoding', 'content-length', 'transfer-encoding']:
                        self.send_header(header, value)
                
                # Add CORS headers (just in case)
                self.send_header('Access-Control-Allow-Origin', '*')
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                
                self.wfile.write(response.read())
                
        except urllib.error.HTTPError as e:
            self.send_response(e.code)
            self.end_headers()
            self.wfile.write(e.read())
        except Exception as e:
            self.send_response(500)
            self.end_headers()
            self.wfile.write(str(e).encode())

if __name__ == "__main__":
    Handler = ProxyHTTPRequestHandler
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        print(f"Threads Server running at http://localhost:{PORT}")
        print(f"Proxying /api/* requests to {API_BASE}*")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server...")
            httpd.server_close()
