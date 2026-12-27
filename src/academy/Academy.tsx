import {answerCue,lessonCue,listeningCue} from './coach';
import {Missions} from '../game/Missions';
import {CompanionsProvider} from '../identity/Companions';
import {companions} from '../game/companions';
import {useEffect,useRef,useState} from 'react';
import type {EngineReport} from '../audio/engine';
import {LESSONS,byId,describe,required,type Lesson} from './curriculum';
import {begin,best,createStore,next,passed,quiz,submit,unlocked,type Progress,type Result,type Mode} from './progress';
import {validateAsync} from './validation';
import {COSMETICS,equip,recommend,stats,confusionProfile} from '../game/rewards';
import {Mascot} from '../identity/Home';
import {FohExercise,type PlayFoh} from "./FohExercise";
import {StereoExercise,type PlayStereo} from "./StereoExercise";
import {SpaceExercise,type PlaySpace} from './SpaceExercise';
import {DynamicsExercise,type PlayDynamics} from './DynamicsExercise';
import {FeedbackExercise,type PlayFeedback} from './FeedbackExercise';
import {EQExercise,type PlayEQ} from './EQExercise';
type Props={active:boolean;challenges:boolean;mascotName:string;report:EngineReport;canPlay:boolean;playTone:(f:number)=>void;playEQ:PlayEQ;playFeedback:PlayFeedback;playDynamics:PlayDynamics;playSpace:PlaySpace;playStereo:PlayStereo;playFoh:PlayFoh;stop:()=>void;};
const store=createStore(validateAsync);
const frequencyLabel=(f:number)=>f.toLocaleString('es-CO')+' Hz';
function World({title,lessons,progress,start,busy}:{title:string;lessons:Lesson[];progress:Progress;start:(id:string)=>void;busy:boolean}){
  return <section className="academy-world"><h2>{title}</h2><div className="lesson-list">{lessons.map(l=>{
    const done=passed(progress,l.id),open=unlocked(progress,l.id);
    return <button className={'lesson-card '+(done?'passed':'')} key={l.id} disabled={!open||busy||!!progress.session} onClick={()=>start(l.id)}>
      <span className="lesson-icon" aria-hidden>{done?'✓':open?'▶':'○'}</span><span className="lesson-info"><strong>{l.title}</strong><small>{l.description}</small></span><span className="lesson-score">{done?best(progress,l.id)+'/'+l.questions:open?l.questions+' ejercicios':'Bloqueada'}</span>
    </button>
  })}</div></section>
}
export function Academy({active,challenges,mascotName,report,canPlay,playTone,playEQ,playFeedback,playDynamics,playSpace,playStereo,playFoh,stop}:Props){
  const [progress,setProgress]=useState<Progress|null>(null);
  const [busy,setBusy]=useState(false),busyRef=useRef(false);
  const [error,setError]=useState('');
  const [showRoute,setShowRoute]=useState(false);
  const [diagnostic,setDiagnostic]=useState(LESSONS[0].id);
  const [practice,setPractice]=useState(LESSONS[0].id);
  useEffect(()=>{setShowRoute(challenges);},[challenges]);
  const [selected,setSelected]=useState<string|null>(null);
  const [heard,setHeard]=useState(false);
  const pending=useRef(false);
  const [latest,setLatest]=useState<Result|null>(null);
  const [confirmDiscard,setConfirmDiscard]=useState(false);
  const [backup,setBackup]=useState<Progress|null>(null);
  const recoveryExpected=useRef<unknown>(undefined);
  const live=useRef(true);
  const load=()=>{setError('');setBackup(null);recoveryExpected.current=undefined;setProgress(null);void store.load().then(p=>{if(live.current)setProgress(p)}).catch(e=>{if(live.current)setError(e instanceof Error?e.message:'No se pudo abrir el progreso.')});};
  useEffect(()=>{live.current=true;return()=>{live.current=false;pending.current=false;};},[]);
  useEffect(()=>{if(active)load();},[active]);
  const session=progress?.session, lesson=session&&byId(session.lessonId);
  const key=session?session.lessonId+':'+session.phase+':'+session.index:'';
  useEffect(()=>{setSelected(null);setHeard(false);pending.current=false;},[key]);
  useEffect(()=>{if(!active){pending.current=false;setHeard(false);setSelected(null);}},[active]);
  useEffect(()=>{
    if(active&&pending.current&&report.status==='idle'&&report.metrics){setHeard(true);pending.current=false;}
    else if(report.status==='error'||report.status==='idle')pending.current=false;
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
  async function readBackup(file:File|undefined){
    if(!file||busyRef.current)return;
    if(progress)setError('');setBackup(null);busyRef.current=true;setBusy(true);stop();
    try{if(file.size>16_000_000)throw new Error('Copia demasiado grande (máximo 16 MB).');const checked=await validateAsync(JSON.parse(await file.text()));if(!progress)recoveryExpected.current=await store.readRaw();if(live.current)setBackup(checked);}
    catch(e){if(live.current)setError(e instanceof Error?e.message:'Copia inválida.');}
    finally{busyRef.current=false;if(live.current)setBusy(false);}
  }
  function start(id:string,mode:Mode='lesson'){setLatest(null);void persist(p=>begin(p,id,mode),()=>setShowRoute(false));}
  async function restoreDamaged(){
    if(!backup||recoveryExpected.current===undefined||busyRef.current)return;
    busyRef.current=true;setBusy(true);setError('');
    try{await store.save(backup,recoveryExpected.current);if(live.current){setProgress(backup);setBackup(null);setLatest(null);recoveryExpected.current=undefined;}}
    catch(e){if(live.current)setError(e instanceof Error?e.message:'No se pudo recuperar el progreso.');}
    finally{busyRef.current=false;if(live.current)setBusy(false);}
  }
  if(!progress)return <section className="panel"><h1>Academia</h1>{error||backup?<>{error&&<p role="alert">{error}</p>}<p className="note">No se borraron datos. Puedes reintentar o recuperar una copia JSON válida.</p><button className="academy-cta" disabled={busy} onClick={load}>Reintentar</button><label className="plain-button backup-file">Importar copia<input aria-label="Importar copia de progreso" type="file" accept="application/json,.json" disabled={busy} onChange={e=>{void readBackup(e.target.files?.[0]);e.target.value=''}}/></label>{backup&&<div className="discard"><p>La copia contiene {backup.results.length} resultados. La recuperación reemplaza los datos locales actuales.</p><button className="plain-button" disabled={busy} onClick={()=>{setBackup(null);setError('Recuperación cancelada.');}}>Cancelar</button><button className="danger-button" disabled={busy} onClick={()=>void restoreDamaged()}>Confirmar recuperación</button></div>}</>:<p role="status">Validando historial…</p>}</section>;
  const route=showRoute||!session||!lesson;
  const summary=stats(progress),confusions=confusionProfile(progress),daily=recommend(progress,LESSONS.filter(l=>unlocked(progress,l.id)));
  if(route)return <div className="academy">
    <div className="academy-hero"><div><h1>{challenges?'Retos':'Academia'}</h1><p>{challenges?'Practica, repasa y evalúa tu nivel.':'Entrena frecuencias, EQ, feedback, dinámica, espacio y estéreo, de lo básico a lo avanzado.'}</p></div><div className="mastery-number"><strong>{LESSONS.filter(l=>passed(progress,l.id)).length}/{LESSONS.length}</strong><small>Lecciones dominadas</small></div></div>
    {error&&<div className="academy-error" role="alert">{error}{error.includes('otra ventana')&&<button className="plain-button" onClick={load}>Recargar progreso</button>}</div>}
    {latest&&<section className={'panel result '+(latest.score>=required(byId(latest.lessonId)!)?'success':'')}><h2>{latest.mode==='practice'?'¡Práctica completada!':latest.score>=required(byId(latest.lessonId)!)?'¡Lección superada!':'Sigue practicando'}</h2><strong className="result-score">{latest.score}/{latest.total}</strong><p>{latest.mode==='practice'?'El repaso mejora tu perfil auditivo sin alterar la maestría de la Academia.':latest.score>=required(byId(latest.lessonId)!)?summary.mastered===LESSONS.length?'Completaste las competencias disponibles.':'Puedes avanzar o seguir practicando.':'Necesitas al menos el 80 % para avanzar. Puedes volver a practicar.'}</p></section>}
    {session&&lesson&&<section className="panel resume"><div><h2>Continúa: {lesson.title}</h2><p>{session.answers.length} de {session.questions.length} respuestas guardadas.</p></div><button className="academy-cta" onClick={()=>{setShowRoute(false);setConfirmDiscard(false)}}>Continuar</button><button className="plain-button" disabled={busy} onClick={()=>setConfirmDiscard(true)}>Abandonar sesión</button>{confirmDiscard&&<div className="discard"><p>Se perderán solamente los ejercicios de esta sesión sin terminar.</p><button className="plain-button" onClick={()=>setConfirmDiscard(false)}>Cancelar</button><button className="danger-button" disabled={busy} onClick={()=>void persist(p=>({...p,session:null}),()=>setConfirmDiscard(false))}>Confirmar abandono</button></div>}</section>}
    {challenges?<><Missions progress={progress} busy={busy} onClaim={fn=>void persist(fn)}/><section className="panel daily-card"><div className="section-line"><h2>Entrenamiento recomendado</h2><span>{summary.today?'✓ Hoy':'Hoy'}</span></div><h3>{daily.lesson.title}</h3><p>{daily.reason}. El ejercicio prioriza las opciones con errores recientes.</p><button className="academy-cta" disabled={busy||!!session} onClick={()=>start(daily.lesson.id,'practice')}>Iniciar práctica adaptativa</button><p className="note">El repaso suma experiencia, pero no desbloquea niveles de maestría.</p></section>
    <section className="panel"><h2>Practicar una competencia</h2><label className="field"><span>Competencia de práctica</span><select aria-label="Competencia de práctica" value={unlocked(progress,practice)?practice:LESSONS[0].id} onChange={e=>setPractice(e.target.value)}>{LESSONS.filter(l=>unlocked(progress,l.id)).map(l=><option key={l.id} value={l.id}>{l.title}</option>)}</select></label><button className="academy-cta" disabled={busy||!!session} onClick={()=>start(unlocked(progress,practice)?practice:LESSONS[0].id,'practice')}>Practicar selección</button></section>
    <section className="panel"><h2>Evaluación diagnóstica</h2><p>Comprueba cualquier nivel sin referencias ni corrección entre preguntas. Solo se acredita la habilidad examinada.</p><label className="field"><span>Competencia</span><select aria-label="Competencia" value={diagnostic} onChange={e=>setDiagnostic(e.target.value)}>{LESSONS.map(l=><option key={l.id} value={l.id}>{l.title}</option>)}</select></label><button className="academy-cta" disabled={busy||!!session} onClick={()=>start(diagnostic,'diagnostic')}>Comenzar evaluación</button></section>
    <section className="panel"><div className="section-line"><h2>Perfil auditivo</h2><strong>{summary.accuracy===null?'Sin datos':Math.round(summary.accuracy*100)+'% de aciertos'}</strong></div>{confusions.length?<><p>Confusiones más repetidas en las últimas 20 sesiones.</p><div className="confusion-list">{confusions.map(c=><div key={c.lessonId+c.expected+c.selected}><span>{c.expected} → {c.selected}</span><strong>{c.count} {c.count===1?'error':'errores'}</strong></div>)}</div></>:<p>Completa ejercicios para que Sonar pueda identificar tus confusiones.</p>}</section>
    <section className="panel reward-shop"><div className="section-line"><h2>Estudios de las mascotas</h2><strong>{summary.coins} monedas</strong></div><p>Personaliza el fondo de tus compañeras. Las monedas se ganan entrenando.</p><div className="reward-list">{COSMETICS.map(item=>{const owned=progress.rewards?.owned.includes(item.id),selected=progress.rewards?.equipped===item.id;return <button key={item.id} className={'reward-choice studio-'+item.id} aria-pressed={selected} disabled={busy||selected||!owned&&summary.coins<item.cost} onClick={()=>void persist(p=>equip(p,item.id))}><strong>{item.name}</strong><small>{selected?'Activo':owned?'Equipar':item.cost+' monedas'}</small></button>})}</div><button className="plain-button" disabled={busy||!progress.rewards?.equipped} onClick={()=>void persist(p=>equip(p,null))}>Usar estudio original</button></section></>:<>
    <World title="Rangos del espectro" lessons={LESSONS.filter(l=>l.world==='ranges')} progress={progress} start={start} busy={busy}/>
    <World title="Frecuencias exactas" lessons={LESSONS.filter(l=>l.world==='frequencies')} progress={progress} start={start} busy={busy}/>
    <World title="Ecualización" lessons={LESSONS.filter(l=>l.world==='equalization')} progress={progress} start={start} busy={busy}/>
    <World title="Feedback Hunter" lessons={LESSONS.filter(l=>l.world==='feedback')} progress={progress} start={start} busy={busy}/>
    <World title="Dinámica" lessons={LESSONS.filter(l=>l.world==='dynamics')} progress={progress} start={start} busy={busy}/>
    <World title="Reverb y Delay" lessons={LESSONS.filter(l=>l.world==='space')} progress={progress} start={start} busy={busy}/><World title="Estéreo, fase y saturación" lessons={LESSONS.filter(l=>l.world==='stereo')} progress={progress} start={start} busy={busy}/><World title="Simulación FOH" lessons={LESSONS.filter(l=>l.world==='foh')} progress={progress} start={start} busy={busy}/></>}
    <section className="panel backup"><h2>Progreso local</h2><p>Guarda una copia fuera de Sonar para recuperar tu historial si cambias de dispositivo.</p><div className="backup-actions"><button className="plain-button" onClick={exportBackup} disabled={busy}>Exportar progreso</button><label className="plain-button backup-file">Importar copia<input aria-label="Importar copia de progreso" type="file" accept="application/json,.json" disabled={busy} onChange={e=>{void readBackup(e.target.files?.[0]);e.target.value=''}}/></label></div>{backup&&<div className="discard"><p>La copia contiene {backup.results.length} resultados. Importarla reemplaza el progreso local, incluida la sesión activa.</p><button className="plain-button" onClick={()=>setBackup(null)}>Cancelar</button><button className="danger-button" disabled={busy} onClick={()=>void persist(()=>backup,()=>{setBackup(null);setLatest(null);})}>Reemplazar con la copia</button></div>}{error.includes('otra ventana')&&<button className="plain-button" onClick={load}>Recargar progreso</button>}</section>
  </div>;
  const q=session.questions[session.index];
  const correct=lesson.options.find(o=>o.id===q.correctId)!;
  const answer=session.phase==='feedback'?session.answers[session.index]:null;
  const isDiagnostic=session.mode==='diagnostic';
  const playing=report.status==='playing';
  return <CompanionsProvider value={companions(progress)}><div className="academy lesson-session">
    <div className="session-top"><button className="plain-button" disabled={busy} onClick={()=>{stop();pending.current=false;setHeard(false);setShowRoute(true)}}>← Academia</button><span>{lesson.title}</span><span>{session.phase==='learn'?'Referencias':session.index+1+'/'+session.questions.length}</span></div>
    <div className="progress-track" role="progressbar" aria-label="Respuestas completadas" aria-valuemin={0} aria-valuemax={session.questions.length} aria-valuenow={session.answers.length}><div style={{width:session.answers.length/session.questions.length*100+'%'}}/></div>
    {error&&<div className="academy-error" role="alert">{error}{error.includes('otra ventana')&&<button className="plain-button" onClick={load}>Recargar progreso</button>}</div>}
    {!isDiagnostic&&session.phase==='learn'&&<aside className="coach-tip"><strong>Consejo de {mascotName.split(' y ')[0]}</strong><p>{lessonCue(lesson)}</p></aside>}
    {!isDiagnostic&&answer&& !answer.correct&&<aside className="coach-tip"><strong>Consejo para tu próximo intento</strong><p>{answerCue(lesson,correct)}</p></aside>}
    {lesson.kind==='foh'?<FohExercise key={key} lesson={lesson} question={q} session={session} answer={answer} active={active} busy={busy} canPlay={canPlay} report={report} playFoh={playFoh} stop={stop} mascotName={mascotName} onLearn={()=>void persist(quiz)} onSubmit={id=>void persist(p=>submit(p,id))} onNext={()=>void persist(p=>next(p),p=>{if(!p.session)setLatest(p.results.at(-1)??null)})}/>:lesson.kind==='stereo'?<StereoExercise key={key} lesson={lesson} question={q} session={session} answer={answer} active={active} busy={busy} canPlay={canPlay} report={report} playStereo={playStereo} mascotName={mascotName} onLearn={()=>void persist(quiz)} onSubmit={id=>void persist(p=>submit(p,id))} onNext={()=>void persist(p=>next(p),p=>{if(!p.session)setLatest(p.results.at(-1)??null)})}/>:lesson.kind==='space'?<SpaceExercise key={key} lesson={lesson} question={q} session={session} answer={answer} active={active} busy={busy} canPlay={canPlay} report={report} playSpace={playSpace} mascotName={mascotName} onLearn={()=>void persist(quiz)} onSubmit={id=>void persist(p=>submit(p,id))} onNext={()=>void persist(p=>next(p),p=>{if(!p.session)setLatest(p.results.at(-1)??null)})}/>:lesson.kind==='dynamics'?<DynamicsExercise key={key} lesson={lesson} question={q} session={session} answer={answer} active={active} busy={busy} canPlay={canPlay} report={report} stop={stop} playDynamics={playDynamics} mascotName={mascotName} onLearn={()=>void persist(quiz)} onSubmit={id=>void persist(p=>submit(p,id))} onNext={()=>void persist(p=>next(p),p=>{if(!p.session)setLatest(p.results.at(-1)??null)})}/>:lesson.kind==='feedback'?<FeedbackExercise key={key} lesson={lesson} question={q} session={session} answer={answer} active={active} busy={busy} canPlay={canPlay} report={report} stop={stop} playFeedback={playFeedback} mascotName={mascotName} onLearn={()=>void persist(quiz)} onSubmit={id=>void persist(p=>submit(p,id))} onNext={()=>void persist(p=>next(p),p=>{if(!p.session)setLatest(p.results.at(-1)??null)})}/>:lesson.kind==='eq'?<EQExercise key={key} lesson={lesson} question={q} session={session} answer={answer} active={active} busy={busy} canPlay={canPlay} report={report} stop={stop} playEQ={playEQ} mascotName={mascotName} onLearn={()=>void persist(quiz)} onSubmit={id=>void persist(p=>submit(p,id))} onNext={()=>void persist(p=>next(p),p=>{if(!p.session)setLatest(p.results.at(-1)??null)})}/>:session.phase==='learn'?<section className="panel learning"><h1>Aprende a escucharlas.</h1><p>{lesson.description} Escucha las referencias y compáralas tantas veces como quieras.</p><div className="reference-list">{lesson.options.map(o=><button disabled={!canPlay||busy} key={o.id} onClick={()=>requestTone(o.reference)} className="reference-button"><span className="ref-play" aria-hidden>▶</span><span><strong>{o.label}</strong><small>{lesson.kind==='range'?describe(o)+' · referencia '+frequencyLabel(o.reference):'Tono de referencia'}</small><small>{listeningCue(o.reference)}</small></span></button>)}</div><button className="academy-cta" disabled={busy||!canPlay} onClick={()=>void persist(quiz)}>Comenzar ejercicio</button>{!canPlay&&<p className="note">Activa el audio y el nivel digital antes de empezar.</p>}</section>:
      <section className="panel quiz"><h1>{lesson.kind==='range'?'¿A qué región pertenece?':'¿Qué frecuencia escuchas?'}</h1><p>{answer?(isDiagnostic?'Respuesta guardada. Continúa sin pistas.':'Compara la respuesta con su referencia.'):'Reproduce el tono completo y selecciona una opción.'}</p>
        <div className="quiz-player"><div className={'signal '+(playing?'active':'')} aria-hidden>{Array.from({length:26},(_,i)=><i key={i} style={{height:(10+60*Math.abs(Math.sin(i*.43)*Math.sin(i*.86)))+'%',animationDelay:20*i+'ms'}}/>)}</div><button className="primary quiz-play" disabled={!canPlay||busy} onClick={()=>requestTone(q.frequency,!answer)}>▶ {answer?'Escuchar ejemplo':'Escuchar tono'}</button><span className="quiz-status" role="status">{report.status==='error'?'No se pudo reproducir':playing?'Reproduciendo…':heard?'Escucha completada':'Listo para escuchar'}</span></div>
        <div className="answers">{lesson.options.map(o=><button className={'answer '+(selected===o.id?'selected':'')+(answer&&!isDiagnostic&&o.id===correct.id?' correct':'')+(answer&&!isDiagnostic&&!answer.correct&&o.id===answer.optionId?' wrong':'')} key={o.id} aria-pressed={answer?answer.optionId===o.id:selected===o.id} disabled={!!answer||busy||!heard} onClick={()=>setSelected(o.id)}>{o.label}</button>)}</div>
        {answer?<div className={'feedback '+(isDiagnostic?'neutral':answer.correct?'good':'bad')}>{isDiagnostic?<h2>Respuesta registrada</h2>:<><div className="feedback-mascot"><Mascot name={mascotName} celebrating={answer.correct}/></div><h2>{answer.correct?'¡Correcto!':'Vamos a afinarlo.'}</h2><p>Era <strong>{correct.label}</strong>{lesson.kind==='range'?' ('+frequencyLabel(q.frequency)+')':''}.</p><button className="plain-button" disabled={!canPlay||busy} onClick={()=>requestTone(correct.reference)}>▶ Escuchar referencia: {frequencyLabel(correct.reference)}</button></>}<button className="academy-cta" disabled={busy} onClick={()=>void persist(p=>next(p),p=>{if(!p.session)setLatest(p.results.at(-1)??null)})}>{session.index+1===session.questions.length?'Ver resultado':'Siguiente'}</button></div>:
        <button className="academy-cta" disabled={!selected||!heard||busy} onClick={()=>{if(selected)void persist(p=>submit(p,selected))}}>Comprobar respuesta</button>}
      </section>}
  </div></CompanionsProvider>
}
