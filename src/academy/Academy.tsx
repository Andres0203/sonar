import {useEffect,useRef,useState} from 'react';
import type {EngineReport} from '../audio/engine';
import {LESSONS,byId,describe,required,type Lesson} from './curriculum';
import {begin,best,createStore,next,passed,quiz,submit,unlocked,validate,type Progress,type Result} from './progress';
type Props={active:boolean;report:EngineReport;canPlay:boolean;playTone:(f:number)=>void;stop:()=>void;};
const store=createStore();
const frequencyLabel=(f:number)=>f.toLocaleString('es-CO')+' Hz';
function World({title,lessons,progress,start,busy}:{title:string;lessons:Lesson[];progress:Progress;start:(id:string)=>void;busy:boolean}){
  return <section className="academy-world"><h2>{title}</h2><div className="lesson-list">{lessons.map(l=>{
    const done=passed(progress,l.id),open=unlocked(progress,l.id);
    return <button className={'lesson-card '+(done?'passed':'')} key={l.id} disabled={!open||busy||!!progress.session} onClick={()=>start(l.id)}>
      <span className="lesson-icon" aria-hidden>{done?'✓':open?'▶':'○'}</span><span className="lesson-info"><strong>{l.title}</strong><small>{l.description}</small></span><span className="lesson-score">{done?best(progress,l.id)+'/'+l.questions:open?l.questions+' ejercicios':'Bloqueada'}</span>
    </button>
  })}</div></section>
}
export function Academy({active,report,canPlay,playTone,stop}:Props){
  const [progress,setProgress]=useState<Progress|null>(null);
  const [busy,setBusy]=useState(false),busyRef=useRef(false);
  const [error,setError]=useState('');
  const [showRoute,setShowRoute]=useState(false);
  const [selected,setSelected]=useState<string|null>(null);
  const [heard,setHeard]=useState(false);
  const pending=useRef(false);
  const [latest,setLatest]=useState<Result|null>(null);
  const [confirmDiscard,setConfirmDiscard]=useState(false);
  const [backup,setBackup]=useState<Progress|null>(null);
  const live=useRef(true);
  const load=()=>{setError('');setProgress(null);void store.load().then(p=>{if(live.current)setProgress(p)}).catch(e=>{if(live.current)setError(e instanceof Error?e.message:'No se pudo abrir el progreso.')});};
  useEffect(()=>{live.current=true;load();return()=>{live.current=false;pending.current=false;};},[]);
  const session=progress?.session, lesson=session&&byId(session.lessonId);
  const key=session?session.lessonId+':'+session.phase+':'+session.index:'';
  useEffect(()=>{setSelected(null);setHeard(false);pending.current=false;},[key]);
  useEffect(()=>{if(!active){pending.current=false;setHeard(false);setSelected(null);}},[active]);
  useEffect(()=>{
    if(active&&pending.current&&report.status==='idle'&&report.metrics){setHeard(true);pending.current=false;}
    else if(report.status==='error')pending.current=false;
  },[report,active]);
  async function persist(transform:(p:Progress)=>Progress,after?:(p:Progress)=>void){
    if(!progress||busyRef.current)return;
    setError('');busyRef.current=true;setBusy(true);stop();pending.current=false;
    try{
      const p=transform(progress);await store.save(p,progress);
      if(live.current){setProgress(p);after?.(p);}
    }catch(e){if(live.current)setError(e instanceof Error?e.message:'No se pudo guardar. Vuelve a intentarlo.');}
    finally{busyRef.current=false;if(live.current)setBusy(false);}
  }
  function requestTone(f:number,isQuestion=false){
    if(!active||!canPlay||busyRef.current)return;
    pending.current=isQuestion;playTone(f);
  }
  function exportBackup(){if(!progress)return;const a=document.createElement('a');const url=URL.createObjectURL(new Blob([JSON.stringify(progress,null,2)],{type:'application/json'}));a.href=url;a.download='sonar-progreso.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  async function readBackup(file:File|undefined){if(!file)return;setError('');setBackup(null);try{if(file.size>2_000_000)throw new Error('Copia demasiado grande.');setBackup(validate(JSON.parse(await file.text())));}catch(e){setError(e instanceof Error?e.message:'Copia inválida.');}}
  function start(id:string){setLatest(null);void persist(p=>begin(p,id),()=>setShowRoute(false));}
  if(!progress)return <section className="panel"><h1>Academia</h1>{error?<><p role="alert">{error}</p><button className="academy-cta" onClick={load}>Reintentar</button></>:<p role="status">Cargando progreso…</p>}</section>;
  const route=showRoute||!session||!lesson;
  if(route)return <div className="academy">
    <div className="academy-hero"><div><h1>Academia</h1><p>Aprende a reconocer el espectro, una frecuencia a la vez.</p></div><div className="mastery-number"><strong>{LESSONS.filter(l=>passed(progress,l.id)).length}/{LESSONS.length}</strong><small>Lecciones dominadas</small></div></div>
    {error&&<div className="academy-error" role="alert">{error}{error.includes('otra ventana')&&<button className="plain-button" onClick={load}>Recargar progreso</button>}</div>}
    {latest&&<section className={'panel result '+(latest.score>=required(byId(latest.lessonId)!)?'success':'')}><h2>{latest.score>=required(byId(latest.lessonId)!)?'¡Lección superada!':'Sigue practicando'}</h2><strong className="result-score">{latest.score}/{latest.total}</strong><p>{latest.score>=required(byId(latest.lessonId)!)?latest.lessonId===LESSONS.at(-1)?.id?'Completaste la academia básica.':'Puedes avanzar o seguir practicando.':'Necesitas al menos el 80 % para avanzar. Puedes volver a practicar.'}</p></section>}
    {session&&lesson&&<section className="panel resume"><div><h2>Continúa: {lesson.title}</h2><p>{session.answers.length} de {session.questions.length} respuestas guardadas.</p></div><button className="academy-cta" onClick={()=>{setShowRoute(false);setConfirmDiscard(false)}}>Continuar</button><button className="plain-button" disabled={busy} onClick={()=>setConfirmDiscard(true)}>Abandonar sesión</button>{confirmDiscard&&<div className="discard"><p>Se perderán solamente los ejercicios de esta sesión sin terminar.</p><button className="plain-button" onClick={()=>setConfirmDiscard(false)}>Cancelar</button><button className="danger-button" disabled={busy} onClick={()=>void persist(p=>({...p,session:null}),()=>setConfirmDiscard(false))}>Confirmar abandono</button></div>}</section>}
    <World title="Rangos del espectro" lessons={LESSONS.filter(l=>l.world==='ranges')} progress={progress} start={start} busy={busy}/>
    <World title="Frecuencias exactas" lessons={LESSONS.filter(l=>l.world==='frequencies')} progress={progress} start={start} busy={busy}/>
    <section className="panel backup"><h2>Progreso local</h2><p>Guarda una copia fuera de Sonar para recuperar tu historial si cambias de dispositivo.</p><div className="backup-actions"><button className="plain-button" onClick={exportBackup} disabled={busy}>Exportar progreso</button><label className="plain-button backup-file">Importar copia<input aria-label="Importar copia de progreso" type="file" accept="application/json,.json" disabled={busy} onChange={e=>{void readBackup(e.target.files?.[0]);e.target.value=''}}/></label></div>{backup&&<div className="discard"><p>La copia contiene {backup.results.length} resultados. Importarla reemplaza el progreso local, incluida la sesión activa.</p><button className="plain-button" onClick={()=>setBackup(null)}>Cancelar</button><button className="danger-button" disabled={busy} onClick={()=>void persist(()=>backup,()=>{setBackup(null);setLatest(null);})}>Reemplazar con la copia</button></div>}{error.includes('otra ventana')&&<button className="plain-button" onClick={load}>Recargar progreso</button>}</section>
  </div>;
  const q=session.questions[session.index];
  const correct=lesson.options.find(o=>o.id===q.correctId)!;
  const answer=session.phase==='feedback'?session.answers[session.index]:null;
  const playing=report.status==='playing';
  return <div className="academy lesson-session">
    <div className="session-top"><button className="plain-button" disabled={busy} onClick={()=>{stop();pending.current=false;setHeard(false);setShowRoute(true)}}>← Academia</button><span>{lesson.title}</span><span>{session.phase==='learn'?'Referencias':session.index+1+'/'+session.questions.length}</span></div>
    <div className="progress-track" aria-label={session.answers.length+' de '+session.questions.length+' respuestas'}><div style={{width:session.answers.length/session.questions.length*100+'%'}}/></div>
    {error&&<div className="academy-error" role="alert">{error}{error.includes('otra ventana')&&<button className="plain-button" onClick={load}>Recargar progreso</button>}</div>}
    {session.phase==='learn'?<section className="panel learning"><h1>Aprende a escucharlas.</h1><p>{lesson.description} Escucha las referencias y compáralas tantas veces como quieras.</p><div className="reference-list">{lesson.options.map(o=><button disabled={!canPlay||busy} key={o.id} onClick={()=>requestTone(o.reference)} className="reference-button"><span className="ref-play" aria-hidden>▶</span><span><strong>{o.label}</strong><small>{lesson.kind==='range'?describe(o)+' · referencia '+frequencyLabel(o.reference):'Tono de referencia'}</small></span></button>)}</div><button className="academy-cta" disabled={busy||!canPlay} onClick={()=>void persist(quiz)}>Comenzar ejercicio</button>{!canPlay&&<p className="note">Activa el audio y el nivel digital antes de empezar.</p>}</section>:
      <section className="panel quiz"><h1>{lesson.kind==='range'?'¿A qué región pertenece?':'¿Qué frecuencia escuchas?'}</h1><p>{answer?'Compara la respuesta con su referencia.':'Reproduce el tono completo y selecciona una opción.'}</p>
        <div className="quiz-player"><div className={'signal '+(playing?'active':'')} aria-hidden>{Array.from({length:26},(_,i)=><i key={i} style={{height:(10+60*Math.abs(Math.sin(i*.43)*Math.sin(i*.86)))+'%',animationDelay:20*i+'ms'}}/>)}</div><button className="primary quiz-play" disabled={!canPlay||busy} onClick={()=>requestTone(q.frequency,!answer)}>▶ {answer?'Escuchar ejemplo':'Escuchar tono'}</button><span className="quiz-status" role="status">{report.status==='error'?'No se pudo reproducir':playing?'Reproduciendo…':heard?'Escucha completada':'Listo para escuchar'}</span></div>
        <div className="answers">{lesson.options.map(o=><button className={'answer '+(selected===o.id?'selected':'')+(answer&&o.id===correct.id?' correct':'')+(answer&&!answer.correct&&o.id===answer.optionId?' wrong':'')} key={o.id} aria-pressed={answer?answer.optionId===o.id:selected===o.id} disabled={!!answer||busy||!heard} onClick={()=>setSelected(o.id)}>{o.label}</button>)}</div>
        {answer?<div className={'feedback '+(answer.correct?'good':'bad')}><h2>{answer.correct?'¡Correcto!':'Vamos a afinarlo.'}</h2><p>Era <strong>{correct.label}</strong>{lesson.kind==='range'?' ('+frequencyLabel(q.frequency)+')':''}.</p><button className="plain-button" disabled={!canPlay||busy} onClick={()=>requestTone(correct.reference)}>▶ Escuchar referencia: {frequencyLabel(correct.reference)}</button><button className="academy-cta" disabled={busy} onClick={()=>void persist(p=>next(p),p=>{if(!p.session)setLatest(p.results.at(-1)??null)})}>{session.index+1===session.questions.length?'Ver resultado':'Siguiente'}</button></div>:
        <button className="academy-cta" disabled={!selected||!heard||busy} onClick={()=>{if(selected)void persist(p=>submit(p,selected))}}>Comprobar respuesta</button>}
      </section>}
    {report.message&&<p className="academy-error" role="alert">{report.message}</p>}
  </div>
}
