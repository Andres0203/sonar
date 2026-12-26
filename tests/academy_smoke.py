"""B02 browser smoke against the production preview on localhost."""
import json, os
from playwright.sync_api import sync_playwright, expect

def saved(page):
    return page.evaluate("""() => new Promise((resolve,reject)=>{const r=indexedDB.open('sonar-academy',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('progress'),g=tx.objectStore('progress').get('state');g.onsuccess=()=>resolve(g.result);g.onerror=()=>reject(g.error);tx.oncomplete=()=>db.close();};})""")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    context=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce',accept_downloads=True)
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:4173/')
    page.get_by_role('navigation').get_by_role('button',name='Academia').click()
    expect(page.get_by_role('heading',name='Academia',exact=True)).to_be_visible()
    expect(page.get_by_role('button',name='Tres regiones')).to_be_disabled()
    page.get_by_role('button',name='Graves y agudos').click()
    expect(page.get_by_role('heading',name='Aprende a escucharlas.')).to_be_visible()
    expect(page.get_by_role('button',name='Comenzar ejercicio')).to_be_disabled()
    page.get_by_role('checkbox').check()
    page.get_by_role('button',name='Comenzar ejercicio').click()
    expect(page.get_by_role('heading',name='¿A qué región pertenece?')).to_be_visible()
    expect(page.get_by_role('button',name='Comprobar respuesta')).to_be_disabled()
    # Stopping an incomplete example must not enable answers.
    page.get_by_role('button',name='Escuchar tono').click()
    page.get_by_role('button',name='Detener').click()
    expect(page.get_by_role('button',name='Graves',exact=True)).to_be_disabled()
    def answer(i):
        s=saved(page)['session']
        expected=s['questions'][s['index']]['correctId']
        # Deliberately miss the first question; the 7/8 threshold should still pass.
        if i==0: expected='high' if expected=='low' else 'low'
        page.get_by_role('button',name='Escuchar tono').click()
        expect(page.get_by_text('Escucha completada',exact=True)).to_be_visible(timeout=5000)
        page.get_by_role('button',name='Graves' if expected=='low' else 'Agudos',exact=True).click()
        page.get_by_role('button',name='Comprobar respuesta').click()
        expect(page.get_by_role('heading',name='Vamos a afinarlo.' if i==0 else '¡Correcto!')).to_be_visible()
    answer(0)
    expect(page.get_by_text('Disponible sin conexión')).to_be_visible()
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    context.set_offline(True)
    page.reload(wait_until='load')
    page.get_by_role('navigation').get_by_role('button',name='Academia').click()
    expect(page.get_by_role('heading',name='Vamos a afinarlo.')).to_be_visible()
    assert saved(page)['session']['index']==0
    assert len(saved(page)['session']['answers'])==1
    page.get_by_role('checkbox').check()
    page.get_by_role('button',name='Siguiente',exact=True).click()
    for i in range(1,8):
        answer(i)
        page.get_by_role('button',name='Siguiente' if i<7 else 'Ver resultado',exact=True).click()
    expect(page.get_by_role('heading',name='¡Lección superada!')).to_be_visible()
    expect(page.get_by_role('button',name='Tres regiones')).to_be_enabled()
    assert saved(page)['results'][0]['score']==7
    assert saved(page)['session'] is None
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    # Backup bytes from IndexedDB round-trip through the actual download.
    with page.expect_download() as download:
        page.get_by_role('button',name='Exportar progreso').click()
    file=download.value.path()
    assert json.loads(file.read_text())==saved(page)
    page.reload(wait_until='load')
    page.get_by_role('navigation').get_by_role('button',name='Academia').click()
    expect(page.get_by_role('button',name='Tres regiones')).to_be_enabled()
    page.get_by_label('Importar copia de progreso').set_input_files(str(file))
    expect(page.get_by_role('button',name='Reemplazar con la copia')).to_be_visible()
    page.get_by_role('button',name='Reemplazar con la copia').click()
    expect(page.get_by_role('button',name='Tres regiones')).to_be_enabled()
    assert saved(page)['results'][0]['score']==7
    assert not errors, errors
    browser.close()
    print('Academy smoke PASS: locked units, required full listening, deliberate error, feedback, offline recovery, 7/8 mastery, unlock, download/import, no page errors')
