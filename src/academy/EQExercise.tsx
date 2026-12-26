import {useEffect,useRef,useState} from 'react';
import type {EQ,SourceSpec} from '../audio/dsp';
import type {EngineReport} from '../audio/engine';
import type {Lesson,Question} from './curriculum';
import type {Answer,Session} from './progress';
import {candidateFor,eqExample,eqQuestion,matchId,MATCH_FREQUENCIES,MATCH_GAINS,MATCH_QS} from './eq';
import {Mascot} from '../identity/Home';
export type PlayEQ=(source:SourceSpec,eq:EQ|undefined,variant:'A'|'B',reference?:EQ)=>void;
type Props={lesson:Lesson;question:Question;session:Session;answer:Answer|null;active:boolean;busy:boolean;canPlay:boolean;report:EngineReport;playEQ:PlayEQ;stop:()=>void;mascotName:string;onLearn:()=>void;onSubmit:(id:string)=>void;onNext:()=>void};
export function EQExercise({lesson,question,session,answer,active,busy,canPlay,report,playEQ,stop,mascotName,onLearn,onSubmit,onNext}:Props){
 const match=lesson.id==='eq6',diagnostic=session.mode==='diagnostic';
 const [selected,setSelected]=useState<string|null>(null),[heardA,setHeardA]=useState(false),[heardB,setHeardB]=useState(false);
 const [frequency,setFrequency]=useState<number>(MATCH_FREQUENCIES[0]),[gain,setGain]=useState<number>(MATCH_GAINS[0]),[q,setQ]=useState<number>(MATCH_QS[0]);
 const pending=useRef<'A'|'B'|null>(null);
 useEffect(()=>{if(!active){pending.current=null;setHeardA(false);setHeardB(false);setSelected(null);}},[active]);
 useEffect(()=>{if(!active)return;if(report.status==='idle'||report.status==='error'){
  if(report.status==='idle'&&report.metrics&&pending.current){if(pending.current==='A')setHeardA(true);else setHeardB(true);}
  pending.current=null;
 }},[report,active]);
 const example=eqExample(lesson,question),candidate=match?candidateFor(answer?.optionId??matchId(frequency,gain,q)):undefined;
 const playing=report.status==='playing';
 function play(variant:'A'|'B'){
  if(!active||!canPlay||busy)return;
  pending.current=answer?null:variant;
  playEQ(example.source,match?candidate:example.target,variant,match?example.target:undefined);
 }
 function change(fn:()=>void){pending.current=null;stop();setHeardB(false);fn();}
 if(session.phase==='learn'){
  // Separate deterministic examples; labels are shown only in learning mode.
  const references=lesson.options;
  return <section className="panel learning"><h1>Aprende a escuchar el EQ.</h1><p>{lesson.description} Compara cada referencia B con A sin procesar. El nivel RMS digital se iguala.</p>
   <div className="reference-list">{references.map(o=>{const e=eqExample(lesson,eqQuestion(o.id,()=>.17));return <div className="eq-reference" key={o.id}><strong>{o.label}</strong><div className="eq-buttons"><button className="plain-button" disabled={!canPlay||busy} onClick={()=>{pending.current=null;playEQ(e.source,e.target,'A')}}>▶ A · Original</button><button className="primary" disabled={!canPlay||busy} onClick={()=>{pending.current=null;playEQ(e.source,e.target,'B')}}>▶ B · EQ</button></div></div>})}</div>
   <button className="academy-cta" disabled={!canPlay||busy} onClick={onLearn}>Comenzar ejercicio</button>{!canPlay&&<p className="note">Activa el audio y el nivel digital antes de empezar.</p>}</section>;
 }
 const selection=match?matchId(frequency,gain,q):selected;
 return <section className="panel quiz eq-quiz"><h1>{lesson.title}</h1><p>{example.hint}</p><p className="note">{session.mode==='practice'?'Práctica adaptativa · dificultad '+['inicial','media','alta'][question.eq!.difficulty]+' · ':''}RMS igualado; escucha A y B completos antes de responder.</p>
  <div className="quiz-player"><div className={'signal '+(playing?'active':'')} aria-hidden>{Array.from({length:26},(_,i)=><i key={i} style={{height:(10+60*Math.abs(Math.sin(i*.43)*Math.sin(i*.86)))+'%',animationDelay:20*i+'ms'}}/>)}</div>
   <div className="eq-buttons"><button className="primary" disabled={!canPlay||busy} onClick={()=>play('A')}>▶ A · {match?'Referencia':'Original'}</button><button className="primary" disabled={!canPlay||busy} onClick={()=>play('B')}>▶ B · {match?'Tu ajuste':'Procesada'}</button></div>
   <span className="quiz-status" role="status">{report.status==='error'?'No se pudo reproducir':playing?'Reproduciendo '+report.variant+'…':(heardA?'✓ A':'A pendiente')+' · '+(heardB?'✓ B':'B pendiente')}</span>
  </div>
  {match?<div className="match-controls">
   <label className="field"><span>Frecuencia</span><select aria-label="Frecuencia" disabled={!!answer||busy} value={answer?candidate!.frequency:frequency} onChange={e=>change(()=>setFrequency(Number(e.target.value)))}>{MATCH_FREQUENCIES.map(f=><option key={f} value={f}>{f} Hz</option>)}</select></label>
   <label className="field"><span>Ganancia</span><select aria-label="Ganancia" disabled={!!answer||busy} value={answer?candidate!.gainDb:gain} onChange={e=>change(()=>setGain(Number(e.target.value)))}>{MATCH_GAINS.map(g=><option key={g} value={g}>{g>0?'+':''}{g} dB</option>)}</select></label>
   <label className="field"><span>Factor Q</span><select aria-label="Factor Q" disabled={!!answer||busy} value={answer?candidate!.q:q} onChange={e=>change(()=>setQ(Number(e.target.value)))}>{MATCH_QS.map(v=><option key={v} value={v}>{v}</option>)}</select></label>
  </div>:<div className="answers">{lesson.options.map(o=><button key={o.id} className={'answer '+(selection===o.id?'selected':'')+(answer&&!diagnostic&&o.id===question.correctId?' correct':'')+(answer&&!diagnostic&&!answer.correct&&o.id===answer.optionId?' wrong':'')} aria-pressed={answer?answer.optionId===o.id:selection===o.id} disabled={!!answer||busy||!heardA||!heardB} onClick={()=>setSelected(o.id)}>{o.label}</button>)}</div>}
  {answer?<div className={'feedback '+(diagnostic?'neutral':answer.correct?'good':'bad')}>{diagnostic?<h2>Respuesta registrada</h2>:<><div className="feedback-mascot"><Mascot name={mascotName} celebrating={answer.correct}/></div><h2>{answer.correct?'¡Correcto!':'Vamos a afinarlo.'}</h2><p>Era <strong>{lesson.options.find(o=>o.id===question.correctId)!.label}</strong>.</p>{match&&<button className="plain-button" disabled={!canPlay||busy} onClick={()=>{pending.current=null;playEQ(example.source,example.target,'B',example.target)}}>▶ Escuchar ajuste correcto</button>}</>}
   <button className="academy-cta" disabled={busy} onClick={onNext}>{session.index+1===session.questions.length?'Ver resultado':'Siguiente'}</button></div>:<button className="academy-cta" disabled={!selection||!heardA||!heardB||busy||!canPlay||playing||report.status==='preparing'} onClick={()=>{if(selection)onSubmit(selection)}}>Comprobar respuesta</button>}
 </section>;
}
