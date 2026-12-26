import {applyEQ,coefficients,fade,metrics,rawSignal,PEAK_LIMIT,type EQ,type Pair} from './dsp';
export const FEEDBACK_RMS=.025;
export type FeedbackScene={seed:number;frequencies:number[];difficulty:0|1|2};
export const FEEDBACK_FREQUENCIES=[125,250,500,630,800,1000,1250,1600,2000,2500,3150,4000,5000,6300,8000] as const;
export const CUTS=[-3,-6,-9,-12] as const;
export const QS=[2,6,12] as const;
export function validCut(e:EQ){return (e.kind===undefined||e.kind==='bell')&&FEEDBACK_FREQUENCIES.some(f=>f===e.frequency)&&CUTS.some(g=>g===e.gainDb)&&QS.some(q=>q===e.q);}
export function acceptedScene(s:FeedbackScene){
 return Number.isInteger(s.seed)&&s.seed>=0&&s.seed<=0xffffffff&&[0,1,2].includes(s.difficulty)&&Array.isArray(s.frequencies)&&s.frequencies.length<=2&&s.frequencies.every(f=>FEEDBACK_FREQUENCIES.some(v=>v===f))&&new Set(s.frequencies).size===s.frequencies.length;
}
/** Finite prerecorded-style simulation: no mic, recursion, loop gain or live feedback. */
export function prepareFeedback(rate:number,scene:FeedbackScene,correction?:readonly EQ[]):Pair{
 if(!acceptedScene(scene)||correction!==undefined&&(correction.length<1||correction.length>2||!correction.every(validCut)))throw Error('Escena o ajuste de feedback inválido');
 const clean=rawSignal(rate,{kind:scene.difficulty===2&&(scene.seed&4)?'white':'pink',frequency:800,seconds:1.5,seed:scene.seed});
 const scale=FEEDBACK_RMS/metrics(clean).rms;
 for(let i=0;i<clean.length;i++)clean[i]*=scale;
 const noisy=clean.slice();
 // RMS of each sine relative to the broadband RMS. Smooth onset; no runaway gain.
 const amp=FEEDBACK_RMS*Math.SQRT2*10**([-3,-9,-15][scene.difficulty]/20)/Math.sqrt(Math.max(1,scene.frequencies.length));
 for(const [index,f] of scene.frequencies.entries()){
  if(f>rate*.45)throw Error('Frecuencia no compatible con el muestreo');
  const phase=2*Math.PI*((scene.seed>>>index*8)&255)/256;
  for(let i=0;i<noisy.length;i++){
   const t=i/rate, x=Math.max(0,Math.min(1,(t-.12-index*.13)/.24));
   const env=.5-.5*Math.cos(Math.PI*x);
   noisy[i]+=amp*env*Math.sin(2*Math.PI*f*t+phase);
  }
 }
 const a=correction===undefined?clean:noisy;
 let b=correction===undefined?noisy:noisy.slice();
 if(correction)for(const filter of correction)b=applyEQ(b,rate,filter);
 fade(a,rate);fade(b,rate);
 const ma=metrics(a),mb=metrics(b),common=Math.min(1,PEAK_LIMIT/Math.max(ma.peak,mb.peak));
 for(let i=0;i<a.length;i++){a[i]*=common;b[i]*=common;}
 return {a,b,aMetrics:metrics(a),bMetrics:metrics(b)};
}
/** Exact magnitude of normalized biquad cascade, evaluated at a specified frequency. */
export function responseDb(rate:number,filters:readonly EQ[],f:number){
 const w=2*Math.PI*f/rate,c=Math.cos(w),s=Math.sin(w),c2=Math.cos(2*w),s2=Math.sin(2*w);
 return filters.reduce((db,eq)=>{
  const {b0,b1,b2,a1,a2}=coefficients(rate,eq);
  const num=(b0+b1*c+b2*c2)**2+(b1*s+b2*s2)**2;
  const den=(1+a1*c+a2*c2)**2+(a1*s+a2*s2)**2;
  return db+10*Math.log10(num/den);
 },0);
}
/** Grade attenuation at targets and collateral damage at half-octave neighbors.
 * 48 kHz scoring reference makes historical validation device-independent. */
export function assessCorrection(scene:FeedbackScene,filters:readonly EQ[]){
 if(!acceptedScene(scene)||!scene.frequencies.length||filters.length!==scene.frequencies.length||!filters.every(validCut))throw Error('Corrección inválida');
 const attenuation=scene.frequencies.map(f=>-responseDb(48000,filters,f));
 const neighbors=scene.frequencies.flatMap(f=>[f/Math.SQRT2,f*Math.SQRT2]).filter(f=>scene.frequencies.every(t=>Math.abs(Math.log2(f/t))>=.49));
 const collateral=Math.max(0,...neighbors.map(f=>-responseDb(48000,filters,f)));
 const correct=attenuation.every(a=>a>=7.5&&a<=14)&&collateral<=1.5;
 return {attenuation,collateral,correct};
}
