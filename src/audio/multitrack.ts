import {applyEQ,fade,metrics,PEAK_LIMIT,TARGET_RMS} from './dsp';
import {processDynamics} from './dynamics';
import {panSignal,stereoMetrics,stereoCorrelation,foldMono,type StereoBuffer,type StereoPair} from './stereo';
import {resample,validateRecording,type Recording} from './recordings';
export const MIX_MAX_SECONDS=6;
export const MIX_FREQ=[125,250,500,800,1000,1250,1600,2000,2500,3150,4000,6300,8000];
export const MIX_GAIN=[-12,-9,-6,-3,0,3,6,9,12];
export const MIX_Q=[.7,1.4,3,6];
export const MIX_RATIO=[0,1,2,4,8,12]; // 0 keep original
export const MIX_SEND=[-1,0,15,30,45,60]; // -1 keep original
export type MixAdjustment={frequency:number;gain:number;q:number;ratio:number;send:number};
export const MIX_DEFAULT:MixAdjustment={frequency:500,gain:0,q:1.4,ratio:0,send:-1};
export type MixScene={seed:number;difficulty:0|1|2};
export type MixFault={frequency:number;gain:number;q:number;ratio:number;send:number};
export type MixAssessment={correct:boolean;channels:{before:number;after:number;improvementDb:number;levelErrorDb:number;correct:boolean}[]};
export const defaultMix=(n:number)=>Array.from({length:n},()=>({...MIX_DEFAULT}));
export function validateTracks(tracks:Recording[]){
 if(!Array.isArray(tracks)||tracks.length<3||tracks.length>4)throw Error('Se necesitan de 3 a 4 canales.');
 for(const r of tracks)validateRecording(r,MIX_MAX_SECONDS);return tracks;
}
function validScene(s:MixScene){if(!s||![0,1,2].includes(s.difficulty)||!Number.isInteger(s.seed)||s.seed<0||s.seed>0xffffffff)throw Error('Caso inválido.');}
function validAdjust(a:MixAdjustment[],n:number){if(!Array.isArray(a)||a.length!==n||a.some(x=>!x||!MIX_FREQ.includes(x.frequency)||!MIX_GAIN.includes(x.gain)||!MIX_Q.includes(x.q)||!MIX_RATIO.includes(x.ratio)||!MIX_SEND.includes(x.send)))throw Error('Ajustes inválidos.');}
export function mixFaults(scene:MixScene,n:number):MixFault[]{
 validScene(scene);if(![3,4].includes(n))throw Error('Canales inválidos.');
 const d=scene.difficulty,first=scene.seed%n,second=(first+1+(Math.floor(scene.seed/n)%(n-1)))%n,third=Array.from({length:n},(_,i)=>i).find(i=>i!==first&&i!==second)!;
 const candidates=[[250,500,2500],[125,250,500],[500,800,2500],[500,1000,2500]][first];const freq=candidates[Math.floor(scene.seed/7)%candidates.length],gain=[12,9,6][d]*(scene.seed%2===0?1:-1);
 const faults=Array.from({length:n},()=>({frequency:500,gain:0,q:.7,ratio:1,send:0}));
 faults[first]={frequency:freq,gain,q:d===2?1.4:.7,ratio:1,send:0};
 if(d>=1)faults[second].ratio=d===1?12:8;
 else faults[second].send=60;
 if(d===2)faults[third].send=45;
 return faults;
}
export function suggestedMix(scene:MixScene,n:number):MixAdjustment[]{return mixFaults(scene,n).map(f=>({...MIX_DEFAULT,frequency:f.frequency,gain:-f.gain,q:f.q,ratio:f.ratio!==1?1:0,send:f.send?0:-1}));}
const channelCache=new WeakMap<Recording,Map<number,Float32Array<ArrayBuffer>>>();
function normalize(r:Recording,rate:number,n:number){
 let rates=channelCache.get(r);if(!rates){rates=new Map();channelCache.set(r,rates);}
 let x=rates.get(rate);
 if(!x){x=resample(r,rate,MIX_MAX_SECONDS);const m=metrics(x);const scale=Math.min(.65/m.peak,.12/m.rms);x=x.map(v=>v*scale);if(rates.size>=2)rates.delete(rates.keys().next().value!);rates.set(rate,x);}
 const out=new Float32Array(n);out.set(x.subarray(0,n));return out;
}
function renderer(rate:number,tracks:Recording[],scene:MixScene){
 validateTracks(tracks);validScene(scene);
 if(!Number.isInteger(rate)||rate<18000||rate>96000)throw Error('Rango de muestreo inválido.');
 const n=Math.round(rate*Math.min(MIX_MAX_SECONDS,Math.max(...tracks.map(x=>x.data.length/x.rate))))+Math.round(rate*.32);
 const faults=mixFaults(scene,tracks.length),dry=tracks.map(r=>normalize(r,rate,n)),bypass=defaultMix(tracks.length);
 function render(a:MixAdjustment[],clean=false){
  validAdjust(a,tracks.length);
  return dry.map((input,i)=>{
   const f=faults[i],adj=a[i],ratio=clean?1:adj.ratio||f.ratio;
   let x=ratio===1?input.slice():processDynamics(input,rate,{kind:'compressor',thresholdDb:-30,ratio,attackMs:2,releaseMs:130}).data;
   if(!clean&&f.gain)x=applyEQ(x,rate,{frequency:f.frequency,gainDb:f.gain,q:f.q});
   if(!clean&&adj.gain)x=applyEQ(x,rate,{frequency:adj.frequency,gainDb:adj.gain,q:adj.q});
   const send=clean?0:(adj.send===-1?f.send:adj.send)/100;
   if(send){const d=Math.round(rate*.135),orig=x;x=orig.map((v,j)=>v+send*(j>=d?orig[j-d]:0)+send*.35*(j>=2*d?orig[j-2*d]:0));}
   fade(x,rate);return x;
  });
 }
 return {render,clean:()=>render(bypass,true),initial:()=>render(bypass)};
}
function mix(data:Float32Array[],solo:number|null):StereoBuffer{
 const out:StereoBuffer=[new Float32Array(data[0].length),new Float32Array(data[0].length)];
 for(let i=0;i<data.length;i++){if(solo!==null&&solo!==i)continue;const [l,r]=panSignal(data[i],i===0?0:i===1?-.35:i===2?.35:0);for(let j=0;j<l.length;j++){out[0][j]+=l[j];out[1][j]+=r[j];}}
 return out;
}
export function prepareMultitrack(rate:number,tracks:Recording[],scene:MixScene,adjust:MixAdjustment[],solo:number|null=null):StereoPair{
 if(solo!==null&&(!Number.isInteger(solo)||solo<0||solo>=tracks.length))throw Error('Canal inválido.');
 const r=renderer(rate,tracks,scene),clean=mix(r.clean(),null),initial=r.initial(),a=mix(initial,solo),b=mix(r.render(adjust),solo);
 // Fixed scale from full mix regardless of solo and corrections. Independent emergency peak guard only.
 const ref=mix(initial,null),base=Math.min(TARGET_RMS/stereoMetrics(clean).rms,PEAK_LIMIT/(2*Math.max(stereoMetrics(clean).peak,stereoMetrics(ref).peak)));
 for(const ch of a)for(let i=0;i<ch.length;i++)ch[i]*=base;
 const gain=Math.min(base,PEAK_LIMIT/stereoMetrics(b).peak);
 for(const ch of b)for(let i=0;i<ch.length;i++)ch[i]*=gain;
 const mb=stereoMetrics(b),loss=stereoMetrics(foldMono(b)).rms/mb.rms;
 return {a,b,aMetrics:stereoMetrics(a),bMetrics:mb,correlation:stereoCorrelation(b),monoLossDb:loss?20*Math.log10(loss):-Infinity};
}
function residual(x:Float32Array,t:Float32Array){let err=0,power=0;for(let i=0;i<x.length;i++){err+=(x[i]-t[i])**2;power+=t[i]**2;}return Math.sqrt(err/power);}
export function assessMultitrack(tracks:Recording[],scene:MixScene,adjust:MixAdjustment[]):MixAssessment{
 const r=renderer(48000,tracks,scene),target=r.clean(),bad=r.initial(),corrected=r.render(adjust);
 const channels=target.map((t,i)=>{
  const before=residual(bad[i],t),after=residual(corrected[i],t),improvementDb=Math.min(60,20*Math.log10(Math.max(before,1e-8)/Math.max(after,1e-8))),levelErrorDb=20*Math.log10(metrics(corrected[i]).rms/metrics(t).rms);
  // Check each channel independently: masking or compensating elsewhere cannot pass the case.
  const correct=before<.025?after<.025:after<=Math.min(.17,before*.55)&&improvementDb>=5&&Math.abs(levelErrorDb)<=1.5;
  return {before,after,improvementDb,levelErrorDb,correct};
 });
 return {correct:channels.every(c=>c.correct),channels};
}
