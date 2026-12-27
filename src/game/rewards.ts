import {fohQuestion,fohAnswerLabel} from "../academy/foh";
import {stereoQuestion} from "../academy/stereo";
import {spaceQuestion} from '../academy/space';
import {dynamicsQuestion} from '../academy/dynamics';
import {feedbackQuestion,feedbackAnswerLabel} from '../academy/feedback';
import {difficultyFor,eqQuestion} from '../academy/eq';
import {LESSONS,byId,required,questionsFor,type Question,type Lesson} from '../academy/curriculum';
import type {Progress,Result} from '../academy/progress';
import {companions,companionSpent,missionBonus,validateCompanions,type CompanionRewards} from './companions';
export const COSMETICS=[{id:'mint',name:'Estudio menta',cost:25},{id:'aurora',name:'Estudio aurora',cost:50},{id:'gold',name:'Estudio dorado',cost:90}] as const;
export type CosmeticId=typeof COSMETICS[number]['id'];
export type Rewards={owned:CosmeticId[];equipped:CosmeticId|null;companions?:CompanionRewards};
export const emptyRewards=():Rewards=>({owned:[],equipped:null});
export function localDay(date:Date){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');}
const dayNumber=(key:string)=>Math.floor(Date.parse(key+'T00:00:00Z')/86400000);
export const validDay=(day:string)=>/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(dayNumber(day))&&new Date(dayNumber(day)*86400000).toISOString().slice(0,10)===day;
export function resultDay(r:Result){return r.day??localDay(new Date(r.finishedAt));}
export function stats(p:Progress,now=new Date()){
 let xp=0,earned=0;const days=new Set<string>(),mastered=new Set<string>();
 let correct=0,total=0;
 for(const r of p.results){
  const day=resultDay(r);const newDay=!days.has(day);days.add(day);
  const lesson=byId(r.lessonId)!;const mastery=r.mode!=='practice'&&r.score>=required(lesson)&&!mastered.has(r.lessonId);
  let chain=0,bonus=0;for(const a of r.answers??[]){chain=a.correct?chain+1:0;if(chain===5){bonus+=25;chain=0;}}
  xp+=r.score*10+bonus+(r.score===r.total?50:0)+(newDay?30:0)+(mastery?150:0);
  earned+=5+(r.score===r.total?5:0)+(mastery?5:0);
  if(mastery)mastered.add(r.lessonId);correct+=r.score;total+=r.total;
 }
 const today=dayNumber(localDay(now));const numbers=new Set([...days].map(dayNumber).filter(d=>d<=today));
 let streak=0;for(let d=numbers.has(today)?today:today-1;numbers.has(d);d--)streak++;
 const count=mastered.size,rank=count===LESSONS.length?'Maestro':count>=8?'Especialista':count>=6?'Ingeniero':count>=4?'Técnico':count>=2?'Explorador':'Aprendiz';
 const owned=p.rewards?.owned??[];const c=companions(p);earned+=missionBonus(c);const spent=COSMETICS.filter(x=>owned.includes(x.id)).reduce((s,x)=>s+x.cost,0)+companionSpent(c);
 return {xp,level:1+Math.floor(xp/250),levelXP:xp%250,coins:earned-spent,earned,mastered:count,rank,streak,today:days.has(localDay(now)),accuracy:total?correct/total:null,completed:p.results.length};
}
export function equip(p:Progress,id:CosmeticId|null):Progress{
 const r=p.rewards??emptyRewards();if(id===null)return {...p,rewards:{...r,equipped:null}};
 const item=COSMETICS.find(x=>x.id===id);if(!item)throw Error('Accesorio inválido.');
 if(r.owned.includes(id))return {...p,rewards:{...r,equipped:id}};
 if(stats(p).coins<item.cost)throw Error('Todavía no tienes suficientes monedas.');
 return {...p,rewards:{...r,owned:[...r.owned,id],equipped:id}};
}
export function validateRewards(p:Progress){
 const r=p.rewards;if(r===undefined)return;
 if(!r||!Array.isArray(r.owned)||r.owned.some(x=>!COSMETICS.some(c=>c.id===x))||new Set(r.owned).size!==r.owned.length||r.equipped!==null&&!r.owned.includes(r.equipped) )throw Error('Recompensas no válidas.');
 validateCompanions(p);if(stats(p).coins<0)throw Error('Recompensas no válidas.');
}
export function optionExperience(p:Progress,lessonId:string){
 const counts:Record<string,{attempts:number;misses:number}>={};
 for(const r of p.results.filter(r=>r.lessonId===lessonId).slice(-5)){
  for(let i=0;i<(r.questions?.length??0);i++){
   const key=r.questions![i].correctId;const c=counts[key]??={attempts:0,misses:0};c.attempts++;if(!r.answers![i].correct)c.misses++;
  }
 }
 return counts;
}
export function recommend(p:Progress,eligible:Lesson[],now=new Date()):{lesson:Lesson;reason:string}{
 const candidates=eligible.map((lesson,i)=>{
  const history=p.results.filter(r=>r.lessonId===lesson.id),last=history.at(-1);
  const recent=history.slice(-3);const accuracy=recent.length?recent.reduce((s,r)=>s+r.score/r.total,0)/recent.length:0;
  const gap=last?Math.max(0,dayNumber(localDay(now))-dayNumber(resultDay(last))):0;
  const priority=last?(1-accuracy)*3+Math.min(gap,14)/14:1.25;
  return {lesson,priority:priority-i*.0001,reason:!last?'Nueva habilidad disponible':accuracy<.8?'Refuerza los errores recientes':gap>=2?'Repaso espaciado':'Consolida lo aprendido'};
 });
 return candidates.sort((a,b)=>b.priority-a.priority)[0];
}
/** Start with one example per option, then concentrate remaining examples on missed labels. */
export function adaptiveQuestions(p:Progress,l:Lesson,random:()=>number=Math.random):Question[]{
 const difficulty=difficultyFor(p.results.filter(r=>r.lessonId===l.id)),base=questionsFor(l,random,difficulty),counts=optionExperience(p,l.id);
 const weak=l.options.filter(o=>(counts[o.id]?.misses??0)>0).sort((a,b)=>{
  const rate=(id:string)=>counts[id].misses/counts[id].attempts;
  return rate(b.id)-rate(a.id);
 });
 if(!weak.length)return base;
 const coverage=base.slice(0,l.options.length),rest=base.slice(l.options.length);
 const focused=Math.ceil(rest.length/2);
 const targets=Array.from({length:focused},(_,i)=>{const o=weak[i%weak.length];if(l.kind==='foh')return fohQuestion(o.id,random,difficulty);if(l.kind==='stereo')return stereoQuestion(o.id,random,difficulty);if(l.kind==='space')return spaceQuestion(o.id,random,difficulty);if(l.kind==='dynamics')return dynamicsQuestion(o.id,random,difficulty);if(l.kind==='feedback')return feedbackQuestion(o.id,random,difficulty);if(l.kind==='eq')return eqQuestion(o.id,random,difficulty);const pool=base.filter(q=>q.correctId===o.id);return pool[Math.floor(random()*pool.length)];});
 const q=[...coverage,...rest.slice(0,rest.length-focused),...targets];for(let i=q.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[q[i],q[j]]=[q[j],q[i]];}
 return q;
}
export function confusionProfile(p:Progress){
 const pairs=new Map<string,{lessonId:string;expected:string;selected:string;count:number}>();
 for(const r of p.results.slice(-20)){
  const l=byId(r.lessonId)!;
  for(let i=0;i<(r.questions?.length??0);i++){
   const q=r.questions![i],a=r.answers![i];if(a.correct)continue;
   const key=l.id+':'+q.correctId+':'+a.optionId,old=pairs.get(key);
   if(old)old.count++;else pairs.set(key,{lessonId:l.id,expected:l.options.find(o=>o.id===q.correctId)!.label,selected:l.kind==='foh'?fohAnswerLabel(a.optionId):l.kind==='feedback'?feedbackAnswerLabel(l,a.optionId):l.options.find(o=>o.id===a.optionId)!.label,count:1});
  }
 }
 return [...pairs.values()].sort((a,b)=>b.count-a.count).slice(0,4);
}
