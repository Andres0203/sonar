import os

def launch(playwright):
    name=os.getenv('SONAR_BROWSER','chromium')
    if name=='webkit':
        return playwright.webkit.launch()
    if name!='chromium':
        raise ValueError('Unsupported browser '+name)
    path=os.getenv('CHROMIUM_PATH')
    return playwright.chromium.launch(**({'executable_path':path} if path else {}),args=['--no-sandbox'])

def url():
    return os.getenv('SONAR_URL','http://127.0.0.1:4173/')

# Playwright's WebKit offline emulation can fail navigations before the service
# worker receives them. For release gates, make the origin genuinely unreachable
# instead. No browser routing or HTTP cache can supply the precached shell.
from contextlib import contextmanager
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from socket import create_connection

class NoStoreHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def log_message(self, *_):
        pass

class ReleaseOrigin:
    def __init__(self):
        self.port=0
        self.server=None
        self.online()
    @property
    def url(self):
        return f'http://127.0.0.1:{self.port}/'
    def online(self):
        if self.server is not None:
            return
        directory=Path(__file__).resolve().parents[1]/'dist'
        assert (directory/'index.html').is_file(), 'Build dist first'
        self.server=ThreadingHTTPServer(('127.0.0.1',self.port),partial(NoStoreHandler,directory=str(directory)))
        self.port=self.server.server_port
        self.thread=Thread(target=self.server.serve_forever,daemon=True)
        self.thread.start()
    def offline(self):
        if self.server is not None:
            self.server.shutdown()
            self.server.server_close()
            self.thread.join()
            self.server=None
        try:
            with create_connection(('127.0.0.1',self.port),timeout=1):
                raise AssertionError('Origin unexpectedly reachable')
        except ConnectionRefusedError:
            pass

@contextmanager
def release_origin():
    origin=ReleaseOrigin()
    try:
        yield origin
    finally:
        origin.offline()
