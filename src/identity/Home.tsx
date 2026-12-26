import {useEffect,useState} from 'react';
import mascotUrl from './mascot.webp';
import {createStore,passed,unlocked,type Progress} from '../academy/progress';
import {LESSONS,byId} from '../academy/curriculum';
import {type Identity,type Theme} from './settings';
const store=createStore();
export type View='home'|'academy'|'lab'|'profile';
export function Mascot({name,celebrating=false}:{name:string;celebrating?:boolean}){
  return <div className={'mascot '+(celebrating?'celebrate':'')}><img src={mascotUrl} alt={'Border collie, '+name} width="256" height="256"/></div>;
}
export function Home({identity,active,navigate}:{identity:Identity;active:boolean;navigate:(v:View)=>void}){
 const [progress,setProgress]=useState<Progress|null>(null),[error,setError]=useState(false);
 useEffect(()=>{if(!active)return;let alive=true;setError(false);store.load().then(p=>{if(alive)setProgress(p)}).catch(()=>{if(alive)setError(true)});return()=>{alive=false};},[active]);
 const mastered=progress?LESSONS.filter(l=>passed(progress,l.id)).length:0;
 const next=progress?.session?byId(progress.session.lessonId):progress?LESSONS.find(l=>unlocked(progress,l.id)&&!passed(progress,l.id)):undefined;
 return <div className="home-page">
  <section className="welcome-card">
    <div className="welcome-text"><div className="mascot-name">{identity.name}</div><h1>Escucha.<br/>Entrena.<br/>Domina.</h1><p>Una frecuencia a la vez.</p></div><Mascot name={identity.name} celebrating={mastered>0}/>
  </section>
  <section className="home-progress panel"><div className="section-line"><h2>Tu entrenamiento</h2><span>{progress?mastered+'/'+LESSONS.length:'—'}</span></div><div className="progress-track" aria-label="Lecciones dominadas"><div style={{width:mastered/LESSONS.length*100+'%'}}/></div>
   <div className="next-lesson"><div><small>{progress?.session?'Sesión guardada':'Tu próxima lección'}</small><strong>{next?.title??(progress?'Repasa lo aprendido':'Cargando…')}</strong></div><button className="primary home-continue" onClick={()=>navigate('academy')}>{progress?.session?'Continuar':'Entrenar'} →</button></div>
   {error&&<p role="alert">No se pudo consultar el progreso. Abre Academia para reintentar.</p>}
  </section>
  <section className="home-lab panel"><div className="home-lab-icon" aria-hidden>∿</div><div><h2>Laboratorio</h2><p>Compara tonos, ruido y EQ a tu ritmo.</p></div><button className="plain-button" onClick={()=>navigate('lab')}>Abrir</button></section>
 </div>
}
export function Profile({identity,onSave}:{identity:Identity;onSave:(value:Identity)=>boolean}){
 const [name,setName]=useState(identity.name),[saved,setSaved]=useState(false),[error,setError]=useState(false);
 return <div className="profile-page"><section className="panel profile-pet"><Mascot name={identity.name}/><div><h1>Tu compañero</h1><p>Elige el nombre de tu border collie.</p></div></section>
  <section className="panel profile-settings"><h2>Personalización</h2><label className="field"><span>Nombre de la mascota</span><input value={name} maxLength={30} onChange={e=>{setName(e.target.value);setSaved(false);setError(false)}}/></label><button className="academy-cta" disabled={!name.trim()} onClick={()=>{const ok=onSave({...identity,name});setSaved(ok);setError(!ok)}}>Guardar nombre</button>{saved&&<p role="status">Nombre guardado.</p>}{error&&<p role="alert">No se pudo guardar en este dispositivo.</p>}
  <h2 className="theme-heading">Apariencia</h2><div className="theme-select" role="group" aria-label="Tema">{([['system','Sistema'],['light','Claro'],['dark','Oscuro']] as [Theme,string][]).map(([value,label])=><button key={value} aria-pressed={identity.theme===value} className="plain-button" onClick={()=>{setError(!onSave({...identity,theme:value}));setSaved(false)}}>{label}</button>)}</div>
  <p className="note">Tus preferencias se conservan en este dispositivo.</p></section>
 </div>
}
