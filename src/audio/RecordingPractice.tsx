import {useEffect,useRef,useState} from 'react';
import {MODES,type Recording,type RecordingMode,type RecordingScene} from './recordings';
import {SAMPLE_BANK,importRecording,loadSample,readImported,saveImported,type SampleId} from './recordingStore';
import type {EngineReport} from './engine';
type Props={canPlay:boolean;report:EngineReport;play:(r:Recording,s:RecordingScene,v:'A'|'B')=>void;stop:()=>void};
const labels:Record<RecordingMode,string>={eq:'Ecualización',dynamics:'Dinámica',space:'Reverb y delay',foh:'Diagnóstico FOH'};
export function RecordingPractice({canPlay,report,play,stop}:Props){
 const [sourceId,setSourceId]=useState<SampleId>('drums'),[imported,setImported]=useState<Recording|null>(null),[recording,setRecording]=useState<Recording|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [mode,setMode]=useState<RecordingMode>('eq'),[difficulty,setDifficulty]=useState<0|1|2>(0),[guided,setGuided]=useState(true),[target,setTarget]=useState('mud'),[seed,setSeed]=useState(42),[answer,setAnswer]=useState<string|null>(null),[heard,setHeard]=useState({A:false,B:false}),[score,setScore]=useState({correct:0,total:0});
 const pending=useRef<'A'|'B'|null>(null),alive=useRef(true),importLock=useRef(false);
 useEffect(()=>{alive.current=true;readImported().then(r=>{if(alive.current)setImported(r)}).catch(e=>{if(alive.current)setError(e instanceof Error?e.message:'No se pudo leer la grabación local.')});return()=>{alive.current=false;pending.current=null}},[]);
 useEffect(()=>{let valid=true;setRecording(null);setError('');if(sourceId==='import'){setRecording(imported);return}
  loadSample(sourceId).then(r=>{if(valid)setRecording(r)}).catch(e=>{if(valid)setError(e instanceof Error?e.message:'Muestra no disponible.')});return()=>{valid=false};
 },[sourceId,imported]);
 useEffect(()=>{if(report.status==='idle'||report.status==='error'){if(report.status==='idle'&&report.metrics&&pending.current){const v=pending.current;setHeard(h=>({...h,[v]:true}))}pending.current=null}},[report]);
 const options=MODES[mode] as readonly {id:string;label:string;hint:string}[];
 function reset(){pending.current=null;stop();setHeard({A:false,B:false});setAnswer(null)}
 function newRound(m:RecordingMode=mode,g=guided){const opts=MODES[m];reset();setTarget(g?opts[0].id:opts[Math.floor(Math.random()*opts.length)].id);setSeed(Math.floor(Math.random()*0x100000000)>>>0)}
 function playback(v:'A'|'B'){if(!canPlay||!recording||busy)return;pending.current=v;play(recording,{mode,id:target,difficulty,seed},v)}
 async function selectFile(file:File|undefined){if(!file||importLock.current)return;importLock.current=true;reset();setError('');setBusy(true);
  try{const r=await importRecording(file);await saveImported(r);if(alive.current){setImported(r);setSourceId('import');}}
  catch(e){if(alive.current)setError(e instanceof Error?e.message:'No se pudo importar el audio.')}
  finally{importLock.current=false;if(alive.current)setBusy(false)}
 }
 const result=options.find(o=>o.id===target)!;
 return <section className="panel recording-practice"><div className="section-line"><h2>Práctica con grabaciones</h2><span>{score.correct}/{score.total}</span></div>
  <p>Compara el original con el procesado. Las muestras incluidas son generadas; tus propios archivos permanecen en este dispositivo.</p>
  <label className="field"><span>Fuente sonora</span><select aria-label="Fuente de práctica" value={sourceId} disabled={busy} onChange={e=>{newRound();setSourceId(e.target.value as SampleId)}}>{SAMPLE_BANK.map(s=><option value={s.id} key={s.id}>{s.label.replace(' · muestra generada','')}</option>)}<option value="mix">Mezcla instrumental</option>{imported&&<option value="import">Propia · {imported.label.length>24?imported.label.slice(0,21)+'…':imported.label}</option>}</select></label>
  <label className="plain-button backup-file">Importar voz, instrumento o mezcla propia<input type="file" aria-label="Importar grabación propia" accept="audio/*,.wav,.mp3,.m4a,.aac,.flac" disabled={busy} onChange={e=>{void selectFile(e.target.files?.[0]);e.target.value=''}}/></label>
  <p className="note">Utiliza archivos propios o autorizados (máx. 15 MB y 120 s). Se guarda un fragmento mono de hasta 2,4 s. Sustituir la grabación no altera tu progreso.</p>
  <label className="field"><span>Competencia</span><select aria-label="Competencia de grabaciones" value={mode} onChange={e=>{const m=e.target.value as RecordingMode;setMode(m);newRound(m)}}>{Object.entries(labels).map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label>
  <div className="wardrobe-tabs" role="group" aria-label="Modo de práctica"><button aria-pressed={guided} onClick={()=>{setGuided(true);newRound(mode,true)}}>Guiado</button><button aria-pressed={!guided} onClick={()=>{setGuided(false);newRound(mode,false)}}>A ciegas</button></div>
  <label className="field"><span>Dificultad</span><select value={difficulty} onChange={e=>{setDifficulty(Number(e.target.value) as 0|1|2);reset()}}><option value="0">Inicial · diferencias amplias</option><option value="1">Intermedia</option><option value="2">Profesional · diferencias sutiles</option></select></label>
  {guided?<label className="field"><span>Qué escuchar</span><select value={target} onChange={e=>{reset();setTarget(e.target.value)}}>{options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select></label>:<p>Identifica qué procesamiento escuchas en B.</p>}
  {guided&&<p className="note">{result.hint} Los descriptores son orientativos y dependen del material.</p>}
  <div className="quiz-player"><div className={'signal '+(report.status==='playing'?'active':'')} aria-hidden>{Array.from({length:25},(_,i)=><i key={i} style={{height:15+55*Math.abs(Math.sin(i*.7))+'%'}}/>)}</div><div className="eq-buttons"><button className="primary" disabled={!canPlay||!recording||busy} onClick={()=>playback('A')}>▶ A · Original</button><button className="primary" disabled={!canPlay||!recording||busy} onClick={()=>playback('B')}>▶ B · Procesada</button></div><p className="quiz-status" role="status">{busy?'Importando…':!recording?'Cargando fuente…':report.status==='playing'?'Reproduciendo '+report.variant:report.status==='preparing'?'Preparando…':(heard.A?'✓ A':'A pendiente')+' · '+(heard.B?'✓ B':'B pendiente')}</p></div>
  {error&&<p className="academy-error" role="alert">{error}</p>}
  {!guided&&<><div className="answers">{options.map(o=><button key={o.id} className={'answer '+(answer===o.id?(o.id===target?'correct':'wrong'):'')} disabled={!canPlay||busy||!!answer||!heard.A||!heard.B||report.status!=='idle'} onClick={()=>{setAnswer(o.id);setScore(s=>({total:s.total+1,correct:s.correct+(o.id===target?1:0)}))}}>{o.label}</button>)}</div>{answer&&<div className={'feedback '+(answer===target?'good':'')}><strong>{answer===target?'¡Correcto!':'Era '+result.label}</strong><p>{result.hint}</p><button className="plain-button" onClick={()=>newRound()}>Siguiente caso</button></div>}</>}
  <p className="note">Práctica libre sin alterar la maestría de Academia. Comparación RMS digital, no SPL perceptual.</p>
 </section>;
}
