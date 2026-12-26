import {useEffect,useMemo,useRef,useState} from 'react';
import type {EngineReport} from '../audio/engine';
import {prepareDynamics,type DynamicsScene} from '../audio/dynamics';
import type {Lesson,Question} from './curriculum';
import type {Answer,Session} from './progress';
import {dynamicsExample,dynamicsQuestion} from './dynamics';
import {Mascot} from '../identity/Home';
export type PlayDynamics=(scene:DynamicsScene,makeup:number|undefined,variant:'A'|'B')=>void;
type Props={lesson:Lesson;question:Question;session:Session;answer:Answer|null;active:boolean;busy:boolean;canPlay:boolean;report:EngineReport;playDynamics:PlayDynamics;stop:()=>void;mascotName:string;onLearn:()=>void;onSubmit:(id:string)=>void;onNext:()=>void};
export function DynamicsExercise({lesson,question,session,answer,active,busy,canPlay,report,playDynamics,stop,mascotName,onLearn,onSubmit,onNext}:Props){
 const manual=lesson.id==='dy8',diagnostic=session.mode==='diagnostic';
 const [selected,setSelected]=useState<string|null>(null),[heardA,setHeardA]=useState(false),[heardB,setHeardB]=useState(false),[makeup,setMakeup]=useState('3');
 const pending=useRef<'A'|'B'|null>(null);
 useEffect(()=>{if(!active){pending.current=null;setHeardA(false);setHeardB(false);setSelected(null);}},[active]);
 useEffect(()=>{if(!active)return;if(report.status==='idle'||report.status==='error'){
  if(report.status==='idle'&&report.metrics&&pending.current){if(pending.current==='A')setHeardA(true);else setHeardB(true);}
  pending.current=null;
 }},[report,active]);
 const example=useMemo(()=>dynamicsExample(lesson,question),[lesson,question]);
 const candidate=manual?Number(answer?.optionId??makeup):undefined;
 const details=useMemo(()=>answer&&!diagnostic?prepareDynamics(48000,example.scene,candidate):null,[answer,diagnostic,example,candidate]);
 const playing=report.status==='playing';
 function play(variant:'A'|'B'){
  if(!active||!canPlay||busy)return;
  pending.current=answer?null:variant;playDynamics(example.scene,candidate,variant);
 }
 if(session.phase==='learn')return <section className="panel learning"><h1>Aprende a escuchar la dinámica.</h1><p>{lesson.description} Escucha A (original) y B (procesada). Los ejemplos son señales sintéticas con transitorios y pasajes suaves, no grabaciones.</p>
  <p className="note">{manual?'En esta lección la compensación es manual; compara cada ejemplo con y sin makeup.':lesson.id==='dy6'?'Sin compensación: escucha la diferencia de nivel sostenido.':'RMS digital igualado para comparar la dinámica, no la diferencia global de nivel.'}</p>
  <div className="reference-list">{lesson.options.map(o=>{const e=dynamicsExample(lesson,dynamicsQuestion(o.id,()=>.17));return <div className="eq-reference" key={o.id}><strong>{o.label}</strong><p className="note">{e.hint}</p><div className="eq-buttons"><button className="plain-button" disabled={!canPlay||busy} onClick={()=>playDynamics(e.scene,manual?0:undefined,'A')}>▶ A · Original</button><button className="primary" disabled={!canPlay||busy} onClick={()=>playDynamics(e.scene,manual?Number(o.id):undefined,'B')}>▶ B · {manual?'Compensada':'Procesada'}</button></div>{manual&&<button className="plain-button" disabled={!canPlay||busy} onClick={()=>playDynamics(e.scene,0,'B')}>▶ Sin makeup</button>}</div>})}</div>
  <button className="academy-cta" disabled={!canPlay||busy} onClick={onLearn}>Comenzar ejercicio</button>{!canPlay&&<p className="note">Activa el audio y el nivel digital antes de empezar.</p>}</section>;
 const selection=manual?makeup:selected;
 return <section className="panel quiz dynamics-quiz"><h1>{lesson.title}</h1><p>{example.hint}</p><p className="note">{session.mode==='practice'?'Dificultad: '+['inicial','media','alta'][question.dynamics!.difficulty]+' · ':''}{example.scene.matchRms?'RMS igualado.':'Sin igualación automática.'} Escucha A y B completos.</p>
  <div className="quiz-player"><div className={'signal '+(playing?'active':'')} aria-hidden>{Array.from({length:26},(_,i)=><i key={i} style={{height:(10+60*Math.abs(Math.sin(i*.43)*Math.sin(i*.86)))+'%',animationDelay:20*i+'ms'}}/>)}</div>
   <div className="eq-buttons"><button className="primary" disabled={!canPlay||busy} onClick={()=>play('A')}>▶ A · Original</button><button className="primary" disabled={!canPlay||busy} onClick={()=>play('B')}>▶ B · {manual?'Tu ajuste':'Procesada'}</button></div>
   <span className="quiz-status" role="status">{report.status==='error'?'No se pudo reproducir':playing?'Reproduciendo '+report.variant+'…':(heardA?'✓ A':'A pendiente')+' · '+(heardB?'✓ B':'B pendiente')}</span>
  </div>
  {manual?<label className="field"><span>Ganancia de compensación</span><select aria-label="Ganancia de compensación" value={answer?.optionId??makeup} disabled={!!answer||busy} onChange={e=>{pending.current=null;stop();setHeardB(false);setMakeup(e.target.value)}}>{lesson.options.map(o=><option key={o.id} value={o.id}>+{o.label}</option>)}</select></label>:<div className="answers">{lesson.options.map(o=><button key={o.id} className={'answer '+(selection===o.id?'selected':'')+(answer&&!diagnostic&&o.id===question.correctId?' correct':'')+(answer&&!diagnostic&&!answer.correct&&o.id===answer.optionId?' wrong':'')} aria-pressed={answer?answer.optionId===o.id:selection===o.id} disabled={!!answer||busy||!heardA||!heardB} onClick={()=>setSelected(o.id)}>{o.label}</button>)}</div>}
  {answer?<div className={'feedback '+(diagnostic?'neutral':answer.correct?'good':'bad')}>{diagnostic?<h2>Respuesta registrada</h2>:<><div className="feedback-mascot"><Mascot name={mascotName} celebrating={answer.correct}/></div><h2>{answer.correct?'¡Correcto!':'Vamos a afinarlo.'}</h2><p>Era <strong>{lesson.options.find(o=>o.id===question.correctId)!.label}</strong>.</p>
   {details&&<div className="feedback-metrics"><p>Reducción de ganancia máxima: <strong>{details.peakReductionDb.toFixed(1)} dB</strong></p><p>Pérdida RMS previa al makeup: <strong>{details.rawRmsLossDb.toFixed(1)} dB</strong></p><p>Compensación aplicada: <strong>{details.makeupDb.toFixed(1)} dB</strong></p><small>Medición del ejemplo a 48 kHz; no equivale a sonoridad percibida.</small></div>}
   {manual&&<button className="plain-button" disabled={!canPlay||busy} onClick={()=>playDynamics(example.scene,Number(question.correctId),'B')}>▶ Escuchar compensación correcta</button>}</>}
   <button className="academy-cta" disabled={busy} onClick={onNext}>{session.index+1===session.questions.length?'Ver resultado':'Siguiente'}</button></div>:<button className="academy-cta" disabled={!selection||!heardA||!heardB||busy||!canPlay||playing||report.status==='preparing'} onClick={()=>{if(selection)onSubmit(selection)}}>Comprobar respuesta</button>}
 </section>;
}
