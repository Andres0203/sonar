import {validateAsync} from '../academy/validation';
import {useEffect,useState} from 'react';
import {Duo,Studio,Wardrobe} from './Companions';
import {companions,emptyCompanions} from '../game/companions';
import {createStore,passed,unlocked,type Progress} from '../academy/progress';
import {LESSONS,byId} from '../academy/curriculum';
import {mascotLabel,type Identity,type Theme} from './settings';
const store=createStore(validateAsync);
import {stats} from '../game/rewards';
export type View='home'|'academy'|'lab'|'challenges'|'profile'|'recordings'|'mix';
export function Mascot({name,celebrating=false}:{name:string;celebrating?:boolean}){
  return <div className={'mascot '+(celebrating?'celebrate':'')}><Duo name={name} mood={celebrating?'celebrate':'encourage'}/></div>;
}
export function Home({identity,active,navigate}:{identity:Identity;active:boolean;navigate:(v:View)=>void}){
 const [progress,setProgress]=useState<Progress|null>(null),[error,setError]=useState(false);
 useEffect(()=>{if(!active)return;let alive=true;setError(false);store.load().then(p=>{if(alive)setProgress(p)}).catch(()=>{if(alive)setError(true)});return()=>{alive=false};},[active]);
 const game=progress?stats(progress):null;
 const mastered=progress?LESSONS.filter(l=>passed(progress,l.id)).length:0;
 const next=progress?.session?byId(progress.session.lessonId):progress?LESSONS.find(l=>unlocked(progress,l.id)&&!passed(progress,l.id)):undefined;
 return <div className="home-page">
  <section className={'welcome-card '+(progress?.rewards?.equipped?'studio-'+progress.rewards.equipped:'')}>
    <div className="welcome-text"><div className="mascot-name">{mascotLabel(identity)}</div><h1>Escucha.<br/>Entrena.<br/>Domina.</h1><p>Una frecuencia a la vez.</p></div><Studio identity={identity} rewards={progress?companions(progress):emptyCompanions()} mood={game?.today?'rest':'idle'}/>
  </section>
  {game&&<section className="panel game-stats"><div className="game-numbers"><div><small>Experiencia</small><strong>{game.xp} XP</strong><small>Nivel {game.level}</small></div><div><small>Racha</small><strong>{game.streak} días</strong><small>{game.today?'Hoy completado':'Entrena a tu ritmo'}</small></div><div><small>Monedas</small><strong>{game.coins}</strong><small>{game.rank}</small></div></div><div className="progress-track" role="progressbar" aria-label="Experiencia hasta siguiente nivel" aria-valuemin={0} aria-valuemax={250} aria-valuenow={game.levelXP}><div style={{width:game.levelXP/250*100+'%'}}/></div><button className="plain-button" onClick={()=>navigate('challenges')}>Ver retos y recompensas →</button><button className="plain-button" onClick={()=>navigate('profile')}>Vestidor y estudio →</button></section>}
  <section className="home-progress panel"><div className="section-line"><h2>Tu entrenamiento</h2><span>{progress?mastered+'/'+LESSONS.length:'—'}</span></div><div className="progress-track" role="progressbar" aria-label="Lecciones dominadas" aria-valuemin={0} aria-valuemax={LESSONS.length} aria-valuenow={mastered}><div style={{width:mastered/LESSONS.length*100+'%'}}/></div>
   <div className="next-lesson"><div><small>{progress?.session?'Sesión guardada':'Tu próxima lección'}</small><strong>{next?.title??(progress?'Repasa lo aprendido':'Cargando…')}</strong></div><button className="primary home-continue" onClick={()=>navigate('academy')}>{progress?.session?'Continuar':'Entrenar'} →</button></div>
   {error&&<p role="alert">No se pudo consultar el progreso. Abre Academia para reintentar.</p>}
  </section>
  <section className="home-lab panel"><div className="home-lab-icon" aria-hidden>∿</div><div><h2>Laboratorio</h2><p>Compara tonos, ruido y EQ a tu ritmo.</p></div><button className="plain-button" onClick={()=>navigate('lab')}>Abrir</button></section>
  <section className="panel listening-tip"><h2>Escucha con audífonos</h2><p>Recomendados para distinguir frecuencias, espacio y dinámica. Comienza con volumen bajo y cómodo; también puedes usar altavoces estéreo.</p></section>
 </div>
}
export function Profile({identity,onSave}:{identity:Identity;onSave:(value:Identity)=>boolean}){
 const [name,setName]=useState(identity.name),[secondName,setSecondName]=useState(identity.secondName),[saved,setSaved]=useState(false),[error,setError]=useState(false);
 return <div className="profile-page"><section className="panel profile-pet"><Mascot name={mascotLabel(identity)}/><div><h1>Tus compañeras</h1><p>Personaliza los nombres de tus dos border collies.</p></div></section>
  <Wardrobe identity={identity}/><section className="panel profile-settings"><h2>Personalización</h2><label className="field"><span>Nombre de la primera mascota (negra y blanca)</span><input placeholder="Nombre" value={name} maxLength={30} onChange={e=>{setName(e.target.value);setSaved(false);setError(false)}}/></label><label className="field"><span>Nombre de la segunda mascota (blanca y merle)</span><input placeholder="Nombre" value={secondName} maxLength={30} onChange={e=>{setSecondName(e.target.value);setSaved(false);setError(false)}}/></label><button className="academy-cta" onClick={()=>{const ok=onSave({...identity,name,secondName});setSaved(ok);setError(!ok)}}>Guardar nombres</button>{saved&&<p role="status">Nombres guardados.</p>}{error&&<p role="alert">No se pudo guardar en este dispositivo.</p>}
  <h2 className="theme-heading">Apariencia</h2><div className="theme-select" role="group" aria-label="Tema">{([['system','Sistema'],['light','Claro'],['dark','Oscuro']] as [Theme,string][]).map(([value,label])=><button key={value} aria-pressed={identity.theme===value} className="plain-button" onClick={()=>{setError(!onSave({...identity,theme:value}));setSaved(false)}}>{label}</button>)}</div>
  <p className="note">Tus preferencias se conservan en este dispositivo.</p></section>
 </div>
}
