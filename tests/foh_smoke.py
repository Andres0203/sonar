"""Production browser: six scenario families and actual correction, monitoring, persistence."""
import os
from browser_support import launch, release_origin
from playwright.sync_api import sync_playwright,expect
def saved(page):
    return page.evaluate("""() => new Promise((resolve,reject)=>{const r=indexedDB.open('sonar-academy',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('progress'),g=tx.objectStore('progress').get('state');g.onsuccess=()=>resolve(g.result);g.onerror=()=>reject(g.error);tx.oncomplete=()=>db.close();};})""")
labels={'eq':'Coloración de EQ','feedback':'Resonancia tonal','dynamics':'Compresión excesiva','delay':'Exceso de delay','polarity':'Polaridad invertida','combined':'Coloración + delay'}
with release_origin() as origin, sync_playwright() as p:
    browser=launch(p)
    context=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce')
    page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin.url)
    nav=page.get_by_role('navigation')
    nav.get_by_role('button',name='Academia').click()
    expect(page.get_by_role('heading',name='Simulación FOH',exact=True)).to_be_visible()
    expect(page.get_by_role('button',name='Simulador FOH')).to_be_disabled()
    nav.get_by_role('button',name='Retos').click();page.get_by_role('checkbox').check()
    page.get_by_label('Competencia',exact=True).select_option('foh1')
    page.get_by_role('button',name='Comenzar evaluación').click()
    seen=set()
    for i in range(6):
        expect(page.get_by_role('heading',name='Simulador FOH',exact=True)).to_be_visible()
        q=saved(page)['session']['questions'][i];fault=q['correctId'];seed=q['foh']['seed'];seen.add(fault)
        confirm=page.get_by_role('button',name='Evaluar corrección');expect(confirm).to_be_disabled()
        if fault=='polarity':page.get_by_label('Monitor de escucha').select_option('mono')
        page.get_by_role('button',name='A · Problema').click()
        expect(page.get_by_text('✓ A · B pendiente',exact=True)).to_be_visible(timeout=12000)
        page.get_by_role('button',name=labels[fault],exact=True).click()
        if i==0:
            page.get_by_role('button',name='B · Tu corrección').click()
            expect(page.get_by_text('✓ A · ✓ B',exact=True)).to_be_visible(timeout=12000)
            expect(confirm).to_be_enabled()
            page.get_by_label('Ganancia EQ').select_option('-3')
            expect(confirm).to_be_disabled()
            page.get_by_label('Ganancia EQ').select_option('0')
        if fault in ('eq','feedback','combined'):
            page.get_by_label('Frecuencia EQ').select_option(str(([800,1250,2500,4000] if fault=='feedback' else [250,500,1000,2000])[seed%4]))
            page.get_by_label('Ganancia EQ').select_option('-12' if fault=='feedback' else '-9')
            page.get_by_label('Factor Q').select_option('12' if fault=='feedback' else '0.7')
        if fault=='dynamics':page.get_by_label('Ratio de compresión').select_option('2')
        if fault in ('delay','combined'):page.get_by_label('Envío de delay').select_option('0')
        if fault=='polarity':page.get_by_label('Polaridad canal R').select_option('flip')
        page.get_by_role('button',name='B · Tu corrección').click()
        expect(page.get_by_text('✓ A · ✓ B',exact=True)).to_be_visible(timeout=12000)
        confirm.click();expect(page.get_by_role('heading',name='Respuesta registrada')).to_be_visible()
        assert saved(page)['session']['answers'][i]['correct']
        assert page.locator('.answer.correct,.answer.wrong,.feedback-metrics').count()==0
        if i<5:page.get_by_role('button',name='Siguiente').click()
    assert seen==set(labels)
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    origin.offline();page.reload(wait_until='load');nav.get_by_role('button',name='Academia').click()
    expect(page.get_by_role('heading',name='Respuesta registrada')).to_be_visible()
    assert saved(page)['session']['answers'][5]['correct']
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    origin.online()
    page.evaluate("""() => new Promise((resolve,reject)=>{const open=indexedDB.open('sonar-academy',1);open.onsuccess=()=>{const db=open.result,tx=db.transaction('progress','readwrite');const ids=['eq','feedback','dynamics','delay','polarity','combined','eq','feedback','dynamics','delay','polarity','combined'];tx.objectStore('progress').put({version:1,results:[],session:{mode:'lesson',lessonId:'foh1',questions:ids.map(id=>({frequency:800,correctId:id,foh:{seed:1,difficulty:0}})),answers:[],index:0,phase:'learn'}},'state');tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)};open.onerror=()=>reject(open.error)})""")
    page.reload(wait_until='load');nav.get_by_role('button',name='Academia').click()
    expect(page.get_by_role('heading',name='Entrena tu criterio FOH.')).to_be_visible()
    page.get_by_role('checkbox').check();page.get_by_role('button',name='Comenzar ejercicio').click()
    expect(page.get_by_role('heading',name='Simulador FOH',exact=True)).to_be_visible()
    page.get_by_role('button',name='A · Problema').click();expect(page.get_by_text('✓ A · B pendiente',exact=True)).to_be_visible(timeout=12000)
    page.get_by_role('button',name='Coloración de EQ',exact=True).click()
    page.get_by_label('Frecuencia EQ').select_option('500')
    page.get_by_label('Ganancia EQ').select_option('-9')
    page.get_by_label('Factor Q').select_option('0.7')
    page.get_by_role('button',name='B · Tu corrección').click();expect(page.get_by_text('✓ A · ✓ B',exact=True)).to_be_visible(timeout=12000)
    page.get_by_role('button',name='Evaluar corrección').click()
    expect(page.get_by_role('heading',name='¡Corrección conseguida!')).to_be_visible()
    expect(page.get_by_text('Error residual:',exact=False)).to_be_visible()
    assert not errors,errors
    browser.close()
    print('B10 smoke PASS: six families, real correction controls, monitoring, re-listening gate, diagnosis secrecy, offline recovery and learning metrics')
