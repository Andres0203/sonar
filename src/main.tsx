import {MixLab} from './audio/MixLab';
import {RecordingPractice} from './audio/RecordingPractice';
import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {SonarEngine,INITIAL_VOLUME,MAX_VOLUME,type EngineReport} from './audio/engine';
import {dbfs,FREQUENCIES,DEFAULT_SEED,type Signal,type FilterKind} from './audio/dsp';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './style.css';
import type {PlayFoh} from "./academy/FohExercise";
import type {PlayStereo} from "./academy/StereoExercise";
import type {PlaySpace} from './academy/SpaceExercise';
import type {PlayDynamics} from './academy/DynamicsExercise';
import type {PlayFeedback} from './academy/FeedbackExercise';
import type {PlayEQ} from './academy/EQExercise';
import {Academy} from './academy/Academy';
import {Home,Profile,type View} from './identity/Home';
import {readIdentity,validateIdentity,writeIdentity,mascotLabel,type Identity} from './identity/settings';

declare const __SONAR_VERSION__:string;
const db=(v?:number)=>v===undefined?'—':v===0?'−∞':dbfs(v).toFixed(1)+' dBFS';
const hz=(v:number)=>v>=1000?(v/1000).toLocaleString('es-CO')+' kHz':v+' Hz';
function App(){
  const [view,setView]=useState<View>('home');
  const [identity,setIdentity]=useState(readIdentity);
  const [report,setReport]=useState<EngineReport>({status:'idle'});
  const [kind,setKind]=useState<Signal>('pink');
  const [filter,setFilter]=useState<FilterKind>('bell');
  const [frequency,setFrequency]=useState(800);
  const [gain,setGain]=useState(6);
  const [q,setQ]=useState(1.4);
  const [volume,setVolume]=useState(INITIAL_VOLUME);
  const [confirmed,setConfirmed]=useState(false);
  const engine=useRef<SonarEngine|null>(null);
  const [offline,setOffline]=useState('Preparando modo sin conexión…');
  useEffect(()=>{
    const audio=new SonarEngine(setReport);engine.current=audio;
    const hide=()=>{if(document.hidden)audio.stop();};
    const leave=()=>audio.stop();
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('pagehide',leave);
    window.addEventListener('blur',leave);
    return()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',leave);window.removeEventListener('blur',leave);void audio.dispose();engine.current=null;};
  },[]);
  useEffect(()=>{
    if(!import.meta.env.PROD||!('serviceWorker'in navigator)){setOffline('Modo de desarrollo · caché no activada');return;}
    let active=true;
    navigator.serviceWorker.register(new URL('sw.js',document.baseURI)).then(()=>navigator.serviceWorker.ready).then(()=>{
      if(active)setOffline('Disponible sin conexión');
    }).catch(()=>{if(active)setOffline('Caché no disponible · usa HTTPS o localhost');});
    return()=>{active=false;};
  },[]);
  const change=(fn:()=>void)=>{engine.current?.stop();fn();};
  const play=(variant:'A'|'B')=>{
    if(!confirmed)return;
    void engine.current?.play({kind,frequency,seconds:1.5,seed:DEFAULT_SEED},kind==='tone'?undefined:{frequency,gainDb:filter==='highpass'||filter==='lowpass'?0:gain,q:filter==='highpass'||filter==='lowpass'?Math.SQRT1_2:q,kind:filter},variant);
  };
  const playing=report.status==='playing';
  const switchView=(value:View)=>{engine.current?.stop();setView(value);};
  const saveIdentity=(value:Identity)=>{try{const normalized=validateIdentity(value);writeIdentity(normalized);setIdentity(normalized);return true;}catch{return false;}};
  useEffect(()=>{document.documentElement.dataset.theme=identity.theme;},[identity.theme]);
  const playTone=(frequency:number)=>{if(confirmed&&volume>0)void engine.current?.play({kind:'tone',frequency,seconds:1.5,seed:DEFAULT_SEED},undefined,'A');};
  const playEQ:PlayEQ=(spec,eq,variant,reference)=>{if(confirmed&&volume>0)void engine.current?.play(spec,eq,variant,reference);};
  const playFeedback:PlayFeedback=(scene,adjustment,variant)=>{if(confirmed&&volume>0)void engine.current?.playFeedback(scene,adjustment,variant);};
  const playDynamics:PlayDynamics=(scene,makeup,variant)=>{if(confirmed&&volume>0)void engine.current?.playDynamics(scene,makeup,variant);};
  const playFoh:PlayFoh=(scene,adjust,variant,mono)=>{if(confirmed&&volume>0)void engine.current?.playFoh(scene,adjust,variant,mono);};
  const playStereo:PlayStereo=(scene,variant)=>{if(confirmed&&volume>0)void engine.current?.playStereo(scene,variant);};
  const playSpace:PlaySpace=(scene,variant)=>{if(confirmed&&volume>0)void engine.current?.playSpace(scene,variant);};
  return <div className="shell">
    <header className="top"><div className="brand"><span className="logo" aria-hidden>∿</span><span>sonar<span className="point">.</span></span></div><span className="version">Sonar · {__SONAR_VERSION__}</span></header>
    <nav className="app-nav" aria-label="Navegación principal">{([['home','⌂','Inicio'],['academy','◆','Academia'],['lab','∿','Laboratorio'],['challenges','★','Retos'],['profile','●','Perfil']] as [View,string,string][]).map(([v,i,label])=><button key={v} aria-current={view===v||v==='lab'&&(view==='recordings'||view==='mix')?'page':undefined} onClick={()=>switchView(v)}><span aria-hidden>{i}</span>{label}</button>)}</nav>
    <main>

      {view==='home'&&<Home identity={identity} active={view==='home'} navigate={switchView}/>}
      {view==='profile'&&<Profile identity={identity} onSave={saveIdentity}/>}
      <section hidden={view!=='academy'&&view!=='challenges'&&view!=='lab'&&view!=='recordings'&&view!=='mix'} className="panel safety">
        <div><h2>Antes de escuchar</h2><p>Te recomendamos audífonos estéreo. Empieza con el volumen bajo y usa el sonido de prueba para encontrar un nivel cómodo. También puedes usar altavoces. El nivel digital no mide el SPL real.</p></div>
        <div className="audio-setup">
          {!confirmed&&<><button className="plain-button" disabled={volume===0} onClick={()=>void engine.current?.play({kind:'tone',frequency:1000,seconds:1.5,seed:DEFAULT_SEED},undefined,'A')}>▶ Probar sonido</button>
          <p className="note" role="status">{report.status==='preparing'?'Activando audio…':report.status==='playing'?'Reproduciendo tono de prueba…':report.status==='idle'&&report.metrics?'Prueba finalizada. ¿Escuchaste el tono?':'Si no escuchas, revisa el modo silencio y la salida Bluetooth o AirPlay.'}</p></>}
          <label className="check"><input type="checkbox" checked={confirmed} onChange={e=>{engine.current?.stop();setConfirmed(e.target.checked);}}/> Ya ajusté el volumen del dispositivo.</label>
        </div>
        {report.message&&<p className="academy-error" role="alert">{report.message}</p>}
      </section>
      <div hidden={view!=='academy'&&view!=='challenges'}><div className="global-audio"><label className="range"><span>Nivel digital <output>{Math.round(volume/MAX_VOLUME*100)}%</output></span><input type="range" min="0" max={MAX_VOLUME} step=".01" value={volume} onChange={e=>{const v=Number(e.target.value);setVolume(v);engine.current?.setVolume(v);}}/></label><button className="plain-button" onClick={()=>engine.current?.stop()} disabled={report.status==='idle'}>■ Detener</button></div><Academy active={view==='academy'||view==='challenges'} challenges={view==='challenges'} mascotName={mascotLabel(identity)} report={report} canPlay={confirmed&&volume>0} playTone={playTone} playEQ={playEQ} playFeedback={playFeedback} playDynamics={playDynamics} playSpace={playSpace} playStereo={playStereo} playFoh={playFoh} stop={()=>engine.current?.stop()}/></div>{view==='recordings'&&<><button className="plain-button" onClick={()=>switchView('lab')}>← Laboratorio</button><div className="global-audio"><label className="range"><span>Nivel digital <output>{Math.round(volume/MAX_VOLUME*100)}%</output></span><input type="range" min="0" max={MAX_VOLUME} step=".01" value={volume} onChange={e=>{const v=Number(e.target.value);setVolume(v);engine.current?.setVolume(v);}}/></label><button className="plain-button" onClick={()=>engine.current?.stop()} disabled={report.status==='idle'}>■ Detener</button></div><RecordingPractice canPlay={confirmed&&volume>0} report={report} play={(r,s,v)=>{if(confirmed&&volume>0)void engine.current?.playRecording(r,s,v)}} stop={()=>engine.current?.stop()}/></>}{view==='mix'&&<><button className="plain-button" onClick={()=>switchView('lab')}>← Laboratorio</button><div className="global-audio"><label className="range"><span>Nivel digital <output>{Math.round(volume/MAX_VOLUME*100)}%</output></span><input type="range" min="0" max={MAX_VOLUME} step=".01" value={volume} onChange={e=>{const v=Number(e.target.value);setVolume(v);engine.current?.setVolume(v)}}/></label><button className="plain-button" onClick={()=>engine.current?.stop()} disabled={report.status==='idle'}>■ Detener</button></div><MixLab canPlay={confirmed&&volume>0} report={report} play={(t,s,a,solo,v)=>{if(confirmed&&volume>0)void engine.current?.playMultitrack(t,s,a,solo,v)}} stop={()=>engine.current?.stop()}/></>}{view==='lab'&&<><section className="panel recording-entry"><div><h2>FOH multipista</h2><p>Diagnostica y corrige varios problemas en canales independientes.</p></div><button className="primary home-continue" onClick={()=>switchView('mix')}>Abrir multipista →</button></section><section className="panel recording-entry"><div><h2>Práctica con grabaciones</h2><p>Identifica EQ, dinámica, reverb y problemas FOH en material de práctica o propio.</p></div><button className="primary home-continue" onClick={()=>switchView('recordings')}>Abrir práctica →</button></section><div className="intro"><div><div className="eyebrow">MOTOR DE AUDIO</div><h1>Escucha la diferencia.</h1><p>Generador de señales y comparación A/B para comprobar el motor antes de entrenar.</p></div><div className="rings" aria-hidden><i></i><i></i><i></i><span>∿</span></div></div><div className="workbench">
        <section className="panel source"><h2>Fuente sonora</h2>
          <div className="segmented" aria-label="Tipo de señal">{([['tone','Tono'],['pink','Ruido rosa'],['white','Ruido blanco']] as const).map(([value,label])=><button type="button" key={value} aria-pressed={kind===value} onClick={()=>change(()=>setKind(value))}>{label}</button>)}</div>
          <label className="field"><span>{kind==='tone'?'Frecuencia del tono':'Frecuencia central de EQ'}</span><select value={frequency} onChange={e=>change(()=>setFrequency(Number(e.target.value)))}>{FREQUENCIES.map(f=><option key={f} value={f}>{hz(f)}</option>)}</select></label>
          {kind!=='tone'?<><label className="field"><span>Tipo de filtro</span><select value={filter} onChange={e=>change(()=>setFilter(e.target.value as FilterKind))}><option value="bell">Bell</option><option value="highpass">HPF</option><option value="lowpass">LPF</option><option value="lowshelf">Low shelf</option><option value="highshelf">High shelf</option></select></label>{filter!=='highpass'&&filter!=='lowpass'&&<label className="range"><span>Ganancia <output>{gain>0?'+':''}{gain} dB</output></span><input type="range" min="-12" max="12" step="1" value={gain} onChange={e=>change(()=>setGain(Number(e.target.value)))}/></label>}{filter==='bell'&&<label className="range"><span>Factor Q <output>{q.toFixed(1)}</output></span><input type="range" min=".5" max="6" step=".1" value={q} onChange={e=>change(()=>setQ(Number(e.target.value)))}/></label>}<p className="note">A y B comparten la misma señal; B aplica EQ y ambos igualan RMS digital.</p></>:<p className="note">Escucha un tono puro. Para comparar ecualización, elige ruido rosa o blanco.</p>}
          <div className="source-summary"><span>Duración</span><strong>1,5 s</strong></div>
        </section>
        <section className="player panel dark"><div className="player-head"><h2>Escucha</h2><span className={'status '+(playing?'live':'')}>{playing?'Reproduciendo '+report.variant:report.status==='preparing'?'Preparando…':'En espera'}</span></div>
          <div className={'signal '+(playing?'active':'')} aria-hidden>{Array.from({length:38},(_,i)=><i key={i} style={{height:(12+65*Math.abs(Math.sin(i*.71)*Math.sin(i*.21+.5)))+'%',animationDelay:i*17+'ms'}}/>)}</div>
          <div className="play-buttons"><button className="primary" disabled={!confirmed||volume===0} onClick={()=>play('A')}>▶ {kind==='tone'?'Reproducir tono':'A · Original'}</button>{kind!=='tone'&&<button className="secondary" disabled={!confirmed||volume===0} onClick={()=>play('B')}>▶ B · EQ</button>}</div>
          <button className="stop" onClick={()=>engine.current?.stop()} disabled={report.status==='idle'}>■ Detener</button>
          <label className="range volume"><span>Nivel digital <output>{Math.round(volume/MAX_VOLUME*100)}%</output></span><input type="range" min="0" max={MAX_VOLUME} step=".01" value={volume} onChange={e=>{const v=Number(e.target.value);setVolume(v);engine.current?.setVolume(v);}}/></label>
          <p className="sr-only" role="status">{report.status==='playing'?'Reproduciendo '+report.variant:report.status==='error'?'Error de audio':report.status==='preparing'?'Preparando audio':'Audio detenido'}</p>
        </section>
      </div>
      <section className="panel measurements"><h2>Verificación digital</h2><div className="metrics"><div><span>Muestreo real</span><strong>{report.sampleRate?report.sampleRate/1000+' kHz':'—'}</strong></div><div><span>RMS de señal</span><strong>{db(report.metrics?.rms)}</strong></div><div><span>Pico de señal</span><strong>{db(report.metrics?.peak)}</strong></div></div><p className="note">Mediciones calculadas sobre el búfer antes del volumen de salida. No equivalen a SPL ni a sonoridad perceptual.</p></section>
    </>}
    </main>
    <footer><small>Sonar {__SONAR_VERSION__}{__SONAR_VERSION__.includes('-')?' · Candidata de validación':''}</small><small role="status">{offline}</small></footer>
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
