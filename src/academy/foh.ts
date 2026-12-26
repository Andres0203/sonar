import type {Lesson,Option,Question} from './curriculum';
import {assessFoh,FOH_CASES,validFohAdjustment,type FohAdjustment,type FohCase,type FohScene} from '../audio/foh';
export const FOH_LABELS:Record<FohCase,string>={eq:'Coloración de EQ',feedback:'Resonancia tonal',dynamics:'Compresión excesiva',delay:'Exceso de delay',polarity:'Polaridad invertida',combined:'Coloración + delay'};
const options:Option[]=FOH_CASES.map(id=>({id,label:FOH_LABELS[id],from:800,to:800,reference:800}));
export const FOH_LESSONS:Lesson[]=[{id:'foh1',world:'foh',kind:'foh',title:'Simulador FOH',description:'Diagnostica una señal problemática y aplica una corrección auditiva.',options,questions:12}];
export type FohContext={seed:number;difficulty:0|1|2};
export function fohQuestion(id:string,random:()=>number,difficulty:0|1|2=0):Question{return {frequency:800,correctId:id,foh:{seed:Math.floor(random()*0x100000000)>>>0,difficulty}};}
export function validFohQuestion(q:Question){return q.frequency===800&&q.eq===undefined&&q.feedback===undefined&&q.dynamics===undefined&&q.space===undefined&&q.stereo===undefined&&!!q.foh&&Number.isInteger(q.foh.seed)&&q.foh.seed>=0&&q.foh.seed<=0xffffffff&&[0,1,2].includes(q.foh.difficulty)&&FOH_CASES.some(id=>id===q.correctId);}
export function fohScene(q:Question):FohScene{if(!validFohQuestion(q))throw Error('Pregunta FOH inválida');return {...q.foh!,fault:q.correctId as FohCase};}
export function fohAnswerId(diagnosis:FohCase,a:FohAdjustment){return [diagnosis,a.frequency,a.gainDb,a.q,a.ratio,a.send,Number(a.flip)].join(':');}
export function parseFohAnswer(id:string){if(typeof id!=='string'||id.length>80)throw Error('Respuesta FOH inválida');const [d,...parts]=id.split(':');const [frequency,gainDb,q,ratio,send,flip]=parts.map(Number);const diagnosis=d as FohCase,adjust={frequency,gainDb,q,ratio,send,flip:flip===1};if(!FOH_CASES.includes(diagnosis)||!validFohAdjustment(adjust)||fohAnswerId(diagnosis,adjust)!==id)throw Error('Respuesta FOH inválida');return {diagnosis,adjust};}
export function gradeFoh(q:Question,id:string){const {diagnosis,adjust}=parseFohAnswer(id);return diagnosis===q.correctId&&assessFoh(fohScene(q),adjust).correct;}
export function fohAnswerLabel(id:string){const {diagnosis,adjust:a}=parseFohAnswer(id);const actions=[a.gainDb?a.frequency+" Hz / "+a.gainDb+" dB / Q "+a.q:"",a.ratio?"ratio "+a.ratio+":1":"",a.send>=0?"delay "+a.send+"%":"",a.flip?"invertir R":""].filter(Boolean);return FOH_LABELS[diagnosis]+" · "+(actions.join(", ")||"sin ajuste");}
