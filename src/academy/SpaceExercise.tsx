import {useEffect,useMemo,useRef,useState} from 'react';
import type {EngineReport} from '../audio/engine';
import type {SpaceScene} from '../audio/space';
import type {Lesson,Question} from './curriculum';
import type {Answer,Session} from './progress';
import {spaceExample,spaceQuestion} from './space';
import {Mascot} from '../identity/Home';
export type PlaySpace=(scene:SpaceScene,variant:'A'|'B')=>void;
type Props={lesson:Lesson;question:Question;session:Session;answer:Answer|null;active:boolean;busy:boolean;canPlay:boolean;report:EngineReport;playSpace:PlaySpace;mascotName:string;onLearn:()=>void;onSubmit:(id:string)=>void;onNext:()=>void};
export function SpaceExercise({lesson,question,session,answer,active,busy,canPlay,report,playSpace,mascotName,onLearn,onSubmit,onNext}:Props){
 const diagnostic=session.mode==='diagnostic';
 const [selected,setSelected]=useState<string|null>(null),[heardA,setHeardA]=useState(false),[heardB,setHeardB]=useState(false);
 const pending=useRef<'A'|'B'|null>(null);
 useEffect(()=>{if(!active){pending.current=null;setHeardA(false);setHeardB(false);setSelected(null);}},[active]);
 useEffect(()=>{if(!active)return;if(report.status==='idle'||report.status==='error'){
  if(report.status==='idle'&&report.metrics&&pending.current){if(pending.current==='A')setHeardA(true);else setHeardB(true);}
  pending.current=null;
 }},[report,active]);
 const example=useMemo(()=>spaceExample(lesson,question),[lesson,question]);
 const playing=report.status==='playing';
 const s=example.scene.settings;
 function play(variant:'A'|'B'){
  if(!active||!canPlay||busy)return;
  pending.current=answer?null:variant;playSpace(example.scene,variant);
 }
 if(session.phase==='learn')return <section className="panel learning"><h1>Aprende a escuchar el espacio.</h1><p>{lesson.description} Compara la señal seca con la procesada y escucha hasta que desaparezca la cola. Los espacios son simulaciones mono, no grabaciones de salas reales.</p>
  <p className="note">RMS digital igualado; misma duración y fuente. La mezcla wet/dry es lineal sobre una ruta wet normalizada.</p>
  <div className="reference-list">{lesson.options.map(o=>{const e=spaceExample(lesson,spaceQuestion(o.id,()=>.17));return <div className="eq-reference" key={o.id}><strong>{o.label}</strong><p className="note">{e.hint}</p><div className="eq-buttons"><button className="plain-button" disabled={!canPlay||busy} onClick={()=>playSpace(e.scene,'A')}>▶ A · Seca</button><button className="primary" disabled={!canPlay||busy} onClick={()=>playSpace(e.scene,'B')}>▶ B · Procesada</button></div></div>})}</div>
  <button className="academy-cta" disabled={!canPlay||busy} onClick={onLearn}>Comenzar ejercicio</button>{!canPlay&&<p className="note">Activa el audio y el nivel digital antes de empezar.</p>}</section>;
 return <section className="panel quiz space-quiz"><h1>{lesson.title}</h1><p>{example.hint}</p><p className="note">{session.mode==='practice'?'Dificultad: '+['inicial','media','alta'][question.space!.difficulty]+' · ':''}RMS igualado. Escucha A y B completos, incluida la cola.</p>
  <div className="quiz-player"><div className={'signal '+(playing?'active':'')} aria-hidden>{Array.from({length:26},(_,i)=><i key={i} style={{height:(10+60*Math.abs(Math.sin(i*.43)*Math.sin(i*.86)))+'%',animationDelay:20*i+'ms'}}/>)}</div>
   <div className="eq-buttons"><button className="primary" disabled={!canPlay||busy} onClick={()=>play('A')}>▶ A · Seca</button><button className="primary" disabled={!canPlay||busy} onClick={()=>play('B')}>▶ B · Procesada</button></div>
   <span className="quiz-status" role="status">{report.status==='error'?'No se pudo reproducir':playing?'Reproduciendo '+report.variant+'…':(heardA?'✓ A':'A pendiente')+' · '+(heardB?'✓ B':'B pendiente')}</span>
  </div>
  <div className="answers">{lesson.options.map(o=><button key={o.id} className={'answer '+(selected===o.id?'selected':'')+(answer&&!diagnostic&&o.id===question.correctId?' correct':'')+(answer&&!diagnostic&&!answer.correct&&o.id===answer.optionId?' wrong':'')} aria-pressed={answer?answer.optionId===o.id:selected===o.id} disabled={!!answer||busy||!heardA||!heardB} onClick={()=>setSelected(o.id)}>{o.label}</button>)}</div>
  {answer?<div className={'feedback '+(diagnostic?'neutral':answer.correct?'good':'bad')}>{diagnostic?<h2>Respuesta registrada</h2>:<><div className="feedback-mascot"><Mascot name={mascotName} celebrating={answer.correct}/></div><h2>{answer.correct?'¡Correcto!':'Vamos a afinarlo.'}</h2><p>Era <strong>{lesson.options.find(o=>o.id===question.correctId)!.label}</strong>.</p>
   {s.kind!=='dry'&&<div className="feedback-metrics">{s.kind==='reverb'?<><p>Perfil: <strong>{s.room}</strong> · decay nominal de graves <strong>{s.decay.toFixed(2)} s</strong></p><p>Pre-delay: <strong>{s.preDelayMs} ms</strong> · damping <strong>{Math.round(s.damping*100)}%</strong></p><p>Decay nominal de agudos: <strong>{(s.decay*(1-.75*s.damping)).toFixed(2)} s</strong></p></>:<p>Delay: <strong>{s.delayMs} ms</strong> · feedback <strong>{Math.round(s.feedback*100)}%</strong></p>}<p>Mezcla wet: <strong>{Math.round(s.mix*100)}%</strong></p><small>Parámetros del modelo sintético, no medición de un recinto real.</small></div>}
   </>}
   <button className="academy-cta" disabled={busy} onClick={onNext}>{session.index+1===session.questions.length?'Ver resultado':'Siguiente'}</button></div>:<button className="academy-cta" disabled={!selected||!heardA||!heardB||busy||!canPlay||playing||report.status==='preparing'} onClick={()=>{if(selected)onSubmit(selected)}}>Comprobar respuesta</button>}
 </section>;
}
