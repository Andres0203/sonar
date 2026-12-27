import {useEffect,useMemo,useState} from 'react';
import type {Progress,Mode} from './progress';
import {learningProfile,personalizedPlan,weaknessMap,WORLD_NAMES} from './learningPlan';
export function LearningPlan({progress,busy,start}:{progress:Progress;busy:boolean;start:(id:string,mode:Mode)=>void}){
 const [scope,setScope]=useState<'all'|'due'|'weak'>('all');
 const [clock,setClock]=useState(()=>Date.now());useEffect(()=>{const tick=()=>setClock(Date.now()),timer=setInterval(tick,60000);window.addEventListener('focus',tick);return()=>{clearInterval(timer);window.removeEventListener('focus',tick)}},[]);
 const profile=useMemo(()=>learningProfile(progress,new Date(clock)),[progress,clock]);
 const plan=personalizedPlan(profile,new Date(clock)),map=weaknessMap(profile);
 const rows=profile.filter(s=>s.attempts&& (scope==='all'||scope==='due'&&s.due||scope==='weak'&&s.weak)).sort((a,b)=>Number(b.due)-Number(a.due)||(a.accuracy??1)-(b.accuracy??1));
 const disabled=busy||!!progress.session;
 return <section className="panel training-plan"><h2>Tu plan de escucha</h2><p>Repasos programados por resultados, con intervalos de 1, 3, 7, 14 y 30 días. Los errores acortan el intervalo.</p>
 {plan.length?<div className="plan-list">{plan.map(({skill:s,reason},i)=><article key={s.lesson.id} className="plan-card"><div><strong>{s.lesson.title}</strong><small>{reason}{s.accuracy!==null?' · '+Math.round(s.accuracy*100)+'% reciente':''}</small>{s.labels.length>0&&<small>Escucha especialmente: {s.labels.slice(0,2).map(o=>o.label).join(', ')}</small>}</div><button className={i===0?'primary':'plain-button'} disabled={disabled} onClick={()=>start(s.lesson.id,s.attempts===0?'lesson':'practice')}>{i===0?'Iniciar práctica adaptativa':s.attempts===0?'Aprender':'Repasar'}</button></article>)}</div>:<p>Estás al día. Puedes practicar libremente o volver cuando toque tu próximo repaso.</p>}
 <h3>Mapa de habilidades</h3><div className="skill-grid">{map.map(s=><article key={s.world}><div><strong>{s.label}</strong><span>{s.accuracy===null?'Sin evaluar':Math.round(s.accuracy*100)+'%'}</span></div><progress aria-label={s.label+' aciertos'} max={100} value={s.accuracy===null?0:Math.round(s.accuracy*100)}/><small>{s.tested}/{s.skills} evaluadas · {s.due} por repasar</small></article>)}</div>
 <p className="note">Precisión de las últimas cinco sesiones por habilidad; no equivale a maestría ni es una medición clínica. Sin datos no significa cero habilidad.</p>
 <details className="review-calendar"><summary>Calendario y detalles de repaso</summary><div className="wardrobe-tabs" role="group" aria-label="Filtro de repaso">{(['all','due','weak'] as const).map(v=><button key={v} aria-pressed={scope===v} onClick={()=>setScope(v)}>{v==='all'?'Todas':v==='due'?'Pendientes':'Refuerzo'}</button>)}</div>{rows.length?rows.map(s=><article className="plan-card" key={s.lesson.id}><div><strong>{s.lesson.title}</strong><small>{WORLD_NAMES[s.lesson.world]} · {Math.round(s.accuracy!*100)}% · {s.due?'Repaso disponible':s.next}</small>{s.labels.length>0&&<small>{s.labels.slice(0,3).map(x=>x.label+' ('+x.misses+'/'+x.attempts+' errores)').join(' · ')}</small>}</div><button className="plain-button" disabled={disabled||!s.eligible} onClick={()=>start(s.lesson.id,'practice')}>Repasar</button></article>):<p>Sin sesiones para este filtro.</p>}</details>
 </section>
}
