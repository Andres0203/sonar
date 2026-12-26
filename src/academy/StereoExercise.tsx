import {useEffect,useMemo,useRef,useState} from 'react';
import type {EngineReport} from '../audio/engine';
import type {StereoScene} from '../audio/stereo';
import type {Lesson,Question} from './curriculum';
import type {Answer,Session} from './progress';
import {stereoExample,stereoQuestion} from './stereo';
import {Mascot} from '../identity/Home';
export type PlayStereo=(scene:StereoScene,variant:'A'|'B')=>void;
type Props={lesson:Lesson;question:Question;session:Session;answer:Answer|null;active:boolean;busy:boolean;canPlay:boolean;report:EngineReport;playStereo:PlayStereo;mascotName:string;onLearn:()=>void;onSubmit:(id:string)=>void;onNext:()=>void};
export function StereoExercise({lesson,question,session,answer,active,busy,canPlay,report,playStereo,mascotName,onLearn,onSubmit,onNext}:Props){
 const diagnostic=session.mode==='diagnostic';
 const [selected,setSelected]=useState<string|null>(null),[heardA,setHeardA]=useState(false),[heardB,setHeardB]=useState(false);
 const pending=useRef<'A'|'B'|null>(null);
 useEffect(()=>{if(!active){pending.current=null;setHeardA(false);setHeardB(false);setSelected(null);}},[active]);
 useEffect(()=>{if(!active)return;if(report.status==='idle'||report.status==='error'){
  if(report.status==='idle'&&report.metrics&&pending.current){if(pending.current==='A')setHeardA(true);else setHeardB(true);}
  pending.current=null;
 }},[report,active]);
 const example=useMemo(()=>stereoExample(lesson,question),[lesson,question]);
 const playing=report.status==='playing';
 const stereoRequired=["st1","st2","st3","st5"].includes(lesson.id);
 const mono=lesson.id==="st5";
 const aLabel=mono?"Estéreo":"Referencia", bLabel=mono?"Suma mono":"Prueba";
 function play(variant:'A'|'B'){
  if(!active||!canPlay||busy)return;
  pending.current=answer?null:variant;playStereo(example.scene,variant);
 }
 if(session.phase==='learn')return <section className="panel learning"><h1>Aprende a escuchar estéreo y saturación.</h1><p>{lesson.description} Compara las referencias antes de responder.</p>
  <p className="note">{stereoRequired?"Usa dos canales separados y comprueba que la salida no esté configurada en mono. Si tu equipo no permite distinguir los canales, pospón esta competencia. ":""}{mono?"Se conserva la pérdida de nivel al sumar L y R.":"RMS digital igualado; misma duración y fuente."}</p>
  <div className="reference-list">{lesson.options.map(o=>{const e=stereoExample(lesson,stereoQuestion(o.id,()=>.17));return <div className="eq-reference" key={o.id}><strong>{o.label}</strong><p className="note">{e.hint}</p><div className="eq-buttons"><button className="plain-button" disabled={!canPlay||busy} onClick={()=>playStereo(e.scene,'A')}>▶ A · {aLabel}</button><button className="primary" disabled={!canPlay||busy} onClick={()=>playStereo(e.scene,'B')}>▶ B · {bLabel}</button></div></div>})}</div>
  <button className="academy-cta" disabled={!canPlay||busy} onClick={onLearn}>Comenzar ejercicio</button>{!canPlay&&<p className="note">Activa el audio y el nivel digital antes de empezar.</p>}</section>;
 return <section className="panel quiz stereo-quiz"><h1>{lesson.title}</h1><p>{example.hint}</p><p className="note">{session.mode==='practice'?'Dificultad: '+['inicial','media','alta'][question.stereo!.difficulty]+' · ':''}{mono?"Pérdida de nivel de la suma conservada.":"RMS digital igualado."} Escucha A y B completos. {stereoRequired?"Recomendamos audífonos estéreo o dos altavoces separados. Si no distingues ambos canales, pospón el ejercicio.":""}</p>
  <div className="quiz-player"><div className={'signal '+(playing?'active':'')} aria-hidden>{Array.from({length:26},(_,i)=><i key={i} style={{height:(10+60*Math.abs(Math.sin(i*.43)*Math.sin(i*.86)))+'%',animationDelay:20*i+'ms'}}/>)}</div>
   <div className="eq-buttons"><button className="primary" disabled={!canPlay||busy} onClick={()=>play('A')}>▶ A · {aLabel}</button><button className="primary" disabled={!canPlay||busy} onClick={()=>play('B')}>▶ B · {bLabel}</button></div>
   <span className="quiz-status" role="status">{report.status==='error'?'No se pudo reproducir':playing?'Reproduciendo '+report.variant+'…':(heardA?'✓ A':'A pendiente')+' · '+(heardB?'✓ B':'B pendiente')}</span>
  </div>
  <div className="answers">{lesson.options.map(o=><button key={o.id} className={'answer '+(selected===o.id?'selected':'')+(answer&&!diagnostic&&o.id===question.correctId?' correct':'')+(answer&&!diagnostic&&!answer.correct&&o.id===answer.optionId?' wrong':'')} aria-pressed={answer?answer.optionId===o.id:selected===o.id} disabled={!!answer||busy||!heardA||!heardB} onClick={()=>setSelected(o.id)}>{o.label}</button>)}</div>
  {answer?<div className={'feedback '+(diagnostic?'neutral':answer.correct?'good':'bad')}>{diagnostic?<h2>Respuesta registrada</h2>:<><div className="feedback-mascot"><Mascot name={mascotName} celebrating={answer.correct}/></div><h2>{answer.correct?'¡Correcto!':'Vamos a afinarlo.'}</h2><p>Era <strong>{lesson.options.find(o=>o.id===question.correctId)!.label}</strong>.</p>
   <div className="feedback-metrics"><p>{lesson.id==='st3'?'La polaridad invierte el signo de un canal; no equivale a retardar la señal.':lesson.id==='st4'?'La suma de copias retardadas crea cancelaciones periódicas en frecuencia.':mono?'La suma mono elimina el componente lateral; no se compensa su pérdida de energía.':lesson.id==='st6'||lesson.id==='st7'?'La no linealidad modifica la forma de onda y añade armónicos.':'Compara la distribución de energía entre ambos canales.'}</p></div>
   </>}
   <button className="academy-cta" disabled={busy} onClick={onNext}>{session.index+1===session.questions.length?'Ver resultado':'Siguiente'}</button></div>:<button className="academy-cta" disabled={!selected||!heardA||!heardB||busy||!canPlay||playing||report.status==='preparing'} onClick={()=>{if(selected)onSubmit(selected)}}>Comprobar respuesta</button>}
 </section>;
}
