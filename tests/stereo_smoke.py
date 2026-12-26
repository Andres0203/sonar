"""B09 production-browser smoke. Set STEREO_GROUP=0/1/2 for three independent shards."""
import os
from playwright.sync_api import sync_playwright,expect
def saved(page):
    return page.evaluate("""() => new Promise((resolve,reject)=>{const r=indexedDB.open('sonar-academy',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('progress'),g=tx.objectStore('progress').get('state');g.onsuccess=()=>resolve(g.result);g.onerror=()=>reject(g.error);tx.oncomplete=()=>db.close();};})""")
modes=[('st1','Panorama'),('st2','Ancho estéreo'),('st3','Polaridad relativa'),('st4','Filtro de peine'),('st5','Compatibilidad mono'),('st6','Tipo de distorsión'),('st7','Intensidad de saturación')]
labels=[{'left':'Izquierda','center':'Centro','right':'Derecha'},{'narrow':'Estrecho','medium':'Medio','wide':'Amplio'},{'normal':'Normal','inverted':'Invertida'},{'none':'Sin retardo','1':'1 ms','3':'3 ms'},{'compatible':'Pérdida mínima','partial':'Pérdida parcial','severe':'Pérdida fuerte'},{'clean':'Limpia','soft':'Saturación suave','hard':'Recorte duro'},{'low':'Baja','medium':'Media','high':'Alta'}]
group=os.getenv('STEREO_GROUP','all')
if group!='all':modes=modes[int(group)*3:int(group)*3+3]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    context=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce')
    page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:4173/')
    nav=page.get_by_role('navigation')
    nav.get_by_role('button',name='Academia').click()
    expect(page.get_by_role('heading',name='Estéreo, fase y saturación',exact=True)).to_be_visible()
    expect(page.get_by_role('button',name='Panorama')).to_be_disabled()
    nav.get_by_role('button',name='Retos').click();page.get_by_role('checkbox').check()
    for id,title in modes:
        page.get_by_label('Competencia',exact=True).select_option(id)
        page.get_by_role('button',name='Comenzar evaluación').click()
        expect(page.get_by_role('heading',name=title,exact=True)).to_be_visible()
        confirm=page.get_by_role('button',name='Comprobar respuesta')
        expect(confirm).to_be_disabled()
        if id=='st1':
            page.get_by_role('button',name='A · Estéreo' if id=='st5' else 'A · Referencia').click()
            page.get_by_role('button',name='Detener').click()
            expect(page.get_by_text('A pendiente · B pendiente',exact=True)).to_be_visible()
        page.get_by_role('button',name='A · Estéreo' if id=='st5' else 'A · Referencia').click()
        expect(page.get_by_text('✓ A · B pendiente',exact=True)).to_be_visible(timeout=10000)
        correct=saved(page)['session']['questions'][0]['correctId']
        page.get_by_role('button',name='B · Suma mono' if id=='st5' else 'B · Prueba').click()
        expect(page.get_by_text('✓ A · ✓ B',exact=True)).to_be_visible(timeout=10000)
        label=labels[int(id[2:])-1][correct]
        page.get_by_role('button',name=label,exact=True).click()
        confirm.click();expect(page.get_by_role('heading',name='Respuesta registrada')).to_be_visible()
        assert saved(page)['session']['answers'][0]['correct']
        assert page.locator('.answer.correct,.answer.wrong,.feedback-metrics').count()==0
        if id=='st7':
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
    if group in ('2','all'):
        page.evaluate("""() => new Promise((resolve,reject)=>{const open=indexedDB.open('sonar-academy',1);open.onsuccess=()=>{const db=open.result,tx=db.transaction('progress','readwrite');const ids=['left','center','right','left','center','right','left','center','right'];tx.objectStore('progress').put({version:1,results:[],session:{mode:'lesson',lessonId:'st1',questions:ids.map(id=>({frequency:800,correctId:id,stereo:{seed:7,difficulty:0}})),answers:[],index:0,phase:'learn'}},'state');tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)};open.onerror=()=>reject(open.error)})""")
        page.reload(wait_until='load');nav.get_by_role('button',name='Academia').click()
        expect(page.get_by_role('heading',name='Aprende a escuchar estéreo y saturación.')).to_be_visible()
        page.get_by_role('checkbox').check();page.get_by_role('button',name='Comenzar ejercicio').click()
        expect(page.get_by_role('heading',name='Panorama',exact=True)).to_be_visible()
        page.get_by_role('button',name='A · Referencia').click();expect(page.get_by_text('✓ A · B pendiente',exact=True)).to_be_visible(timeout=10000)
        page.get_by_role('button',name='B · Prueba').click();expect(page.get_by_text('✓ A · ✓ B',exact=True)).to_be_visible(timeout=10000)
        page.get_by_role('button',name='Izquierda',exact=True).click();page.get_by_role('button',name='Comprobar respuesta').click()
        expect(page.get_by_role('heading',name='¡Correcto!')).to_be_visible()
    assert not errors,errors
    browser.close()
    print('B09 smoke PASS group '+group+': modes '+','.join(i for i,t in modes)+'; listening gate, diagnostic, plus group 2 offline and learning')
