"""B05 real browser integration: all modes, listening gate, diagnostic, EQ Match, offline."""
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
    expect(page.get_by_role('heading',name='Ecualización',exact=True)).to_be_visible()
    expect(page.get_by_role('button',name='Frequency Hunt')).to_be_disabled()
    nav.get_by_role('button',name='Retos').click()
    page.get_by_role('checkbox').check()
    for id,title in [('eq1','Frequency Hunt'),('eq2','Boost or Cut'),('eq3','Gain Match'),('eq4','Q Factor'),('eq5','Filter Recognition'),('eq6','EQ Match')]:
        page.get_by_label('Competencia',exact=True).select_option(id)
        page.get_by_role('button',name='Comenzar evaluación').click()
        expect(page.get_by_role('heading',name=title,exact=True)).to_be_visible()
        confirm=page.get_by_role('button',name='Comprobar respuesta')
        expect(confirm).to_be_disabled()
        if id=='eq1':
            page.get_by_role('button',name='A · Original').click()
            page.get_by_role('button',name='Detener').click()
            expect(page.get_by_text('A pendiente · B pendiente',exact=True)).to_be_visible()
        page.get_by_role('button',name='A · Referencia' if id=='eq6' else 'A · Original').click()
        expect(page.get_by_text('✓ A · B pendiente',exact=True)).to_be_visible(timeout=5000)
        expect(confirm).to_be_disabled()
        if id=='eq6':
            f,g,q=saved(page)['session']['questions'][0]['correctId'].split(':')
            page.get_by_label('Frecuencia',exact=True).select_option(f)
            page.get_by_label('Ganancia',exact=True).select_option(g)
            page.get_by_label('Factor Q',exact=True).select_option(q)
        page.get_by_role('button',name='B · Tu ajuste' if id=='eq6' else 'B · Procesada').click()
        expect(page.get_by_text('✓ A · ✓ B',exact=True)).to_be_visible(timeout=5000)
        if id!='eq6':
            page.locator('.eq-quiz .answer').first.click()
        else:
            # Changing a candidate invalidates listening; the new candidate must play.
            page.get_by_label('Ganancia',exact=True).select_option('6' if g=='-6' else '-6')
            expect(confirm).to_be_disabled()
            page.get_by_label('Ganancia',exact=True).select_option(g)
            page.get_by_role('button',name='B · Tu ajuste').click()
            expect(page.get_by_text('✓ A · ✓ B',exact=True)).to_be_visible(timeout=5000)
        confirm.click()
        expect(page.get_by_role('heading',name='Respuesta registrada')).to_be_visible()
        assert page.locator('.answer.correct,.answer.wrong').count()==0
        if id=='eq6':
            assert saved(page)['session']['answers'][0]['correct']
            page.wait_for_function('navigator.serviceWorker.controller !== null')
            context.set_offline(True)
            page.reload(wait_until='load')
            nav.get_by_role('button',name='Academia').click()
            expect(page.get_by_role('heading',name='Respuesta registrada')).to_be_visible()
            assert saved(page)['session']['answers'][0]['correct']
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            break
        page.get_by_role('button',name='← Academia').click()
        page.get_by_role('button',name='Abandonar sesión').click()
        page.get_by_role('button',name='Confirmar abandono').click()
    assert not errors,errors
    browser.close()
    print('B05 smoke PASS: six modes, full A/B gate, stop, EQ Match controls, no diagnostic cues, offline recovery')
