import type {EQ,FilterKind,SourceSpec} from '../audio/dsp';
import type {Lesson,Option,Question} from './curriculum';
export const MATCH_FREQUENCIES=[250,800,2500] as const;
export const MATCH_GAINS=[-6,6] as const;
export const MATCH_QS=[.7,2.8] as const;
export const matchId=(f:number,g:number,q:number)=>[f,g,q].join(':');
const matchOptions=MATCH_FREQUENCIES.flatMap(f=>MATCH_GAINS.flatMap(g=>MATCH_QS.map(q=>option(matchId(f,g,q),f+' Hz · '+signed(g)+' dB · Q '+q))));
function signed(n:number){return n>0?'+'+n:String(n);}
function option(id:string,label:string):Option{return {id,label,from:800,to:800,reference:800};}
const opts=(values:number[],unit:string)=>values.map(v=>option(String(v),v+unit));
const lesson=(id:string,title:string,description:string,options:Option[],questions:number):Lesson=>({id,world:'equalization',kind:'eq',title,description,options,questions});
export const EQ_LESSONS:Lesson[]=[
 lesson('eq1','Frequency Hunt','Identifica la frecuencia central realzada en ruido de banda ancha.',opts([125,250,500,800,1000,2000,4000],' Hz'),14),
 lesson('eq2','Boost or Cut','Distingue un realce de una atenuación con la frecuencia central indicada.',[option('boost','Realce'),option('cut','Atenuación')],8),
 lesson('eq3','Gain Match','Estima la ganancia positiva del Bell, con frecuencia y Q indicados.',[3,6,9,12].map(g=>option(String(g),signed(g)+' dB')),8),
 lesson('eq4','Q Factor','Reconoce el ancho de banda de un Bell; Q alto significa más estrecho.',opts([.5,1.4,4],' Q'),9),
 lesson('eq5','Filter Recognition','Distingue Bell, paso alto, paso bajo y estanterías.',[option('bell','Bell'),option('highpass','Paso alto (HPF)'),option('lowpass','Paso bajo (LPF)'),option('lowshelf','Low shelf'),option('highshelf','High shelf')],10),
 lesson('eq6','EQ Match','Ajusta frecuencia, ganancia y Q hasta igualar auditivamente la referencia.',matchOptions,16),
];
export type EQContext={seed:number;difficulty:0|1|2};
export function eqQuestion(id:string,random:()=>number,difficulty:0|1|2=0):Question{
 return {frequency:800,correctId:id,eq:{seed:Math.floor(random()*0x100000000)>>>0,difficulty}};
}
export function validEQQuestion(q:Question){return q.frequency===800&&!!q.eq&&Number.isInteger(q.eq.seed)&&q.eq.seed>=0&&q.eq.seed<=0xffffffff&&[0,1,2].includes(q.eq.difficulty);}
export function candidateFor(id:string):EQ{
 const [frequency,gainDb,q]=id.split(':').map(Number);
 if(!MATCH_FREQUENCIES.some(f=>f===frequency)||!MATCH_GAINS.some(g=>g===gainDb)||!MATCH_QS.some(v=>v===q)||id!==matchId(frequency,gainDb,q))throw Error('Ajuste inválido');
 return {frequency,gainDb,q};
}
export function eqExample(l:Lesson,q:Question):{source:SourceSpec;target:EQ;hint:string}{
 if(l.kind!=='eq'||!validEQQuestion(q)||!l.options.some(o=>o.id===q.correctId))throw Error('Ejercicio EQ inválido');
 const {seed,difficulty:d}=q.eq!, id=q.correctId;
 const f=[500,800,1000,2000][seed%4], center=d===0?800:f;
 const source:SourceSpec={kind:d===2&&(seed&4)?'white':'pink',frequency:800,seconds:1.5,seed};
 let target:EQ,hint='';
 switch(l.id){
 case 'eq1':target={frequency:Number(id),gainDb:[12,9,6][d],q:[1.4,2,2.8][d]};hint='Identifica la frecuencia central realzada.';break;
 case 'eq2':target={frequency:center,gainDb:(id==='boost'?1:-1)*[12,9,6][d],q:1.4};hint='Frecuencia central: '+center+' Hz · Q 1,4';break;
 case 'eq3':target={frequency:center,gainDb:Number(id),q:[.7,1.4,2.8][d]};hint='Frecuencia central: '+center+' Hz · Q '+target.q;break;
 case 'eq4':target={frequency:center,gainDb:[12,9,6][d],q:Number(id)};hint='Frecuencia central: '+center+' Hz · +'+target.gainDb+' dB';break;
 case 'eq5':{const kind=id as FilterKind;target={kind,frequency:center,gainDb:kind==='highpass'||kind==='lowpass'?0:[12,9,6][d],q:kind==='highpass'||kind==='lowpass'?Math.SQRT1_2:1.4};hint='Frecuencia central o de corte: '+center+' Hz';break;}
 case 'eq6':target=candidateFor(id);hint='Compara la referencia con tu ajuste. No hay curva visible durante la prueba.';break;
 default:throw Error('Lección EQ desconocida');
 }
 return {source,target,hint};
}
export function difficultyFor(history:readonly {score:number;total:number}[]):0|1|2{
 const recent=history.slice(-2);if(!recent.length)return 0;
 const accuracy=recent.reduce((s,r)=>s+r.score/r.total,0)/recent.length;
 return accuracy>=.9?2:accuracy>=.8?1:0;
}
