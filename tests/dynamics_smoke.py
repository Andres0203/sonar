"""B07 production-browser smoke: eight modes, full listening, makeup, diagnostic and offline."""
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
    expect(page.get_by_role('heading',name='Dinámica',exact=True)).to_be_visible()
    expect(page.get_by_role('button',name='¿Hay compresión?')).to_be_disabled()
    nav.get_by_role('button',name='Retos').click();page.get_by_role('checkbox').check()
    for id,title in [('dy1','¿Hay compresión?'),('dy2','Threshold'),('dy3','Ratio'),('dy4','Attack'),('dy5','Release'),('dy6','Gain Reduction'),('dy7','Compresor, limitador o expansor'),('dy8','Makeup Gain')]:
        page.get_by_label('Competencia',exact=True).select_option(id)
        page.get_by_role('button',name='Comenzar evaluación').click()
        expect(page.get_by_role('heading',name=title,exact=True)).to_be_visible()
        confirm=page.get_by_role('button',name='Comprobar respuesta')
        expect(confirm).to_be_disabled()
        if id=='dy1':
            page.get_by_role('button',name='A · Original').click()
            page.get_by_role('button',name='Detener').click()
            expect(page.get_by_text('A pendiente · B pendiente',exact=True)).to_be_visible()
        page.get_by_role('button',name='A · Original').click()
        expect(page.get_by_text('✓ A · B pendiente',exact=True)).to_be_visible(timeout=7000)
        correct=saved(page)['session']['questions'][0]['correctId']
        if id=='dy8':
            page.get_by_label('Ganancia de compensación').select_option(correct)
        b=page.get_by_role('button',name='B · Tu ajuste' if id=='dy8' else 'B · Procesada')
        b.click();expect(page.get_by_text('✓ A · ✓ B',exact=True)).to_be_visible(timeout=7000)
        if id=='dy8':
            page.get_by_label('Ganancia de compensación').select_option('6' if correct=='3' else '3')
            expect(confirm).to_be_disabled()
            page.get_by_label('Ganancia de compensación').select_option(correct)
            b.click();expect(page.get_by_text('✓ A · ✓ B',exact=True)).to_be_visible(timeout=7000)
        else:
            label=({'bypass':'Sin compresión','compressor':'Con compresión'}[correct] if id=='dy1' else
                {'bypass':'Sin proceso','compressor':'Compresor','expander':'Expansor descendente','limiter':'Limitador'}[correct] if id=='dy7' else
                correct+{'dy2':' dBFS','dy3':':1','dy4':' ms','dy5':' ms','dy6':' dB'}[id])
            page.get_by_role('button',name=label,exact=True).click()
        confirm.click();expect(page.get_by_role('heading',name='Respuesta registrada')).to_be_visible()
        assert saved(page)['session']['answers'][0]['correct']
        assert page.locator('.answer.correct,.answer.wrong,.feedback-metrics').count()==0
        if id=='dy8':
            page.wait_for_function('navigator.serviceWorker.controller !== null')
            context.set_offline(True);page.reload(wait_until='load');nav.get_by_role('button',name='Academia').click()
            expect(page.get_by_role('heading',name='Respuesta registrada')).to_be_visible()
            assert saved(page)['session']['answers'][0]['correct']
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            context.set_offline(False)
            break
        page.get_by_role('button',name='← Academia').click()
        page.get_by_role('button',name='Abandonar sesión').click()
        page.get_by_role('button',name='Confirmar abandono').click()
    # Synthetic normal-session fixture, exercises real learning and feedback.
    page.evaluate("""() => new Promise((resolve,reject)=>{const open=indexedDB.open('sonar-academy',1);open.onsuccess=()=>{const db=open.result,tx=db.transaction('progress','readwrite');const ids=['3','6','9','3','6','9','3','6','9'];tx.objectStore('progress').put({version:1,results:[],session:{mode:'lesson',lessonId:'dy8',questions:ids.map(id=>({frequency:800,correctId:id,dynamics:{seed:7,difficulty:0}})),answers:[],index:0,phase:'learn'}},'state');tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)};open.onerror=()=>reject(open.error)})""")
    page.reload(wait_until='load');nav.get_by_role('button',name='Academia').click()
    expect(page.get_by_role('heading',name='Aprende a escuchar la dinámica.')).to_be_visible()
    page.get_by_role('checkbox').check();page.get_by_role('button',name='Comenzar ejercicio').click()
    expect(page.get_by_role('heading',name='Makeup Gain',exact=True)).to_be_visible()
    page.get_by_role('button',name='A · Original').click();expect(page.get_by_text('✓ A · B pendiente',exact=True)).to_be_visible(timeout=7000)
    page.get_by_role('button',name='B · Tu ajuste').click();expect(page.get_by_text('✓ A · ✓ B',exact=True)).to_be_visible(timeout=7000)
    page.get_by_role('button',name='Comprobar respuesta').click()
    expect(page.get_by_role('heading',name='¡Correcto!')).to_be_visible()
    expect(page.get_by_text('Pérdida RMS previa al makeup:',exact=False)).to_be_visible()
    assert not errors,errors
    browser.close()
    print('B07 smoke PASS: eight modes, full listening, makeup invalidation, diagnostic secrecy, offline recovery, learning and GR metrics')
