"""Measure actual post-master Web Audio output (not animated UI or speaker SPL)."""
from browser_support import launch, release_origin
from playwright.sync_api import sync_playwright, expect

with release_origin() as origin, sync_playwright() as p:
    browser=launch(p)
    page=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
    page.add_init_script("""(() => {
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(destination,...args){
        const result=connect.call(this,destination,...args);
        if(this instanceof GainNode && destination===this.context.destination){
          const analyser=this.context.createAnalyser();
          analyser.fftSize=2048;
          connect.call(this,analyser);
          // Analyser is tapped after real master gain; no change to audible path.
          window.sonarProbe={ctx:this.context,analyser};
        }
        return result;
      };
    })()""")
    page.goto(origin.url)
    page.get_by_role('button',name='Academia',exact=True).click()
    preview=page.get_by_role('button',name='Probar sonido')
    expect(preview).to_be_enabled()
    assert not page.evaluate('!!window.sonarProbe'), 'audio before gesture'
    preview.click()
    expect(page.get_by_text('Reproduciendo tono de prueba…')).to_be_visible()
    def verify_signal():
        page.wait_for_function("""() => {
          const p=window.sonarProbe;
          if(!p || p.ctx.state!=='running')return false;
          const data=new Float32Array(p.analyser.fftSize);
          p.analyser.getFloatTimeDomainData(data);
          const rms=Math.sqrt(data.reduce((sum,x)=>sum+x*x,0)/data.length);
          return rms>.002 && rms<.02 && data.every(x=>Math.abs(x)<=.1);
        }""",timeout=3500)
    verify_signal()
    expect(page.get_by_text('Prueba finalizada. ¿Escuchaste el tono?')).to_be_visible(timeout=5000)
    page.get_by_role('checkbox').check()
    expect(preview).to_have_count(0)
    page.get_by_role('button',name='Graves y agudos').click()
    page.get_by_role('button',name='Comenzar ejercicio').click()
    page.get_by_role('button',name='Escuchar tono').click()
    verify_signal()
    expect(page.get_by_text('Escucha completada',exact=True)).to_be_visible(timeout=5000)
    browser.close()
    print('Audio output smoke: real post-master nonzero bounded PCM, preview before confirmation, exercise playback: PASS')
