import {useEffect,useRef,useState} from 'react';
import {assessCorrection,CUTS,FEEDBACK_FREQUENCIES,QS,type FeedbackScene} from '../audio/feedback';
import type {EQ} from '../audio/dsp';
import type {EngineReport} from '../audio/engine';
import type {Lesson,Question} from './curriculum';
import type {Answer,Session} from './progress';
import {correctionId,correctionLesson,feedbackQuestion,parseCorrection,sceneFor,suggestedCorrection} from './feedback';
import {Mascot} from '../identity/Home';
export type PlayFeedback=(scene:FeedbackScene,adjustment:readonly EQ[]|undefined,variant:'A'|'B')=>void;
type Props={lesson:Lesson;question:Question;session:Session;answer:Answer|null;active:boolean;busy:boolean;canPlay:boolean;report:EngineReport;playFeedback:PlayFeedback;stop:()=>void;mascotName:string;onLearn:()=>void;onSubmit:(id:string)=>void;onNext:()=>void};
export function FeedbackExercise({lesson,question,session,answer,active,busy,canPlay,report,playFeedback,stop,mascotName,onLearn,onSubmit,onNext}:Props){
 const correction=correctionLesson(lesson),diagnostic=session.mode==='diagnostic',scene=sceneFor(lesson,question);
 const [selected,setSelected]=useState<string|null>(null),[heardA,setHeardA]=useState(false),[heardB,setHeardB]=useState(false);
 const [filters,setFilters]=useState<EQ[]>(()=>Array.from({length:lesson.id==='fb4'?2:1},(_,i)=>({frequency:i?1000:500,gainDb:-6,q:6})));
 const pending=useRef<'A'|'B'|null>(null);
 useEffect(()=>{if(!active){pending.current=null;setHeardA(false);setHeardB(false);setSelected(null);}},[active]);
 useEffect(()=>{if(!active)return;if(report.status==='idle'||report.status==='error'){
  if(report.status==='idle'&&report.metrics&&pending.current){if(pending.current==='A')setHeardA(true);else setHeardB(true);}
  pending.current=null;
 }},[report,active]);
 const candidate=correction?(answer?parseCorrection(lesson,answer.optionId):filters):undefined;
 const playing=report.status==='playing',selection=correction?correctionId(filters):selected;
 function play(variant:'A'|'B'){
  if(!active||!canPlay||busy)return;
  pending.current=answer?null:variant;playFeedback(scene,candidate,variant);
 }
 function change(i:number,field:'frequency'|'gainDb'|'q',value:number){pending.current=null;stop();setHeardB(false);setFilters(old=>old.map((f,j)=>i===j?{...f,[field]:value}:f));}
 if(session.phase==='learn')return <section className="panel learning"><h1>Aprende a identificar el feedback.</h1><p>{lesson.description} Sonar simula tonos que aparecen suavemente sobre ruido, sin micrófono ni realimentación acústica.</p>
  {correction&&<p className="note">Busca una atenuación entre 7,5 y 14 dB en cada resonancia y evita más de 1,5 dB de recorte a media octava. Un Q alto protege mejor el resto de la señal. Los criterios son del simulador, no una receta fija de ajuste en directo.</p>}
  <div className="reference-list">{lesson.options.map(o=>{const ex=sceneFor(lesson,feedbackQuestion(o.id,()=>.17));const eq=correction?suggestedCorrection(ex):undefined;return <div className="eq-reference" key={o.id}><strong>{o.label}</strong><div className="eq-buttons"><button className="plain-button" disabled={!canPlay||busy} onClick={()=>playFeedback(ex,eq,'A')}>▶ {correction?'Sin corregir':'Limpio'}</button><button className="primary" disabled={!canPlay||busy} onClick={()=>playFeedback(ex,eq,'B')}>▶ {correction?'Corregido':'Simulación'}</button></div></div>})}</div>
  <button className="academy-cta" disabled={!canPlay||busy} onClick={onLearn}>Comenzar ejercicio</button>{!canPlay&&<p className="note">Activa el audio y el nivel digital antes de empezar.</p>}</section>;
 const assessment=answer&&correction&&!diagnostic?assessCorrection(scene,candidate!):null;
 return <section className="panel quiz feedback-quiz"><h1>{lesson.title}</h1><p>{lesson.description}</p><p className="note">{session.mode==='practice'?'Dificultad: '+['inicial','media','alta'][question.feedback!.difficulty]+' · ':''}Escucha A y B completos. Simulación a nivel acotado, sin acople real.</p>
  <div className="quiz-player"><div className={'signal '+(playing?'active':'')} aria-hidden>{Array.from({length:26},(_,i)=><i key={i} style={{height:(10+60*Math.abs(Math.sin(i*.43)*Math.sin(i*.86)))+'%',animationDelay:20*i+'ms'}}/>)}</div>
   <div className="eq-buttons"><button className="primary" disabled={!canPlay||busy} onClick={()=>play('A')}>▶ A · {correction?'Sin corregir':'Limpio'}</button><button className="primary" disabled={!canPlay||busy} onClick={()=>play('B')}>▶ B · {correction?'Tu corrección':'Simulación'}</button></div>
   <span className="quiz-status" role="status">{report.status==='error'?'No se pudo reproducir':playing?'Reproduciendo '+report.variant+'…':(heardA?'✓ A':'A pendiente')+' · '+(heardB?'✓ B':'B pendiente')}</span></div>
  {correction?<div className="feedback-filters">{candidate!.map((f,i)=><fieldset className="feedback-band" key={i}><legend>Banda {i+1}</legend><div className="match-controls">
   <label className="field"><span>Frecuencia</span><select aria-label={'Frecuencia banda '+(i+1)} disabled={!!answer||busy} value={f.frequency} onChange={e=>change(i,'frequency',Number(e.target.value))}>{FEEDBACK_FREQUENCIES.map(v=><option key={v} value={v}>{v} Hz</option>)}</select></label>
   <label className="field"><span>Atenuación</span><select aria-label={'Atenuación banda '+(i+1)} disabled={!!answer||busy} value={f.gainDb} onChange={e=>change(i,'gainDb',Number(e.target.value))}>{CUTS.map(v=><option key={v} value={v}>{v} dB</option>)}</select></label>
   <label className="field"><span>Factor Q</span><select aria-label={'Q banda '+(i+1)} disabled={!!answer||busy} value={f.q} onChange={e=>change(i,'q',Number(e.target.value))}>{QS.map(v=><option key={v} value={v}>{v}</option>)}</select></label>
  </div></fieldset>)}</div>:<div className="answers">{lesson.options.map(o=><button key={o.id} className={'answer '+(selection===o.id?'selected':'')+(answer&&!diagnostic&&o.id===question.correctId?' correct':'')+(answer&&!diagnostic&&!answer.correct&&o.id===answer.optionId?' wrong':'')} aria-pressed={answer?answer.optionId===o.id:selection===o.id} disabled={!!answer||busy||!heardA||!heardB} onClick={()=>setSelected(o.id)}>{o.label}</button>)}</div>}
  {answer?<div className={'feedback '+(diagnostic?'neutral':answer.correct?'good':'bad')}>{diagnostic?<h2>Respuesta registrada</h2>:<><div className="feedback-mascot"><Mascot name={mascotName} celebrating={answer.correct}/></div><h2>{answer.correct?'¡Correcto!':'Vamos a afinarlo.'}</h2><p>{scene.frequencies.length?'Resonancia'+(scene.frequencies.length>1?'s':'')+': '+scene.frequencies.join(' + ')+' Hz.':'Sin resonancia.'}</p>
   {assessment&&<><div className="feedback-metrics">{assessment.attenuation.map((v,i)=><p key={i}>{scene.frequencies[i]} Hz: <strong>{v.toFixed(1)} dB</strong> de reducción (objetivo 7,5–14 dB)</p>)}<p>Recorte vecino máximo: <strong>{assessment.collateral.toFixed(1)} dB</strong> (objetivo ≤1,5 dB).</p></div><button className="plain-button" disabled={!canPlay||busy} onClick={()=>playFeedback(scene,suggestedCorrection(scene),'B')}>▶ Escuchar una corrección de referencia</button></>}</>}
   <button className="academy-cta" disabled={busy} onClick={onNext}>{session.index+1===session.questions.length?'Ver resultado':'Siguiente'}</button></div>:<button className="academy-cta" disabled={!selection||!heardA||!heardB||busy||!canPlay||playing||report.status==='preparing'} onClick={()=>{if(selection)onSubmit(selection)}}>Comprobar respuesta</button>}
 </section>;
}
