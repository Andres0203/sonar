import {applyEQ,fade,metrics,PEAK_LIMIT,rawSignal,TARGET_RMS,type EQ} from './dsp';
import {processDynamics} from './dynamics';
import {foldMono,stereoCorrelation,stereoMetrics,type StereoBuffer,type StereoPair} from './stereo';
import {responseDb} from './feedback';
export const FOH_CASES=['eq','feedback','dynamics','delay','polarity','combined'] as const;
export type FohCase=typeof FOH_CASES[number];
export type FohScene={seed:number;difficulty:0|1|2;fault:FohCase};
export const FOH_FREQUENCIES=[125,250,500,630,800,1000,1250,1600,2000,2500,3150,4000,5000,6300,8000] as const;
export const FOH_GAINS=[0,-3,-6,-9,-12] as const;
export const FOH_Q=[.7,1.4,3,6,12] as const;
export const FOH_RATIOS=[0,1,2,4,8] as const; // 0 = keep
export const FOH_SENDS=[-1,0,15,35] as const; // -1 = keep
export type FohAdjustment={frequency:number;gainDb:number;q:number;ratio:number;send:number;flip:boolean};
export const FOH_DEFAULT:FohAdjustment={frequency:500,gainDb:0,q:1.4,ratio:0,send:-1,flip:false};
export const FOH_SECONDS=2.4;
export function validFohAdjustment(a:FohAdjustment){return !!a&&FOH_FREQUENCIES.some(v=>v===a.frequency)&&FOH_GAINS.some(v=>v===a.gainDb)&&FOH_Q.some(v=>v===a.q)&&FOH_RATIOS.some(v=>v===a.ratio)&&FOH_SENDS.some(v=>v===a.send)&&typeof a.flip==='boolean';}
export function validFohScene(s:FohScene){return !!s&&FOH_CASES.includes(s.fault)&&Number.isInteger(s.seed)&&s.seed>=0&&s.seed<=0xffffffff&&[0,1,2].includes(s.difficulty);}
export function faultSettings(s:FohScene){
 if(!validFohScene(s))throw Error('Escenario inválido');
 const eq=['eq','combined'].includes(s.fault),ring=s.fault==='feedback',freqs=ring?[800,1250,2500,4000]:[250,500,1000,2000];
 return {frequency:freqs[s.seed%freqs.length],boost:eq?[9,6,6][s.difficulty]:0,q:s.difficulty===2?1.4:.7,ring,ratio:s.fault==='dynamics'?8:2,send:s.fault==='delay'||s.fault==='combined'?[55,45,35][s.difficulty]:0,flip:s.fault==='polarity'};
}
export function suggestedFoh(s:FohScene):FohAdjustment{
 const f=faultSettings(s);return {...FOH_DEFAULT,frequency:f.frequency,gainDb:f.ring?-12:-f.boost,q:f.ring?12:f.q,ratio:f.ratio===8?2:0,send:f.send?0:-1,flip:f.flip};
}
/** Original deterministic, nonmusical test material: band-limited broadband bursts with varying envelopes. */
function source(rate:number,s:FohScene,seconds:number){
 const noise=rawSignal(rate,{kind:s.seed%2?'white':'pink',frequency:800,seconds,seed:s.seed});
 const x=applyEQ(applyEQ(noise,rate,{kind:'highpass',frequency:100,gainDb:0,q:.707}),rate,{kind:'lowpass',frequency:Math.min(6500,rate*.4),gainDb:0,q:.707});
 const peak=metrics(x).peak;
 return x.map((v,i)=>{const t=i/rate,phase=(t+.031*(s.seed%4))%.48,env=phase<.25?Math.min(1,phase/.015)*Math.min(1,(.25-phase)/.045):.035;return v/peak*(.04+env*(.35+.25*Math.sin(t*13)**2));});
}
const dynamics=(x:Float32Array,rate:number,ratio:number)=>processDynamics(x,rate,{kind:'compressor',thresholdDb:-25,ratio,attackMs:5,releaseMs:100}).data;
function renderer(rate:number,s:FohScene){
 const f=faultSettings(s),input=source(rate,s,FOH_SECONDS),compressed=new Map<number,Float32Array>();
 return (a:FohAdjustment,clean=false):StereoBuffer=>{
 const ratio=clean?2:a.ratio||f.ratio;
 let base=compressed.get(ratio);if(!base){base=dynamics(input,rate,ratio);compressed.set(ratio,base);}
 // Every branch owns its PCM; the cached compressor output is never mutated.
 let data=Float32Array.from(base);
 if(!clean){
  if(f.boost)data=applyEQ(data,rate,{frequency:f.frequency,gainDb:f.boost,q:f.q});
  if(f.ring){const amp=metrics(data).rms*Math.SQRT2*([1.15,.9,.7][s.difficulty]);for(let i=0;i<data.length;i++)data[i]+=amp*Math.min(1,i/(rate*.15))*Math.sin(2*Math.PI*f.frequency*i/rate);}
  if(a.gainDb)data=applyEQ(data,rate,{frequency:a.frequency,gainDb:a.gainDb,q:a.q});
  const send=(a.send===-1?f.send:a.send)/100;
  if(send){const delay=Math.round(rate*.135),original=data;data=original.map((v,i)=>v+send*(i>=delay?original[i-delay]:0)+send*.35*(i>=2*delay?original[i-2*delay]:0));}
 }
 fade(data,rate);return [data,data.map(v=>v*(!clean&&f.flip!==a.flip?-1:1))];
 };
}
const scale=(s:StereoBuffer,g:number)=>{for(const x of s)for(let i=0;i<x.length;i++)x[i]*=g;};
export function prepareFoh(rate:number,s:FohScene,adjust:FohAdjustment,mono=false):StereoPair{
 if(!validFohScene(s)||!validFohAdjustment(adjust)||!Number.isInteger(rate)||rate<18000||rate>192000||typeof mono!=='boolean')throw Error('Simulación FOH inválida');
 const render=renderer(rate,s),a=render(FOH_DEFAULT),b=render(adjust),target=render(FOH_DEFAULT,true);
 const ma=stereoMetrics(a),mt=stereoMetrics(target),mb=stereoMetrics(b);
 // Fixed reference scale; candidate has independent emergency peak guard, not RMS normalization.
 const gain=Math.min(TARGET_RMS/mt.rms,PEAK_LIMIT/(3*Math.max(ma.peak,mt.peak)));
 scale(a,gain);scale(b,Math.min(gain,PEAK_LIMIT/mb.peak));
 const ref=mono?foldMono(a):a,out=mono?foldMono(b):b,loss=stereoMetrics(foldMono(b)).rms/stereoMetrics(b).rms;
 return {a:ref,b:out,aMetrics:stereoMetrics(ref),bMetrics:stereoMetrics(out),correlation:stereoCorrelation(b),monoLossDb:loss?20*Math.log10(loss):-Infinity};
}
const errorRatio=(target:StereoBuffer,x:StereoBuffer)=>{let err=0,power=0;for(let c=0;c<2;c++)for(let i=0;i<x[c].length;i++){err+=(x[c][i]-target[c][i])**2;power+=target[c][i]**2;}return Math.sqrt(err/power);};
export type FohAssessment={before:number;after:number;improvementDb:number;levelErrorDb:number;correct:boolean;attenuation?:number;collateral?:number};
const cache=new Map<string,FohAssessment>();
/** Device-independent 48 kHz evaluation on actual rendered PCM, not preset equality.
 * Full 2.4 s calibration buffer; bounded memo avoids repeatedly rendering persisted answers. */
export function assessFoh(s:FohScene,a:FohAdjustment):FohAssessment{
 if(!validFohScene(s)||!validFohAdjustment(a))throw Error('Corrección FOH inválida');
 const key=JSON.stringify([s.seed,s.difficulty,s.fault,a.frequency,a.gainDb,a.q,a.ratio,a.send,a.flip]);const old=cache.get(key);if(old)return {...old};
 const rate=48000,render=renderer(rate,s),target=render(FOH_DEFAULT,true),bad=render(FOH_DEFAULT),corrected=render(a);
 const before=errorRatio(target,bad),after=errorRatio(target,corrected),improvementDb=Math.min(60,20*Math.log10(Math.max(before,1e-8)/Math.max(after,1e-8))),levelErrorDb=20*Math.log10(stereoMetrics(corrected).rms/stereoMetrics(target).rms);
 const f=faultSettings(s),filter=a.gainDb?[{frequency:a.frequency,gainDb:a.gainDb,q:a.q} satisfies EQ]:[];
 const attenuation=f.ring?-responseDb(rate,filter,f.frequency):undefined;
 const collateral=f.ring?Math.max(0,...[f.frequency/Math.SQRT2,f.frequency*Math.SQRT2].map(v=>-responseDb(rate,filter,v))):undefined;
 const correct=improvementDb>=5&&after<=(f.ring?.42:.24)&&Math.abs(levelErrorDb)<=1.5&&(!f.ring||attenuation!>=9&&collateral!<=1.5);
 const result={before,after,improvementDb,levelErrorDb,correct,attenuation,collateral};
 if(cache.size>=256)cache.delete(cache.keys().next().value!);cache.set(key,result);return {...result};
}
