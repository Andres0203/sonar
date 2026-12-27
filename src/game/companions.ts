import type {Progress,Result} from '../academy/progress';
import {LESSONS,byId,required} from '../academy/curriculum';
import {localDay,resultDay,validDay,stats,emptyRewards} from './rewards';
export const PETS=['sasha','nieve'] as const;
export type PetId=typeof PETS[number];
export const ACCESSORIES=[
 {id:'bandana',name:'Pañuelo coral',cost:15,slot:'neck',icon:'◆'},
 {id:'collar',name:'Collar dorado',cost:25,slot:'neck',icon:'○'},
 {id:'bow',name:'Corbatín menta',cost:40,slot:'neck',icon:'⋈'},
 {id:'vest',name:'Chaleco FOH',cost:80,slot:'body',icon:'▧'},
 {id:'hunter',name:'Insignia Feedback Hunter',cost:0,slot:'badge',icon:'∿',mastery:'feedback'},
] as const;
export const DECOR=[
 {id:'ball',name:'Pelota de juego',cost:35,slot:'toy',icon:'●'},
 {id:'bed',name:'Cama personal',cost:60,slot:'floor',icon:'▰'},
 {id:'console',name:'Consola en miniatura',cost:120,slot:'gear',icon:'▥'},
 {id:'pro-studio',name:'Estudio profesional',cost:200,slot:'room',icon:'▤'},
 {id:'plant',name:'Planta de estudio',cost:25,slot:'plant',icon:'♧'},
 {id:'lights',name:'Luces de ambiente',cost:45,slot:'light',icon:'✦'},
 {id:'rug',name:'Alfombra de estudio',cost:30,slot:'floor',icon:'▱'},
 {id:'speakers',name:'Monitores de estudio',cost:90,slot:'speaker',icon:'◉'},
] as const;
export type AccessoryId=typeof ACCESSORIES[number]['id'];
export type DecorId=typeof DECOR[number]['id'];
export type AccessorySlot=typeof ACCESSORIES[number]['slot'];
export type DecorSlot=typeof DECOR[number]['slot'];
export type PurchaseKey=`${PetId}:${AccessoryId}`|`studio:${DecorId}`;
export type CompanionRewards={owned:PurchaseKey[];outfits:Record<PetId,Partial<Record<AccessorySlot,AccessoryId>>>;studio:Partial<Record<DecorSlot,DecorId>>;claims:string[]};
export const emptyCompanions=():CompanionRewards=>({owned:[],outfits:{sasha:{},nieve:{}},studio:{},claims:[]});
export const companions=(p:Progress)=>p.rewards?.companions??emptyCompanions();
export function itemFor(key:PurchaseKey|string){
 const [who,id,...rest]=key.split(':');if(rest.length)return undefined;
 return who==='studio'?DECOR.find(x=>x.id===id):PETS.includes(who as PetId)?ACCESSORIES.find(x=>x.id===id):undefined;
}
export function eligible(p:Progress,key:PurchaseKey){
 const item=itemFor(key);if(!item)return false;
 if('mastery'in item)return LESSONS.filter(l=>l.world===item.mastery).every(l=>p.results.some(r=>r.lessonId===l.id&&r.mode!=='practice'&&r.score>=required(l)));
 return true;
}
export function purchase(p:Progress,key:PurchaseKey):Progress{
 const item=itemFor(key);if(!item||!eligible(p,key))throw Error('Accesorio bloqueado.');
 const c=companions(p);if(c.owned.includes(key))return p;
 if(stats(p).coins<item.cost)throw Error('No tienes suficientes monedas.');
 return {...p,rewards:{...(p.rewards??emptyRewards()),companions:{...c,owned:[...c.owned,key]}}};
}
export function setOutfit(p:Progress,pet:PetId,slot:AccessorySlot,id:AccessoryId|null):Progress{
 if(!PETS.includes(pet)||!ACCESSORIES.some(x=>x.slot===slot))throw Error('Ranura inválida.');
 const c=companions(p),outfit={...c.outfits[pet]};
 if(id===null)delete outfit[slot];
 else {const item=ACCESSORIES.find(x=>x.id===id);if(!item||item.slot!==slot||!c.owned.includes(`${pet}:${id}`))throw Error('Accesorio no adquirido.');outfit[slot]=id;}
 return {...p,rewards:{...(p.rewards??emptyRewards()),companions:{...c,outfits:{...c.outfits,[pet]:outfit}}}};
}
export function setStudio(p:Progress,slot:DecorSlot,id:DecorId|null):Progress{
 if(!DECOR.some(x=>x.slot===slot))throw Error('Ranura inválida.');
 const c=companions(p),studio={...c.studio};
 if(id===null)delete studio[slot];
 else {const item=DECOR.find(x=>x.id===id);if(!item||item.slot!==slot||!c.owned.includes(`studio:${id}`))throw Error('Objeto no adquirido.');studio[slot]=id;}
 return {...p,rewards:{...(p.rewards??emptyRewards()),companions:{...c,studio}}};
}
export const MISSIONS=[
 {id:'daily-session',period:'day',title:'Una sesión a tu ritmo',target:1,reward:5},
 {id:'daily-correct',period:'day',title:'Ocho respuestas correctas',target:8,reward:5},
 {id:'weekly-variety',period:'week',title:'Tres competencias distintas',target:3,reward:15},
 {id:'weekly-days',period:'week',title:'Practica en tres días',target:3,reward:15},
] as const;
type Mission=typeof MISSIONS[number];
const dateNumber=(day:string)=>Date.parse(day+'T00:00:00Z')/86400000;
const monday=(day:string)=>{const n=dateNumber(day),offset=(new Date(n*86400000).getUTCDay()+6)%7;return new Date((n-offset)*86400000).toISOString().slice(0,10)};
const periodStart=(m:Mission,day:string)=>m.period==='day'?day:monday(day);
function missionCount(m:Mission,results:Result[],start:string){
 const from=dateNumber(start),to=from+(m.period==='day'?1:7);
 const rows=results.filter(r=>{const d=dateNumber(resultDay(r));return d>=from&&d<to});
 switch(m.id){
  case 'daily-session':return rows.length;
  case 'daily-correct':return rows.reduce((sum,r)=>sum+r.score,0);
  case 'weekly-variety':return new Set(rows.map(r=>r.lessonId)).size;
  case 'weekly-days':return new Set(rows.map(resultDay)).size;
 }
}
export function missionStatus(p:Progress,now=new Date()){
 const day=localDay(now),c=companions(p);
 return MISSIONS.map(m=>{const start=periodStart(m,day),key=m.id+':'+start;return {...m,key,count:Math.min(m.target,missionCount(m,p.results,start)),claimed:c.claims.includes(key)}});
}
export function claimMission(p:Progress,key:string,now=new Date()):Progress{
 const m=missionStatus(p,now).find(x=>x.key===key);if(!m||m.claimed||m.count<m.target)throw Error('Misión no disponible.');
 const c=companions(p);return {...p,rewards:{...(p.rewards??emptyRewards()),companions:{...c,claims:[...c.claims,key]}}};
}
export function missionBonus(c:CompanionRewards){return c.claims.reduce((sum,key)=>sum+(MISSIONS.find(m=>key.startsWith(m.id+':'))?.reward??0),0)}
export function companionSpent(c:CompanionRewards){return c.owned.reduce((sum,key)=>sum+(itemFor(key)?.cost??0),0)}
function record(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==='object'&&!Array.isArray(v)}
export function validateCompanions(p:Progress){
 const c=p.rewards?.companions;if(c===undefined)return;
 const fail=()=>{throw Error('Recompensas de mascotas no válidas.')};
 if(!record(c)||!Array.isArray(c.owned)||!Array.isArray(c.claims)||!record(c.outfits)||!record(c.studio)||Object.keys(c.outfits).sort().join()!=='nieve,sasha'||Object.keys(c).sort().join()!=='claims,outfits,owned,studio')fail();
 if(new Set(c.owned).size!==c.owned.length||c.owned.some(k=>typeof k!=='string'||!itemFor(k)||!eligible(p,k)))fail();
 for(const pet of PETS){const outfit=c.outfits[pet];if(!record(outfit))fail();for(const [slot,id] of Object.entries(outfit)){if(!ACCESSORIES.some(x=>x.slot===slot&&x.id===id)||!c.owned.includes(`${pet}:${id}` as PurchaseKey))fail()}}
 for(const [slot,id] of Object.entries(c.studio)){if(!DECOR.some(x=>x.slot===slot&&x.id===id)||!c.owned.includes(`studio:${id}` as PurchaseKey))fail()}
 if(new Set(c.claims).size!==c.claims.length)fail();
 for(const key of c.claims){if(typeof key!=='string')fail();const [id,day,...rest]=key.split(':'),m=MISSIONS.find(m=>m.id===id);if(!m||rest.length||!validDay(day)||periodStart(m,day)!==day||missionCount(m,p.results,day)<m.target)fail()}
}
