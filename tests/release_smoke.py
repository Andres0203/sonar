"""B11: release candidate install assets, async validation, offline, stale windows and reflow."""
import json
from pathlib import Path
from browser_support import launch, release_origin
from playwright.sync_api import sync_playwright, expect

def saved(page):
    return page.evaluate("""() => new Promise((resolve,reject)=>{const r=indexedDB.open('sonar-academy',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('progress'),g=tx.objectStore('progress').get('state');g.onsuccess=()=>resolve(g.result);g.onerror=()=>reject(g.error);tx.oncomplete=()=>db.close();};})""")

with release_origin() as origin, sync_playwright() as p:
    browser=launch(p);ctx=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce')
    errors=[]
    # init script must execute immediately, not merely evaluate an arrow.
    ctx.add_init_script("""window.workerCount=0; {const W=window.Worker;if(W)window.Worker=class extends W{constructor(...a){super(...a);window.workerCount++}};}""")
    page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin.url);expect(page.get_by_text('Sonar · '+json.loads((Path(__file__).resolve().parents[1]/'package.json').read_text())['version'],exact=True)).to_be_visible()
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    assets=page.evaluate("""async()=>{const keys=await caches.keys();const cache=await caches.open(keys.find(k=>k.startsWith('sonar:')));return (await cache.keys()).map(r=>new URL(r.url).pathname)}""")
    assert all(any(name+'-' in a for a in assets) for name in ['sasha','nieve','drums','bass','guitar','piano','electric','voice-m','voice-f']),assets
    for s in ['icon-180.png','icon-192.png','icon-512.png','manifest.webmanifest','index.html']:assert any(a.endswith(s) for a in assets),assets
    assert any('validation.worker-' in a for a in assets)
    assert page.evaluate('window.workerCount')>=1
    nav=page.get_by_role('navigation')
    nav.get_by_role('button',name='Academia').click();expect(page.get_by_role('button',name='Graves y agudos')).to_be_enabled()
    second=ctx.new_page();second.on('pageerror',lambda e:errors.append(str(e)));second.goto(origin.url);second.get_by_role('navigation').get_by_role('button',name='Academia').click();expect(second.get_by_role('button',name='Graves y agudos')).to_be_enabled()
    page.get_by_role('button',name='Graves y agudos').click();expect(page.get_by_role('heading',name='Aprende a escucharlas.')).to_be_visible()
    second.get_by_role('button',name='Graves y agudos').click();expect(second.get_by_role('alert').filter(has_text='otra ventana')).to_be_visible(timeout=10000)
    assert saved(page)['session']['lessonId']=='r1';second.close()
    page.wait_for_function('navigator.serviceWorker.controller !== null');origin.offline();page.reload(wait_until='load');nav.get_by_role('button',name='Academia').click()
    expect(page.get_by_role('heading',name='Aprende a escucharlas.')).to_be_visible(timeout=15000)
    assert page.evaluate('window.workerCount')>=1
    page.get_by_role('checkbox').check();page.get_by_role('button',name='Comenzar ejercicio').click()
    expect(page.get_by_role('progressbar',name='Respuestas completadas')).to_have_attribute('aria-valuemax','8')
    page.get_by_role('button',name='Escuchar tono').click()
    expect(page.get_by_role('button',name='Graves',exact=True)).to_be_enabled(timeout=10000)
    origin.online()
    page.get_by_role('button',name='← Academia').click();expect(page.get_by_role('button',name='Abandonar sesión')).to_be_visible()
    old=saved(page)
    invalid={'version':1,'results':[{'lessonId':'r1','score':8,'total':8,'finishedAt':'2026-12-26T12:00:00.000Z','mode':['lesson']}],'session':None}
    page.get_by_label('Importar copia de progreso').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':json.dumps(invalid).encode()})
    expect(page.get_by_role('alert').filter(has_text='modo no válido')).to_be_visible(timeout=10000)
    assert saved(page)==old
    for width in [320,390,768,1280]:
      page.set_viewport_size({'width':width,'height':844})
      for theme in ['Claro','Oscuro']:
        nav.get_by_role('button',name='Perfil').click();page.get_by_role('button',name=theme,exact=True).click()
        for view in ['Inicio','Laboratorio','Academia','Retos','Perfil']:
          nav.get_by_role('button',name=view,exact=True).click()
          assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,theme,view)
          assert page.evaluate("Array.from(document.querySelectorAll('nav button')).every(b=>b.getBoundingClientRect().height>=44)")
    # A corrupted local snapshot can be replaced only after explicit confirmation, with a validated backup.
    page.evaluate("""() => new Promise((resolve,reject)=>{const r=indexedDB.open('sonar-academy',1);r.onsuccess=()=>{const db=r.result,tx=db.transaction('progress','readwrite');tx.objectStore('progress').put({version:999,results:[],session:null},'state');tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)};r.onerror=()=>reject(r.error)})""")
    page.reload(wait_until='load');nav.get_by_role('button',name='Academia').click()
    expect(page.get_by_role('alert').filter(has_text='incompatible')).to_be_visible(timeout=15000)
    page.get_by_label('Importar copia de progreso').set_input_files({'name':'valid.json','mimeType':'application/json','buffer':json.dumps(old).encode()})
    expect(page.get_by_role('button',name='Confirmar recuperación')).to_be_enabled(timeout=15000)
    assert saved(page)['version']==999
    page.get_by_role('button',name='Confirmar recuperación').click()
    expect(page.get_by_role('heading',name='¿A qué región pertenece?')).to_be_visible(timeout=15000)
    assert saved(page)==old
    assert not errors,errors
    browser.close()
    print('B11 PASS: offline worker/icons, stale-write rejection, invalid backup, corrupted-snapshot recovery, audio resume, progress semantics, 40 responsive theme/view combinations')
