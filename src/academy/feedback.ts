import type {Lesson,Option,Question} from './curriculum';
import {FEEDBACK_FREQUENCIES,assessCorrection,validCut,type FeedbackScene} from '../audio/feedback';
import type {EQ} from '../audio/dsp';
const option=(id:string,label:string):Option=>({id,label,from:800,to:800,reference:800});
const frequencies=FEEDBACK_FREQUENCIES.map(f=>option(String(f),f+' Hz'));
const pairs=[[125,800],[250,1000],[500,2000],[800,3150],[1000,4000],[2000,8000]];
const lesson=(id:string,title:string,description:string,options:Option[],questions:number):Lesson=>({id,title,description,options,questions,world:'feedback',kind:'feedback'});
export const FEEDBACK_LESSONS=[
 lesson('fb1','¿Hay feedback?','Distingue ruido limpio de una resonancia tonal simulada.',[option('clean','Sin feedback'),option('ring','Con feedback')],8),
 lesson('fb2','Feedback Hunt','Identifica la frecuencia del acople simulado.',frequencies,20),
 lesson('fb3','Corrección de feedback','Atenúa una resonancia sin recortar innecesariamente las frecuencias vecinas.',frequencies,20),
 lesson('fb4','Feedback múltiple','Identifica y corrige dos resonancias simultáneas con dos bandas.',pairs.map(p=>option(p.join('+'),p.join(' + ')+' Hz')),12),
];
export type FeedbackContext={seed:number;difficulty:0|1|2};
export const correctionLesson=(l:Lesson)=>l.id==='fb3'||l.id==='fb4';
export function feedbackQuestion(id:string,random:()=>number,difficulty:0|1|2=0):Question{return {frequency:800,correctId:id,feedback:{seed:Math.floor(random()*0x100000000)>>>0,difficulty}};}
export function validFeedbackQuestion(q:Question){return q.frequency===800&&q.eq===undefined&&!!q.feedback&&Number.isInteger(q.feedback.seed)&&q.feedback.seed>=0&&q.feedback.seed<=0xffffffff&&[0,1,2].includes(q.feedback.difficulty);}
export function sceneFor(l:Lesson,q:Question):FeedbackScene{
 if(l.kind!=='feedback'||!validFeedbackQuestion(q)||!l.options.some(o=>o.id===q.correctId))throw Error('Pregunta de feedback inválida');
 const {seed,difficulty}=q.feedback!;
 const fs=l.id==='fb1'?(q.correctId==='clean'?[]:[FEEDBACK_FREQUENCIES[seed%FEEDBACK_FREQUENCIES.length]]):q.correctId.split('+').map(Number);
 return {seed,difficulty,frequencies:fs};
}
export const correctionId=(filters:readonly EQ[])=>filters.map(f=>[f.frequency,f.gainDb,f.q].join(':')).join('|');
export function parseCorrection(l:Lesson,id:string):EQ[]{
 if(!correctionLesson(l)||typeof id!=='string'||id.length>80)throw Error('Ajuste inválido');
 const filters=id.split('|').map(part=>{const [frequency,gainDb,q]=part.split(':').map(Number);return {frequency,gainDb,q};});
 if(filters.length!==(l.id==='fb4'?2:1)||!filters.every(validCut)||correctionId(filters)!==id)throw Error('Ajuste inválido');
 return filters;
}
export function suggestedCorrection(scene:FeedbackScene):EQ[]{return scene.frequencies.map(frequency=>({frequency,gainDb:-9,q:6}));}
export function gradeFeedback(l:Lesson,q:Question,id:string){
 if(correctionLesson(l))return assessCorrection(sceneFor(l,q),parseCorrection(l,id)).correct;
 if(!l.options.some(o=>o.id===id))throw Error('Respuesta inválida');
 return id===q.correctId;
}
export function feedbackAnswerLabel(l:Lesson,id:string){return correctionLesson(l)?parseCorrection(l,id).map(f=>f.frequency+' Hz · '+f.gainDb+' dB · Q '+f.q).join(' / '):l.options.find(o=>o.id===id)!.label;}
