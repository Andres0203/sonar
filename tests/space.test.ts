import {test} from 'node:test';
import assert from 'node:assert/strict';
import {convolve,reverbImpulse,delayImpulse,prepareSpace,spaceSource,SPACE_SECONDS,type SpaceSettings,type SpaceScene} from '../src/audio/space';
import {dbfs,metrics,PEAK_LIMIT} from '../src/audio/dsp';
import {SPACE_LESSONS,spaceQuestion,spaceExample} from '../src/academy/space';
import {LESSONS,questionsFor} from '../src/academy/curriculum';
import {begin,initialProgress,next,submit,validate,passed,type Progress} from '../src/academy/progress';
import {adaptiveQuestions,stats} from '../src/game/rewards';
const base:SpaceSettings={kind:'reverb',room:'hall',decay:1.2,preDelayMs:40,mix:.5,damping:0,delayMs:180,feedback:.35};
const close=(a:number,b:number,t=.05)=>assert.ok(Math.abs(a-b)<t,a+' vs '+b);
test('B08 FFT linear convolution agrees with direct convolution, no wrap',()=>{
 const input=new Float32Array([1,2,-1,0,3]),ir=new Float32Array([.5,-.2,1]);
 const expected=new Float32Array(input.length+ir.length-1);
 for(let i=0;i<input.length;i++)for(let j=0;j<ir.length;j++)expected[i+j]+=input[i]*ir[j];
 const result=convolve(input,ir);assert.equal(result.length,expected.length);
 for(let i=0;i<result.length;i++)close(result[i],expected[i],1e-6);
 assert.throws(()=>convolve(new Float32Array(),ir));
});
function windowRms(a:Float32Array,rate:number,start:number,len=.04){return metrics(a.subarray(Math.round(start*rate),Math.round((start+len)*rate))).rms;}
function spectralBand(a:Float32Array,rate:number,start:number,freqs:number[]){
 const begin=Math.round(start*rate),n=Math.round(.08*rate);
 return Math.sqrt(freqs.reduce((sum,f)=>{let r=0,im=0;for(let i=0;i<n;i++){const x=a[begin+i]*(.5-.5*Math.cos(2*Math.PI*i/(n-1))),w=2*Math.PI*f*i/rate;r+=x*Math.cos(w);im+=x*Math.sin(w);}return sum+r*r+im*im;},0));
}
for(const rate of [44100,48000]){
 test('B08 exact pre-delay, decay envelope, damping and distinct profiles at '+rate,()=>{
  for(const decay of [.4,1.2,2.4]){
   const s={...base,decay},ir=reverbImpulse(rate,s,19),pre=Math.round(rate*.04);
   assert.ok(ir.subarray(0,pre).every(x=>x===0));assert.ok(Math.abs(ir[pre])>.01);
   close(metrics(ir).rms*Math.sqrt(ir.length),1,.00001);
   const early=.04+.14,late=early+decay*.6;
   close(dbfs(windowRms(ir,rate,late,.02)/windowRms(ir,rate,early,.02)),-36,2.5);
  }
  const dark=reverbImpulse(rate,{...base,decay:2.4,damping:.85},19),bright=reverbImpulse(rate,{...base,decay:2.4,damping:.15},19);
  const ratio=(b:Float32Array)=>dbfs(spectralBand(b,rate,1.2,[5000,5500,6000,6500,7000,7500,8000])/spectralBand(b,rate,1.2,[250,375,500,625,750,875,1000]));
  assert.ok(ratio(bright)-ratio(dark)>7,'HF tail did not decay faster');
  const room=reverbImpulse(rate,{...base,room:'room'},1),plate=reverbImpulse(rate,{...base,room:'plate'},1);
  assert.notDeepEqual(room,plate);assert.deepEqual(room,reverbImpulse(rate,{...base,room:'room'},1));
 });
 test('B08 delay spacing, gains and finite taps at '+rate,()=>{
  for(const delayMs of [80,180,320])for(const feedback of [0,.35,.6]){
   const ir=delayImpulse(rate,{...base,kind:'delay',delayMs,feedback}),step=Math.round(rate*delayMs/1000);
   assert.equal(ir.length,step*8+1);
   for(let i=0;i<ir.length;i++)if(i>0&&i%step===0)close(ir[i],feedback**(i/step-1),1e-6);else assert.equal(ir[i],0);
  }
  // Actual rendered wet-only delay with zero feedback must be exactly the delayed dry shape,
  // independently of total scaling (ignoring common edge fade before first pulse).
  const scene:SpaceScene={seed:999,difficulty:0,settings:{...base,kind:'delay',delayMs:180,feedback:0,mix:1}};
  const p=prepareSpace(rate,scene),step=Math.round(rate*.18);
  for(let i=0;i<Math.round(rate*.75);i++)close(p.a[i],p.b[i+step],1e-6);
 });
 test('B08 all nine modalities, parameters, RMS, tails and safety at '+rate,()=>{
  for(const l of SPACE_LESSONS)for(const o of l.options)for(const d of [0,1,2] as const){
   const scene=spaceExample(l,spaceQuestion(o.id,()=>.7356789,d)).scene;
   const p=prepareSpace(rate,scene);
   assert.equal(p.a.length,Math.round(rate*SPACE_SECONDS));assert.equal(p.b.length,p.a.length);
   close(dbfs(p.aMetrics.rms/p.bMetrics.rms),0,.001);
   for(const a of [p.a,p.b]){assert.equal(Math.abs(a[0]),0);assert.equal(Math.abs(a.at(-1)!),0);assert.ok(metrics(a).peak<=PEAK_LIMIT+1e-7);}
   if(scene.settings.kind==='dry')assert.deepEqual(p.a,p.b);
   else{assert.notDeepEqual(p.a,p.b);assert.ok(p.wetScale>0);}
  }
  const scene:SpaceScene={seed:0xffffffff,difficulty:2,settings:{...base,decay:2.6,preDelayMs:120,damping:1,mix:1}};
  const p=prepareSpace(rate,scene);assert.deepEqual(p,prepareSpace(rate,scene));assert.ok(p.bMetrics.peak<=PEAK_LIMIT);
  assert.deepEqual(spaceSource(rate,scene),spaceSource(rate,scene));
  assert.throws(()=>prepareSpace(rate,{...scene,settings:{...base,feedback:1.1}}));
  assert.throws(()=>prepareSpace(rate,{...scene,settings:{...base,decay:40}}));
 });
}
test('B08 all new lessons persist and practice adapts while retaining coverage',()=>{
 assert.equal(LESSONS.length,43);let p:Progress=initialProgress();
 for(const l of SPACE_LESSONS){
  const qs=questionsFor(l);assert.equal(qs.length,l.questions);assert.equal(new Set(qs.map(q=>q.correctId)).size,l.options.length);
  p=begin(p,l.id,'diagnostic');assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p);
  while(p.session){const s=p.session;p=next(submit(p,s.questions[s.index].correctId));}
  assert.ok(passed(p,l.id));assert.ok(adaptiveQuestions(p,l).every(q=>q.space?.difficulty===2));
 }
 assert.equal(stats(p).mastered,9);assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p);
 const r=p.results.at(-1)!;
 assert.throws(()=>validate({...p,results:[...p.results.slice(0,-1),{...r,questions:r.questions!.map(q=>({...q,space:{seed:1,difficulty:9}}))}]}));
});
