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
