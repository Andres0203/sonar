"""1.1: real UI purchases, missions, persistence, offline and post-master audio."""
from browser_support import launch,release_origin
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
with release_origin() as origin,sync_playwright() as p:
    browser=launch(p);page=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("""(() => {
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(destination,...args){
        const result=connect.call(this,destination,...args);
        if(this instanceof GainNode && destination===this.context.destination){
          const analyser=this.context.createAnalyser(); analyser.fftSize=2048;
          connect.call(this,analyser); window.probe={ctx:this.context,analyser};
        }return result;
      };
    })()""")
    page.goto(origin.url)
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    page.evaluate("""() => new Promise((resolve,reject)=>{const r=indexedDB.open('sonar-academy',1);r.onsuccess=()=>{const db=r.result,t=db.transaction('progress','readwrite'),now=new Date(),day=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');t.objectStore('progress').put({version:1,results:Array.from({length:12},()=>({lessonId:'r1',score:8,total:8,finishedAt:now.toISOString(),day,mode:'lesson'})),session:null},'state');t.oncomplete=()=>{db.close();resolve()};t.onerror=()=>reject(t.error)};r.onerror=()=>reject(r.error)})""")
    def nav(name):page.get_by_role('navigation').get_by_role('button',name=name,exact=True).click()
    nav('Perfil');w=page.locator('.wardrobe');expect(w.locator('.coin-balance')).to_have_text('● 125 monedas')
    item=w.locator('.shop-item').filter(has_text='Pañuelo coral')
    item.get_by_role('button',name='Probar').click()
    expect(w.locator('.sasha .wear-bandana')).to_have_count(1)
    expect(w.locator('.coin-balance')).to_have_text('● 125 monedas')
    item.get_by_role('button',name='Comprar · 15').click()
    expect(w.locator('.coin-balance')).to_have_text('● 110 monedas')
    item.get_by_role('button',name='Quitar').click()
    expect(w.locator('.sasha .wear-bandana')).to_have_count(0)
    item.get_by_role('button',name='Equipar').click()
    expect(w.locator('.sasha .wear-bandana')).to_have_count(1)
    w.get_by_role('button',name='Nieve',exact=True).click();expect(w.locator('.nieve .wear-bandana')).to_have_count(0)
    item.get_by_role('button',name='Comprar · 15').click()
    expect(w.locator('.coin-balance')).to_have_text('● 95 monedas')
    w.get_by_role('button',name='Estudio',exact=True).click()
    w.locator('.shop-item').filter(has_text='Pelota de juego').get_by_role('button',name='Comprar · 35').click()
    expect(w.locator('.studio-ball')).to_have_count(1)
    nav('Retos')
    m=page.locator('.mission').filter(has_text='Una sesión a tu ritmo')
    m.get_by_role('button',name='Cobrar').click()
    expect(m.get_by_role('button',name='Cobrado')).to_be_disabled()
    nav('Perfil');expect(w.locator('.coin-balance')).to_have_text('● 65 monedas')
    nav('Laboratorio');page.get_by_role('button',name='Abrir práctica').click()
    page.get_by_role('checkbox').check()
    page.get_by_label('Fuente de práctica').select_option('bass')
    page.get_by_role('button',name='A ciegas').click()
    q=page.locator('.recording-practice')
    for v,label in [('A','Original'),('B','Procesada')]:
        btn=q.get_by_role('button',name=v+' · '+label)
        expect(btn).to_be_enabled()
        btn.click()
        page.wait_for_function("""()=>{const p=window.probe;if(!p||p.ctx.state!=='running')return false;const d=new Float32Array(p.analyser.fftSize);p.analyser.getFloatTimeDomainData(d);return Math.sqrt(d.reduce((s,x)=>s+x*x,0)/d.length)>.001&&d.every(x=>Math.abs(x)<=.1)}""",timeout=6000)
        expect(q.get_by_role('status')).to_contain_text('✓ '+v,timeout=10000)
    q.locator('.answers button').first.click()
    expect(q.get_by_role('button',name='Siguiente caso')).to_be_visible()
    page.get_by_label('Importar grabación propia').set_input_files(Path(__file__).resolve().parents[1]/'src/audio/samples/bass.wav')
    expect(page.get_by_label('Fuente de práctica')).to_have_value('import',timeout=10000)
    origin.offline();page.reload(wait_until='load')
    nav('Perfil');expect(w.locator('.coin-balance')).to_have_text('● 65 monedas')
    expect(w.locator('.sasha .wear-bandana')).to_have_count(1)
    expect(w.locator('.nieve .wear-bandana')).to_have_count(1)
    expect(w.locator('.studio-ball')).to_have_count(1)
    nav('Laboratorio');page.get_by_role('button',name='Abrir práctica').click()
    expect(page.get_by_label('Fuente de práctica').locator('option[value=import]')).to_have_count(1)
    page.get_by_role('checkbox').check();expect(q.get_by_role('button',name='A · Original')).to_be_enabled()
    for width in [320,390,768]:
        page.set_viewport_size({'width':width,'height':844})
        for source in ['voice-m','electric','import','drums']:
            page.get_by_label('Fuente de práctica').select_option(source)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,source,page.evaluate("({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:Array.from(document.querySelectorAll('body *')).filter(e=>e.getBoundingClientRect().right>innerWidth+.1||e.clientWidth>0&&e.scrollWidth>e.clientWidth+1).map(e=>[e.tagName,e.className,e.getBoundingClientRect().right,e.scrollWidth,e.clientWidth]).slice(0,25)})"))
    assert not errors,errors
    browser.close()
    print('1.1 smoke PASS: independent purchase/equip, claim once, real A/B PCM, local import, offline restore')
