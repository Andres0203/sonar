import {FOH_LESSONS,fohQuestion,type FohContext} from "./foh";
import {STEREO_LESSONS,stereoQuestion,type StereoContext} from "./stereo";
import {SPACE_LESSONS,spaceQuestion,type SpaceContext} from './space';
import {DYNAMICS_LESSONS,dynamicsQuestion,type DynamicsContext} from './dynamics';
import {FEEDBACK_LESSONS,feedbackQuestion,type FeedbackContext} from './feedback';
import {EQ_LESSONS,eqQuestion,type EQContext} from './eq';
export type Option = {id:string;label:string;from:number;to:number;reference:number};
export type Lesson = {id:string;world:'ranges'|'frequencies'|'equalization'|'feedback'|'dynamics'|'space'|'stereo'|'foh';title:string;description:string;options:Option[];questions:number;kind:'range'|'exact'|'eq'|'feedback'|'dynamics'|'space'|'stereo'|'foh'};
const band=(id:string,label:string,from:number,to:number,reference:number):Option=>({id,label,from,to,reference});
export const REGIONS=[
  band('sub','Subgraves',20,60,50),
  band('bass','Graves',60,250,125),
  band('lowmid','Medios bajos',250,500,350),
  band('mid','Medios',500,2000,800),
  band('highmid','Medios altos',2000,4000,2800),
  band('presence','Presencia',4000,6000,5000),
  band('treble','Agudos',6000,20000,8000),
];
const exact=(values:number[])=>values.map(f=>band(String(f),f>=1000?(f/1000).toLocaleString('es-CO')+' kHz':f+' Hz',f,f,f));
export const LESSONS:Lesson[]=[
  {id:'r1',world:'ranges',title:'Graves y agudos',description:'Distingue los extremos del espectro.',kind:'range',options:[band('low','Graves',60,250,125),band('high','Agudos',4000,12000,6000)],questions:8},
  {id:'r2',world:'ranges',title:'Tres regiones',description:'Separa graves, medios y agudos.',kind:'range',options:[band('low','Graves',60,250,125),band('mid','Medios',250,4000,800),band('high','Agudos',4000,12000,6000)],questions:9},
  {id:'r3',world:'ranges',title:'Cinco regiones',description:'Aprende a separar las zonas medias.',kind:'range',options:[band('low','Graves',60,250,125),REGIONS[2],REGIONS[3],REGIONS[4],band('high','Agudos',4000,12000,6000)],questions:10},
  {id:'r4',world:'ranges',title:'Siete regiones',description:'Explora todo el mapa de frecuencias.',kind:'range',options:REGIONS,questions:14},
  {id:'f1',world:'frequencies',title:'Frecuencias ancla',description:'Memoriza 125, 500 y 2.000 Hz.',kind:'exact',options:exact([125,500,2000]),questions:9},
  {id:'f2',world:'frequencies',title:'Octavas',description:'Recorre las frecuencias de referencia por octavas.',kind:'exact',options:exact([63,125,250,500,1000,2000,4000,8000]),questions:16},
  {id:'f3',world:'frequencies',title:'Tercios de octava · graves',description:'Afina la región entre 100 y 315 Hz.',kind:'exact',options:exact([100,125,160,200,250,315]),questions:12},
  {id:'f4',world:'frequencies',title:'Tercios de octava · medios',description:'Aprende a separar 400, 500, 630, 800, 1.000 y 1.250 Hz.',kind:'exact',options:exact([400,500,630,800,1000,1250]),questions:12},
  {id:'f5',world:'frequencies',title:'Tercios de octava · agudos',description:'Reconoce la región de 1,6 a 8 kHz.',kind:'exact',options:exact([1600,2000,2500,3150,4000,5000,6300,8000]),questions:16},
  ...EQ_LESSONS,
  ...FEEDBACK_LESSONS,
  ...DYNAMICS_LESSONS,
  ...SPACE_LESSONS,
  ...STEREO_LESSONS,
  ...FOH_LESSONS,
];
export type Question={frequency:number;correctId:string;eq?:EQContext;feedback?:FeedbackContext;dynamics?:DynamicsContext;space?:SpaceContext;stereo?:StereoContext;foh?:FohContext};
export function questionsFor(lesson:Lesson,random:()=>number=Math.random,difficulty:0|1|2=0):Question[]{
  // Every label appears at least once; shuffle each cycle so the correct answer is not predictable.
  const result:Question[]=[];
  while(result.length<lesson.questions){
    const ids=[...lesson.options];
    for(let i=ids.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
    // Avoid consecutive identical answers across cycle boundaries where possible.
    if(result.length&&ids.length>1&&ids[0].id===result.at(-1)?.correctId){[ids[0],ids[1]]=[ids[1],ids[0]];}
    for(const option of ids){
      // Avoid boundary ambiguity and the extreme ends of hearing/equipment response in early training.
      const low=Math.max(option.from,35),high=Math.min(option.to,10000);
      const f=lesson.kind==='exact'?option.reference:Math.round(Math.exp(Math.log(low)+(Math.log(high)-Math.log(low))*(.18+.64*random())));
      result.push(lesson.kind==='foh'?fohQuestion(option.id,random,difficulty):lesson.kind==='stereo'?stereoQuestion(option.id,random,difficulty):lesson.kind==='space'?spaceQuestion(option.id,random,difficulty):lesson.kind==='dynamics'?dynamicsQuestion(option.id,random,difficulty):lesson.kind==='feedback'?feedbackQuestion(option.id,random,difficulty):lesson.kind==='eq'?eqQuestion(option.id,random,difficulty):{frequency:f,correctId:option.id});
      if(result.length===lesson.questions)break;
    }
  }
  return result;
}
export const PASS_RATIO=.8;
export const required=(lesson:Lesson)=>Math.ceil(lesson.questions*PASS_RATIO);
export function describe(option:Option){return option.from===option.to?option.label:option.from.toLocaleString('es-CO')+'–'+option.to.toLocaleString('es-CO')+' Hz';}
export function byId(id:string){return LESSONS.find(l=>l.id===id);}
