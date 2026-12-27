import {LESSONS,type Lesson} from './curriculum';
import {passed,unlocked,type Progress,type Result} from './progress';
import {localDay,resultDay} from '../game/rewards';
const DAY=86400000;
const dayNumber=(d:string)=>Math.floor(Date.parse(d+'T00:00:00Z')/DAY);
const dayText=(d:number)=>new Date(d*DAY).toISOString().slice(0,10);
export const REVIEW_INTERVALS=[1,3,7,14,30] as const;
export const WORLD_NAMES:Record<Lesson['world'],string>={ranges:'Rangos',frequencies:'Frecuencias',equalization:'Ecualización',feedback:'Feedback',dynamics:'Dinámica',space:'Espacio',stereo:'Estéreo y fase',foh:'FOH'};
export type SkillReview={lesson:Lesson;attempts:number;correct:number;total:number;accuracy:number|null;last:string|null;next:string|null;interval:number;due:boolean;weak:boolean;eligible:boolean;mastered:boolean;labels:{label:string;misses:number;attempts:number}[]};
export function learningProfile(p:Progress,now=new Date()):SkillReview[]{
 const today=dayNumber(localDay(now));
 return LESSONS.map(lesson=>{
  const rows=p.results.filter(r=>r.lessonId===lesson.id&&dayNumber(resultDay(r))<=today).sort((a,b)=>dayNumber(resultDay(a))-dayNumber(resultDay(b))||Date.parse(a.finishedAt)-Date.parse(b.finishedAt));
  const recent=rows.slice(-5),correct=recent.reduce((n,r)=>n+r.score,0),total=recent.reduce((n,r)=>n+r.total,0);
  const perDay=new Map<string,Result[]>();for(const r of rows){const day=resultDay(r);if(!perDay.has(day))perDay.set(day,[]);perDay.get(day)!.push(r);}
  let stage=0,failed=false,last:number|null=null,next:number|null=null;
  for(const [day,results] of perDay){
   const d=dayNumber(day),n=results.reduce((s,r)=>s+r.total,0),score=results.reduce((s,r)=>s+r.score,0)/n;
   if(score<.8){stage=0;failed=true;next=d;}else{
    // Repetitions before a scheduled interval consolidate but cannot accelerate it.
    if(!failed&&last!==null&&next!==null&&d>=next)stage=Math.min(stage+1,REVIEW_INTERVALS.length-1);
    if(next===null||d>=next||last===null)next=d+REVIEW_INTERVALS[stage];failed=false;
   }last=d;
  }
  const labels=lesson.options.map(o=>{let attempts=0,misses=0;for(const r of recent) for(let i=0;i<(r.questions?.length??0);i++)if(r.questions![i].correctId===o.id){attempts++;if(!r.answers![i].correct)misses++;}return {label:o.label,attempts,misses}}).filter(o=>o.misses>0).sort((a,b)=>b.misses/b.attempts-a.misses/a.attempts||b.misses-a.misses);
  return {lesson,attempts:rows.length,correct,total,accuracy:total?correct/total:null,last:last===null?null:dayText(last),next:next===null?null:dayText(next),interval:REVIEW_INTERVALS[stage],due:next!==null&&next<=today,weak:total>0&&correct/total<.8,eligible:unlocked(p,lesson.id),mastered:passed(p,lesson.id),labels};
 });
}
export function personalizedPlan(profile:SkillReview[],now=new Date(),limit=3){
 const today=dayNumber(localDay(now)),available=profile.filter(x=>x.eligible);
 const rank=(s:SkillReview)=>s.attempts===0?2:s.due?3+(s.weak?2:0)+Math.min(2,Math.max(0,today-dayNumber(s.next!))/10):s.weak?1+(1-(s.accuracy??0)):0;
 const priority=available.filter(s=>rank(s)>0).sort((a,b)=>rank(b)-rank(a));
 return priority.slice(0,Math.max(0,Math.min(5,limit))).map(s=>({skill:s,reason:s.attempts===0?'Aprender una habilidad nueva':s.weak?'Refuerzo de errores recientes':s.due?'Repaso espaciado pendiente':'Consolidación'}));
}
export function weaknessMap(profile:SkillReview[]){
 return Object.entries(WORLD_NAMES).map(([world,label])=>{const skills=profile.filter(s=>s.lesson.world===world),tested=skills.filter(s=>s.attempts>0),correct=tested.reduce((s,r)=>s+r.correct,0),total=tested.reduce((s,r)=>s+r.total,0);return {world,label,tested:tested.length,skills:skills.length,accuracy:total?correct/total:null,due:skills.filter(s=>s.eligible&&s.due).length}});
}
