import {gradeFoh,validFohQuestion} from "./foh";
import {validStereoQuestion} from "./stereo";
import {validSpaceQuestion} from './space';
import {validDynamicsQuestion} from './dynamics';
import {gradeFeedback,validFeedbackQuestion} from './feedback';
import {validEQQuestion} from './eq';
import {LESSONS,byId,questionsFor,required,type Question} from './curriculum';
import {adaptiveQuestions,localDay,validDay,validateRewards,type Rewards} from '../game/rewards';
export type Mode='lesson'|'practice'|'diagnostic';
export type Answer={optionId:string;correct:boolean};
export type Session={mode?:Mode;lessonId:string;questions:Question[];answers:Answer[];index:number;phase:'learn'|'quiz'|'feedback'};
export type Result={lessonId:string;score:number;total:number;finishedAt:string;day?:string;mode?:Mode;questions?:Question[];answers?:Answer[]};
export type Progress={version:1;results:Result[];session:Session|null;rewards?:Rewards};
export const initialProgress=():Progress=>({version:1,results:[],session:null});
export const best=(progress:Progress,id:string)=>Math.max(0,...progress.results.filter(r=>r.lessonId===id&&r.mode!=='practice').map(r=>r.score));
export const passed=(progress:Progress,id:string)=>{const l=byId(id);return !!l&&best(progress,id)>=required(l);};
export function unlocked(progress:Progress,id:string){const index=LESSONS.findIndex(l=>l.id===id);return index===0||index>0&&(passed(progress,id)||passed(progress,LESSONS[index-1].id));}
export function begin(progress:Progress,id:string,mode:Mode='lesson'):Progress{
  const lesson=byId(id);
  if(progress.session)throw new Error('Termina o abandona la sesión actual.');
  if(!lesson||(mode!=='diagnostic'&&!unlocked(progress,id)))throw new Error('Lección bloqueada.');
  return {...progress,session:{mode,lessonId:id,questions:mode==='practice'?adaptiveQuestions(progress,lesson):questionsFor(lesson),answers:[],index:0,phase:mode==='diagnostic'?'quiz':'learn'}};
}
export function quiz(progress:Progress):Progress{
  if(progress.session?.phase!=='learn')throw new Error('Sesión inválida.');
  return {...progress,session:{...progress.session,phase:'quiz'}};
}
export function submit(progress:Progress,optionId:string):Progress{
  const s=progress.session,l=s&&byId(s.lessonId);
  if(!s||!l||s.phase!=='quiz'||s.index!==s.answers.length)throw new Error('Respuesta inválida.');
  return {...progress,session:{...s,answers:[...s.answers,{optionId,correct:grade(l,s.questions[s.index],optionId)}],phase:'feedback'}};
}
export function next(progress:Progress,finishedAt=new Date().toISOString()):Progress{
  const s=progress.session;
  if(!s||s.phase!=='feedback'||s.answers.length!==s.index+1)throw new Error('Sesión inválida.');
  if(s.index+1===s.questions.length)return {...progress,session:null,results:[...progress.results,{lessonId:s.lessonId,score:s.answers.filter(a=>a.correct).length,total:s.questions.length,finishedAt,day:localDay(new Date(finishedAt)),mode:s.mode??'lesson',questions:s.questions,answers:s.answers}]};
  return {...progress,session:{...s,index:s.index+1,phase:'quiz'}};
}
function grade(l:NonNullable<ReturnType<typeof byId>>,q:Question,id:string){
 if(l.kind==='foh')return gradeFoh(q,id);
 if(l.kind==='feedback')return gradeFeedback(l,q,id);
 if(!l.options.some(o=>o.id===id))throw Error('Respuesta inválida.');
 return id===q.correctId;
}
function validQuestion(l:NonNullable<ReturnType<typeof byId>>,q:Question){const o=l.options.find(o=>o.id===q.correctId);return !!o&&(l.kind==='foh'?validFohQuestion(q):q.foh===undefined&&(l.kind==='stereo'?validStereoQuestion(q):q.stereo===undefined&&(l.kind==='space'?validSpaceQuestion(q):q.space===undefined&&(l.kind==='dynamics'?validDynamicsQuestion(q):q.dynamics===undefined&&(l.kind==='feedback'?validFeedbackQuestion(q):q.feedback===undefined&&(l.kind==='eq'?validEQQuestion(q):q.eq===undefined&&Number.isFinite(q.frequency)&&q.frequency>=o.from&&q.frequency<=o.to))))));}
export function validate(value:unknown):Progress{
  if(!value||typeof value!=='object')throw new Error('Progreso no válido.');
  const p=value as Progress;
  if(p.version!==1||!Array.isArray(p.results))throw new Error('Versión de progreso incompatible.');
  const legalMode=(mode:unknown)=>mode===undefined||['lesson','practice','diagnostic'].includes(String(mode));
  for(const r of p.results){
    const l=byId(r.lessonId);
    if(!l||r.total!==l.questions||!Number.isInteger(r.score)||r.score<0||r.score>r.total||typeof r.finishedAt!=='string'||!Number.isFinite(Date.parse(r.finishedAt)))throw new Error('Resultado no válido.');
    if(!legalMode(r.mode)||(r.day!==undefined&&!validDay(r.day)))throw new Error('Fecha o modo no válido.');
    if((l.kind==='eq'||l.kind==='feedback'||l.kind==='dynamics'||l.kind==='space'||l.kind==='stereo'||l.kind==='foh')&&r.questions===undefined||(r.questions!==undefined)!==(r.answers!==undefined))throw new Error('Detalle incompleto.');
    if(r.questions!==undefined){if(!Array.isArray(r.questions)||!Array.isArray(r.answers)||r.questions.length!==r.total||r.answers.length!==r.total)throw new Error('Detalle no válido.');
      for(let i=0;i<r.total;i++){const q=r.questions[i],a=r.answers[i];if(!validQuestion(l,q)||a.correct!==grade(l,q,a.optionId))throw new Error('Detalle no válido.');}if(r.answers.filter(a=>a.correct).length!==r.score)throw new Error('Puntuación inconsistente.');}
  }
  if(p.session!==null){
    const s=p.session,l=s&&byId(s.lessonId);
    if(!l||!legalMode(s.mode)||!['learn','quiz','feedback'].includes(s.phase)||!Number.isInteger(s.index)||s.index<0||s.index>=l.questions||!Array.isArray(s.questions)||s.questions.length!==l.questions||!Array.isArray(s.answers)||s.answers.length!==s.index+(s.phase==='feedback'?1:0)||s.phase==='learn'&&s.index!==0)throw new Error('Sesión no válida.');
    for(const q of s.questions){
      if(!validQuestion(l,q))throw new Error('Pregunta no válida.');
    }
    for(let i=0;i<s.answers.length;i++){const a=s.answers[i];if(a.correct!==grade(l,s.questions[i],a.optionId))throw new Error('Respuesta no válida.');}
  }
  validateRewards(p);
  return p;
}
export type ProgressStore={load:()=>Promise<Progress>;save:(p:Progress,expected:Progress)=>Promise<void>};
export function createStore():ProgressStore{
  let opening:Promise<IDBDatabase>|undefined;
  function db(){
    if(!opening)opening=new Promise((resolve,reject)=>{
      const req=indexedDB.open('sonar-academy',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('progress');
      req.onerror=()=>reject(req.error??new Error('IndexedDB no disponible.'));
      req.onblocked=()=>reject(new Error('Cierra otras ventanas de Sonar y vuelve a intentar.'));
      req.onsuccess=()=>{const d=req.result;d.onversionchange=()=>{d.close();opening=undefined;};resolve(d);};
    });
    return opening.catch(e=>{opening=undefined;throw e;});
  }
  return {
    async load(){const d=await db();return new Promise<Progress>((resolve,reject)=>{const tx=d.transaction('progress','readonly'), req=tx.objectStore('progress').get('state');req.onsuccess=()=>{try{resolve(req.result===undefined?initialProgress():validate(req.result));}catch(e){reject(e);}};req.onerror=()=>reject(req.error);tx.onabort=()=>reject(tx.error);});},
    async save(p,expected){validate(p);const d=await db();return new Promise<void>((resolve,reject)=>{
      const tx=d.transaction('progress','readwrite'), os=tx.objectStore('progress'), req=os.get('state');
      let conflict=false;
      req.onsuccess=()=>{
        const current=req.result===undefined?initialProgress():req.result;
        if(JSON.stringify(current)!==JSON.stringify(expected)){conflict=true;tx.abort();return;}
        os.put(p,'state');
      };
      tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);
      tx.onabort=()=>reject(conflict?new Error('El progreso cambió en otra ventana. Recarga para conservar los cambios.'):tx.error);
    });},
  };
}
