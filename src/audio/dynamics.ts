import {rawSignal,fade,metrics,dbfs,TARGET_RMS,PEAK_LIMIT,type Pair} from './dsp';
export type DynamicsKind='bypass'|'compressor'|'limiter'|'expander';
export type DynamicsSettings={kind:DynamicsKind;thresholdDb:number;ratio:number;attackMs:number;releaseMs:number};
export type DynamicsScene={seed:number;difficulty:0|1|2;source:'bursts'|'sustain';settings:DynamicsSettings;matchRms:boolean;targetRmsLossDb?:number};
const gain=(db:number)=>10**(db/20);
function bounds(x:number,min:number,max:number){return Number.isFinite(x)&&x>=min&&x<=max;}
export function validDynamics(s:DynamicsSettings){
 return !!s&&['bypass','compressor','limiter','expander'].includes(s.kind)&&bounds(s.thresholdDb,-60,0)&&bounds(s.ratio,1,20)&&bounds(s.attackMs,.1,500)&&bounds(s.releaseMs,1,2000);
}
/** Static hard-knee downward compression/expansion; positive result is attenuation. */
export function reductionDb(level:number,s:DynamicsSettings){
 if(s.kind==='bypass')return 0;
 if(s.kind==='expander')return Math.min(60,Math.max(0,(s.thresholdDb-level)*(s.ratio-1)));
 return Math.max(0,level-s.thresholdDb)*(s.kind==='limiter'?1:1-1/s.ratio);
}
/** Peak envelope follower, smoothed gain in dB. Time constants are 63.2% step times.
 * Limiter attacks immediately, with bounded sample-peak gain and release; not true peak. */
export function processDynamics(input:Float32Array,rate:number,s:DynamicsSettings){
 if(!bounds(rate,8000,192000)||!validDynamics(s)||!input.length)throw Error('Dinámica inválida');
 const data=new Float32Array(input.length),gr=new Float32Array(input.length);
 const attack=Math.exp(-1/(rate*s.attackMs/1000)),release=Math.exp(-1/(rate*s.releaseMs/1000)),peakDecay=Math.exp(-1/(rate*.03));
 let envelope=0,reduction=0,maxReduction=0;
 for(let i=0;i<input.length;i++){
  const sample=input[i];if(!Number.isFinite(sample))throw Error('Muestra inválida');
  envelope=Math.max(Math.abs(sample),envelope*peakDecay);
  const level=dbfs(Math.max(envelope,1e-8)),target=reductionDb(level,s);
  const coefficient=target>reduction?(s.kind==='limiter'?0:attack):release;
  reduction=coefficient*reduction+(1-coefficient)*target;
  // Guard instantaneous sample peaks for the educational sample limiter.
  if(s.kind==='limiter')reduction=Math.max(reduction,dbfs(Math.max(Math.abs(sample),1e-8))-s.thresholdDb,0);
  data[i]=sample*gain(-reduction);gr[i]=reduction;maxReduction=Math.max(maxReduction,reduction);
 }
 return {data,gr,maxReduction};
}
/** Non-musical synthetic signal with quiet passages, transients, and recovery gaps.
 * Internal processing amplitude is deliberately distinct from final output scaling. */
export function dynamicsSource(rate:number,scene:DynamicsScene){
 if(!bounds(rate,8000,192000)||!Number.isInteger(scene.seed)||scene.seed<0||scene.seed>0xffffffff||![0,1,2].includes(scene.difficulty)||!['bursts','sustain'].includes(scene.source))throw Error('Fuente dinámica inválida');
 const seconds=2.4, n=Math.round(rate*seconds),out=new Float32Array(n);
 if(scene.source==='sustain'){
  for(let i=0;i<n;i++){const t=i/rate,e=Math.min(1,t/.02)*Math.min(1,(seconds-t)/.02);out[i]=.5*e*Math.sin(2*Math.PI*800*t);}
  return out;
 }
 const noise=rawSignal(rate,{kind:scene.difficulty===2&&(scene.seed&4)?'white':'pink',frequency:800,seconds,seed:scene.seed});
 const norm=metrics(noise).peak;
 const offset=(scene.seed%5)*.009;
 const starts=[.18,.64,1.13,1.72].map(t=>t+offset),lengths=[.12,.19,.09,.24],peaks=[.52,.28,.64,.38];
 const texture=scene.difficulty===2?.38:scene.difficulty===1?.24:.12;
 for(let i=0;i<n;i++){
  const t=i/rate;
  let env=.024*(1+ .25*Math.sin(2*Math.PI*3*t));
  for(let j=0;j<starts.length;j++){const dt=t-starts[j];if(dt>=0&&dt<lengths[j]){const a=Math.min(1,dt/.002),r=Math.min(1,(lengths[j]-dt)/.015);env+=peaks[j]*a*r;}}
  const phase=2*Math.PI*(scene.difficulty===0?320:scene.seed%2?220:440)*t;
  const carrier=(1-texture)*(.8*Math.sin(phase)+.2*Math.sin(2*phase))+texture*noise[i]/norm;
  out[i]=env*carrier;
 }
 return out;
}
export type DynamicsPair=Pair&{peakReductionDb:number;rawRmsLossDb:number;makeupDb:number;settings:DynamicsSettings};
/** Solve compressor threshold for a chosen raw RMS loss, for the dedicated makeup exercise. */
function calibrated(input:Float32Array,rate:number,s:DynamicsSettings,target:number){
 let lo=-60,hi=0;
 const a=input.slice();fade(a,rate);const aRms=metrics(a).rms;
 for(let i=0;i<13;i++){
  const mid=(lo+hi)/2,b=processDynamics(input,rate,{...s,thresholdDb:mid}).data;fade(b,rate);
  const loss=dbfs(aRms/metrics(b).rms);
  if(loss>target)lo=mid;else hi=mid;
 }
 return {...s,thresholdDb:(lo+hi)/2};
}
export function prepareDynamics(rate:number,scene:DynamicsScene,manualMakeupDb?:number):DynamicsPair{
 if(!validDynamics(scene.settings)||typeof scene.matchRms!=='boolean'||scene.targetRmsLossDb!==undefined&&(![3,6,9].includes(scene.targetRmsLossDb)||scene.settings.kind!=='compressor'||scene.matchRms)||manualMakeupDb!==undefined&&(![0,3,6,9,12].includes(manualMakeupDb)||scene.targetRmsLossDb===undefined))throw Error('Ajuste de dinámica inválido');
 const a=dynamicsSource(rate,scene),settings=scene.targetRmsLossDb===undefined?scene.settings:calibrated(a,rate,scene.settings,scene.targetRmsLossDb);
 const processed=processDynamics(a,rate,settings),b=processed.data;
 fade(a,rate);fade(b,rate);
 const ma=metrics(a),mb=metrics(b),rawRmsLossDb=dbfs(ma.rms/mb.rms);
 if(!Number.isFinite(rawRmsLossDb))throw Error('Señal silenciosa');
 const makeupDb=scene.matchRms?rawRmsLossDb:manualMakeupDb??0;
 const makeup=gain(makeupDb),base=TARGET_RMS/ma.rms;
 // Reserve headroom for the greatest selectable makeup, so A never changes when B's gain changes.
 const peakMakeup=scene.targetRmsLossDb===undefined?makeup:gain(12);
 const common=Math.min(base,PEAK_LIMIT/Math.max(ma.peak,mb.peak*peakMakeup));
 for(let i=0;i<a.length;i++){a[i]*=common;b[i]*=common*makeup;}
 return {a,b,aMetrics:metrics(a),bMetrics:metrics(b),peakReductionDb:processed.maxReduction,rawRmsLossDb,makeupDb,settings};
}
