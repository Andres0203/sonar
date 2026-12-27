import type {Progress} from '../academy/progress';
import {claimMission,missionStatus} from './companions';
export function Missions({progress,busy,onClaim}:{progress:Progress;busy:boolean;onClaim:(fn:(p:Progress)=>Progress)=>void}){
 const missions=missionStatus(progress);
 return <section className="panel missions"><h2>Misiones de entrenamiento</h2>{(['day','week'] as const).map(period=><div key={period}><h3>{period==='day'?'Hoy':'Esta semana'}</h3>{missions.filter(m=>m.period===period).map(m=><article className="mission" key={m.key}><div><strong>{m.title}</strong><small>{m.count}/{m.target} · +{m.reward} monedas</small><progress aria-label={m.title} value={m.count} max={m.target}/></div><button className="plain-button" disabled={busy||m.claimed||m.count<m.target} onClick={()=>onClaim(p=>claimMission(p,m.key))}>{m.claimed?'Cobrado':m.count===m.target?'Cobrar':'Pendiente'}</button></article>)}</div>)}<p className="note">Sin penalizaciones por descansar. Las misiones son opcionales.</p></section>
}
