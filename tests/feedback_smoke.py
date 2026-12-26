"""B06 production-browser smoke: four modes, listening gate, correction grading, offline."""
import os
from playwright.sync_api import sync_playwright,expect
def saved(page):
    return page.evaluate("""() => new Promise((resolve,reject)=>{const r=indexedDB.open('sonar-academy',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('progress'),g=tx.objectStore('progress').get('state');g.onsuccess=()=>resolve(g.result);g.onerror=()=>reject(g.error);tx.oncomplete=()=>db.close();};})""")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    context=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce')
    page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:4173/')
    nav=page.get_by_role('navigation')
    nav.get_by_role('button',name='Academia').click()
    expect(page.get_by_role('heading',name='Feedback Hunter',exact=True)).to_be_visible()
    expect(page.get_by_role('button',name='¿Hay feedback?')).to_be_disabled()
    nav.get_by_role('button',name='Retos').click()
    page.get_by_role('checkbox').check()
    for id,title in [('fb1','¿Hay feedback?'),('fb2','Feedback Hunt'),('fb3','Corrección de feedback'),('fb4','Feedback múltiple')]:
        page.get_by_label('Competencia',exact=True).select_option(id)
        page.get_by_role('button',name='Comenzar evaluación').click()
        expect(page.get_by_role('heading',name=title,exact=True)).to_be_visible()
        confirm=page.get_by_role('button',name='Comprobar respuesta')
        expect(confirm).to_be_disabled()
        correction=id in ('fb3','fb4')
        if id=='fb1':
            page.get_by_role('button',name='A · Limpio').click()
            page.get_by_role('button',name='Detener').click()
            expect(page.get_by_text('A pendiente · B pendiente',exact=True)).to_be_visible()
        page.get_by_role('button',name='A · Sin corregir' if correction else 'A · Limpio').click()
        expect(page.get_by_text('✓ A · B pendiente',exact=True)).to_be_visible(timeout=5000)
        expect(confirm).to_be_disabled()
        correct=saved(page)['session']['questions'][0]['correctId']
        if correction:
            for i,f in enumerate(correct.split('+'),1):
                page.get_by_label(f'Frecuencia banda {i}',exact=True).select_option(f)
                page.get_by_label(f'Atenuación banda {i}',exact=True).select_option('-9')
                page.get_by_label(f'Q banda {i}',exact=True).select_option('6')
        b=page.get_by_role('button',name='B · Tu corrección' if correction else 'B · Simulación')
        b.click();expect(page.get_by_text('✓ A · ✓ B',exact=True)).to_be_visible(timeout=5000)
        if correction:
            page.get_by_label('Atenuación banda 1',exact=True).select_option('-3')
            expect(confirm).to_be_disabled()
            page.get_by_label('Atenuación banda 1',exact=True).select_option('-9')
            b.click();expect(page.get_by_text('✓ A · ✓ B',exact=True)).to_be_visible(timeout=5000)
        else:
            page.get_by_role('button',name=('Sin feedback' if correct=='clean' else 'Con feedback') if id=='fb1' else correct+' Hz',exact=True).click()
        confirm.click()
        expect(page.get_by_role('heading',name='Respuesta registrada')).to_be_visible()
        assert saved(page)['session']['answers'][0]['correct']
        assert page.locator('.answer.correct,.answer.wrong,.feedback-metrics').count()==0
        if id=='fb4':
            page.wait_for_function('navigator.serviceWorker.controller !== null')
            context.set_offline(True);page.reload(wait_until='load')
            nav.get_by_role('button',name='Academia').click()
            expect(page.get_by_role('heading',name='Respuesta registrada')).to_be_visible()
            assert saved(page)['session']['answers'][0]['correct']
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            context.set_offline(False)
            break
        page.get_by_role('button',name='← Academia').click()
        page.get_by_role('button',name='Abandonar sesión').click()
        page.get_by_role('button',name='Confirmar abandono').click()
    # Restore synthetic learning fixture: realistic valid session and normal feedback metrics.
    page.evaluate("""() => new Promise((resolve,reject)=>{const open=indexedDB.open('sonar-academy',1);open.onsuccess=()=>{const db=open.result,tx=db.transaction('progress','readwrite');const ids=[125,250,500,630,800,1000,1250,1600,2000,2500,3150,4000,5000,6300,8000,125,250,500,630,800];tx.objectStore('progress').put({version:1,results:[],session:{mode:'lesson',lessonId:'fb3',questions:ids.map(f=>({frequency:800,correctId:String(f),feedback:{seed:7,difficulty:0}})),answers:[],index:0,phase:'learn'}},'state');tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)};open.onerror=()=>reject(open.error)})""")
    page.reload(wait_until='load');nav.get_by_role('button',name='Academia').click()
    expect(page.get_by_role('heading',name='Aprende a identificar el feedback.')).to_be_visible()
    page.get_by_role('checkbox').check();page.get_by_role('button',name='Comenzar ejercicio').click()
    page.get_by_role('button',name='A · Sin corregir').click()
    expect(page.get_by_text('✓ A · B pendiente',exact=True)).to_be_visible(timeout=5000)
    page.get_by_label('Frecuencia banda 1',exact=True).select_option('125')
    page.get_by_label('Atenuación banda 1',exact=True).select_option('-9')
    page.get_by_role('button',name='B · Tu corrección').click()
    expect(page.get_by_text('✓ A · ✓ B',exact=True)).to_be_visible(timeout=5000)
    page.get_by_role('button',name='Comprobar respuesta').click()
    expect(page.get_by_role('heading',name='¡Correcto!')).to_be_visible()
    expect(page.get_by_text('Recorte vecino máximo:',exact=False)).to_be_visible()
    assert not errors,errors
    browser.close()
    print('B06 smoke PASS: four modes, A/B gate, single/multiple cuts, diagnostic secrecy, offline recovery, learning and correction metrics')
