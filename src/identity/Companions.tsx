import {createContext,useContext,useEffect,useRef,useState} from 'react';
import type {Progress} from '../academy/progress';
import {createStore} from '../academy/progress';
import {validateAsync} from '../academy/validation';
import {ACCESSORIES,DECOR,companions,eligible,purchase,setOutfit,setStudio,emptyCompanions,type CompanionRewards,type PetId,type AccessoryId,type DecorId,type PurchaseKey} from '../game/companions';
import {stats} from '../game/rewards';
import type {Identity} from './settings';
import sasha from './assets/sasha.webp';
import nieve from './assets/nieve.webp';
const store=createStore(validateAsync);
const OutfitContext=createContext<CompanionRewards|undefined>(undefined);
export const CompanionsProvider=OutfitContext.Provider;
export type Mood='idle'|'celebrate'|'encourage'|'listen'|'rest';
export function Pet({pet,name,outfit,mood='idle',interactive=false}:{pet:PetId;name:string;outfit?:CompanionRewards['outfits'][PetId];mood?:Mood;interactive?:boolean}){
 const [tap,setTap]=useState(0),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 const motion=tap?'greet':mood;
 const content=<div key={tap?'wave'+tap:'pet'} className={'pet-body '+pet+' mood-'+motion}>
  <img src={pet==='sasha'?sasha:nieve} alt={name+', border collie'} width="768" height="768" draggable={false}/>
  <i className="pet-eye eye-left" aria-hidden/><i className="pet-eye eye-right" aria-hidden/>{mood==='rest'&&<span className="pet-sleep" aria-hidden>zZ</span>}
  {Object.values(outfit??{}).map(id=><span key={id} className={'wear wear-'+id} aria-hidden>{id==='hunter'?'∿':id==='vest'?'FOH':null}</span>)}
  {tap>0&&<span className="pet-heart" aria-hidden>♥</span>}
 </div>;
 if(!interactive)return <div className="pet-frame">{content}</div>;
 return <button type="button" className="pet-frame pet-interactive" aria-label={'Saludar a '+name} onClick={()=>{clearTimeout(timer.current);setTap(v=>v+1);timer.current=setTimeout(()=>setTap(0),900)}}>{content}</button>;
}
export function Duo({name,mood='idle',rewards,interactive=false,names}:{name:string;mood?:Mood;rewards?:CompanionRewards;interactive?:boolean;names?:Record<PetId,string>}){
 const context=useContext(OutfitContext);
 const c=rewards??context??emptyCompanions();
 const labels=names??{sasha:name.split(' y ')[0]||'Sasha',nieve:name.split(' y ').slice(1).join(' y ')||'Nieve'};
 return <div className="pet-duo"><Pet pet="sasha" name={labels.sasha} outfit={c.outfits.sasha} mood={mood==='encourage'?'idle':mood} interactive={interactive}/><Pet pet="nieve" name={labels.nieve} outfit={c.outfits.nieve} mood={mood==='celebrate'?'celebrate':mood} interactive={interactive}/></div>;
}
export function Studio({identity,rewards,preview,mood='idle',interactive=true}:{identity:Identity;rewards:CompanionRewards;preview?:CompanionRewards;mood?:Mood;interactive?:boolean}){
 const c=preview??rewards,s=c.studio;
 return <div className={'pet-studio '+(s.room?'studio-pro ':'')+(s.light?'studio-lights ':'')+(s.floor?'floor-'+s.floor:'')}>
  <div className="studio-wall" aria-hidden><div className="studio-acoustic"/><div className="studio-acoustic"/><div className="studio-acoustic"/></div>
  {s.speaker&&<div className="studio-speakers" aria-hidden><i/><i/></div>}
  {s.plant&&<div className="studio-plant" aria-hidden><i/><i/><i/><b/></div>}
  {s.gear&&<div className="studio-console" aria-hidden>{Array.from({length:8},(_,i)=><i key={i}/>)}</div>}
  <Duo name={identity.name+' y '+identity.secondName} names={{sasha:identity.name,nieve:identity.secondName}} rewards={c} mood={mood} interactive={interactive}/>
  {s.toy&&<span className="studio-ball" aria-hidden/>}
 </div>;
}
export function Wardrobe({identity}:{identity:Identity}){
 const [progress,setProgress]=useState<Progress|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[tab,setTab]=useState<'store'|'owned'>('store');
 const [subject,setSubject]=useState<PetId|'studio'>('sasha'),[preview,setPreview]=useState<PurchaseKey|null>(null);
 const lock=useRef(false),alive=useRef(true);
 useEffect(()=>{alive.current=true;void reload();return()=>{alive.current=false}},[]);
 async function reload(){setError('');try{const p=await store.load();if(alive.current)setProgress(p)}catch(e){if(alive.current)setError(e instanceof Error?e.message:'No se pudo abrir el vestidor.');}}
 async function update(fn:(p:Progress)=>Progress){
  if(lock.current||!progress)return;lock.current=true;setBusy(true);setError('');
  try{const p=fn(progress);await store.save(p,progress);if(alive.current){setProgress(p);setPreview(null)}}catch(e){if(alive.current)setError(e instanceof Error?e.message:'No se pudo guardar.')}
  finally{lock.current=false;if(alive.current)setBusy(false)}
 }
 if(!progress)return <section className="panel"><h2>Vestidor</h2>{error?<><p role="alert">{error}</p><button className="plain-button" onClick={()=>void reload()}>Reintentar</button></>:<p role="status">Cargando inventario…</p>}</section>;
 const c=companions(progress),balance=stats(progress).coins;
 const items=subject==='studio'?DECOR:ACCESSORIES;
 const visible=items.filter(item=>tab==='store'||c.owned.includes(`${subject}:${item.id}` as PurchaseKey));
 const display=structuredClone(c);
 if(preview){const [who,id]=preview.split(':');if(who==='studio'){const item=DECOR.find(x=>x.id===id);if(item)display.studio[item.slot]=item.id;}
 else{const item=ACCESSORIES.find(x=>x.id===id);if(item)display.outfits[who as PetId][item.slot]=item.id;}}
 return <section className="panel wardrobe"><div className="section-line"><h2>Vestidor y estudio</h2><strong className="coin-balance">● {balance} monedas</strong></div>
  <Studio identity={identity} rewards={c} preview={display} mood={preview?'listen':'idle'}/>
  {preview&&<div className="section-line preview-state"><p>Vista previa · no modifica tu inventario</p><button className="plain-button" onClick={()=>setPreview(null)}>Cerrar</button></div>}
  <div className="wardrobe-tabs" role="group" aria-label="Personalizar">{(['sasha','nieve','studio'] as const).map(who=><button key={who} aria-pressed={subject===who} onClick={()=>{setSubject(who);setPreview(null)}}>{who==='studio'?'Estudio':who==='sasha'?identity.name:identity.secondName}</button>)}</div>
  <div className="wardrobe-tabs" role="group" aria-label="Inventario">{(['store','owned'] as const).map(v=><button key={v} aria-pressed={tab===v} onClick={()=>{setTab(v);setPreview(null)}}>{v==='store'?'Tienda':'Mis objetos'}</button>)}</div>
  {error&&<p className="academy-error" role="alert">{error} <button className="plain-button" disabled={busy} onClick={()=>void reload()}>Recargar</button></p>}
  <div className="item-grid">{visible.map(item=>{
   const key=`${subject}:${item.id}` as PurchaseKey,owned=c.owned.includes(key),ok=eligible(progress,key);
   const equipped=subject==='studio'?Object.values(c.studio).includes(item.id as DecorId):Object.values(c.outfits[subject]).includes(item.id as AccessoryId);
   const apply=(p:Progress,id:string|null)=>subject==='studio'?setStudio(p,item.slot as Parameters<typeof setStudio>[1],id as DecorId|null):setOutfit(p,subject,item.slot as Parameters<typeof setOutfit>[2],id as AccessoryId|null);
   return <article className="shop-item" key={key}><div className={'item-icon item-'+item.id} aria-hidden>{item.icon}</div><strong>{item.name}</strong><small>{equipped?'Equipado':owned?'Adquirido':!ok?'Domina Feedback Hunter':item.cost===0?'Desbloqueado':item.cost+' monedas'}</small>
    <button className="plain-button" disabled={busy} aria-pressed={preview===key} onClick={()=>setPreview(preview===key?null:key)}>Probar</button>
    <button className="primary shop-action" disabled={busy||!owned&&(!ok||balance<item.cost)} onClick={()=>void update(p=>owned?apply(p,equipped?null:item.id):apply(purchase(p,key),item.id))}>{equipped?'Quitar':owned?'Equipar':item.cost===0?'Obtener':'Comprar · '+item.cost}</button></article>
  })}</div>
  {!visible.length&&<p>No tienes objetos para esta sección. Puedes probarlos en la tienda.</p>}
  <p className="note">Los accesorios son cosméticos. Los XP y las competencias no cambian al comprar.</p>
 </section>;
}
