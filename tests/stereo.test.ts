import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareStereo,panSignal,midSide,foldMono,stereoMetrics,stereoCorrelation,sumDelayed,distortionSignal,shape,STEREO_SECONDS} from '../src/audio/stereo';
import {PEAK_LIMIT,metrics} from '../src/audio/dsp';
import {STEREO_LESSONS,stereoExample,stereoQuestion} from '../src/academy/stereo';
import {LESSONS,questionsFor} from '../src/academy/curriculum';
import {begin,initialProgress,next,passed,submit,validate} from '../src/academy/progress';
import {adaptiveQuestions,stats} from '../src/game/rewards';
const close=(a:number,b:number,tol=1e-6)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
const rms=(x:Float32Array)=>metrics(x).rms;
test('B09 pan constant power, exact M/S fold, correlation and polarity',()=>{
 const x=Float32Array.from([1,-1,1,-1]),s=Float32Array.from([1,1,-1,-1]);
 for(const pan of [-1,-.5,0,.5,1]){const [l,r]=panSignal(x,pan);close(rms(l)**2+rms(r)**2,1);}
 const a=midSide(x,s,2);assert.deepEqual(foldMono(a)[0],x);close(stereoCorrelation(a),-.6);
 close(stereoCorrelation([x,x]),1);close(stereoCorrelation([x,x.map(v=>-v)]),-1);
 assert.equal(stereoMetrics(foldMono([x,x.map(v=>-v)])).rms,0);
});
for(const rate of [44100,48000]){
 test('B09 comb cancellation at '+rate,()=>{
  const ms=3,delay=Math.round(rate*ms/1000),f=rate/(2*delay),n=rate;
  const x=Float32Array.from({length:n},(_,i)=>Math.sin(2*Math.PI*f*i/rate));
  assert.ok(rms(sumDelayed(x,rate,ms).slice(delay))<1e-6);
  assert.deepEqual(sumDelayed(x,rate,0),x);
  const impulse=new Float32Array(n);impulse[0]=1;const y=sumDelayed(impulse,rate,ms);assert.equal(y[0],.5);assert.equal(y[delay],.5);
 });
 test('B09 saturation produces odd harmonics; hard clip vs soft and rising drive '+rate,()=>{
  const amp=(x:Float32Array,f:number)=>{let re=0,im=0;const start=Math.round(rate*.2),n=rate;for(let i=0;i<n;i++){const v=x[i+start]*(.5-.5*Math.cos(2*Math.PI*i/n)),a=2*Math.PI*f*i/rate;re+=v*Math.cos(a);im+=v*Math.sin(a);}return Math.hypot(re,im);};
  const ratio=(kind:'clean'|'soft'|'hard',d:number)=>{const b=distortionSignal(rate,0,kind,d);return amp(b,990)/amp(b,330);};
  assert.equal(shape(2,'hard',1),1);assert.ok(shape(2,'soft',1)<1);assert.equal(shape(-.2,'soft',3),-shape(.2,'soft',3));
  assert.ok(ratio('clean',1)<.001);assert.ok(ratio('soft',.75)<ratio('soft',2));assert.ok(ratio('soft',2)<ratio('soft',5));assert.ok(ratio('hard',3)>ratio('soft',3));
 });
 test('B09 all seven modes and difficulties bounded, deterministic, correct stereo behavior '+rate,()=>{
  for(const l of STEREO_LESSONS)for(const o of l.options)for(const d of [0,1,2] as const){
   const scene=stereoExample(l,stereoQuestion(o.id,()=>.217,d)).scene,p=prepareStereo(rate,scene);
   for(const ch of [...p.a,...p.b]){assert.equal(ch.length,rate*STEREO_SECONDS);assert.equal(Math.abs(ch[0]),0);assert.equal(Math.abs(ch.at(-1)!),0);assert.ok(metrics(ch).peak<=PEAK_LIMIT+1e-7);}
   if(scene.mode!=='mono')close(p.aMetrics.rms,p.bMetrics.rms,1e-6);
   if(scene.mode==='pan'){const [left,right]=p.b;if(o.id==='left')assert.ok(rms(left)>rms(right));if(o.id==='right')assert.ok(rms(right)>rms(left));if(o.id==='center')close(rms(left),rms(right));}
   if(scene.mode==='polarity'){close(p.correlation,o.id==='normal'?1:-1);if(o.id==='inverted')assert.equal(p.monoLossDb,-Infinity);}
   if(scene.mode==='mono'){assert.deepEqual(p.b[0],p.b[1]);close(20*Math.log10(p.bMetrics.rms/p.aMetrics.rms),p.monoLossDb,1e-4);const expected=o.id==='compatible'?0:o.id==='partial'?-3:-10;close(p.monoLossDb,expected,.25);}
  }
  const sc={seed:4,difficulty:2 as const,mode:'width' as const,value:'wide'};
  assert.deepEqual(prepareStereo(rate,sc),prepareStereo(rate,sc));
  const cor=(value:string)=>prepareStereo(rate,{...sc,value}).correlation;
  assert.ok(cor('narrow')>cor('medium'));assert.ok(cor('medium')>cor('wide'));
  assert.throws(()=>prepareStereo(rate,{...sc,value:'wrong'}));assert.throws(()=>prepareStereo(rate,{...sc,seed:NaN}));
 });
}
test('B09 all lessons persist and adapt, reject cross-context contamination',()=>{
 assert.equal(LESSONS.length,43);let p=initialProgress();
 for(const l of STEREO_LESSONS){
  const qs=questionsFor(l);assert.equal(new Set(qs.map(q=>q.correctId)).size,l.options.length);
  p=begin(p,l.id,'diagnostic');assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p);
  assert.throws(()=>validate({...p,session:{...p.session!,questions:p.session!.questions.map(q=>({...q,space:{seed:1,difficulty:0}}))}}));
  while(p.session){const s=p.session;p=next(submit(p,s.questions[s.index].correctId));}
  assert.ok(passed(p,l.id));assert.ok(adaptiveQuestions(p,l).every(q=>q.stereo?.difficulty===2));
 }
 assert.equal(stats(p).mastered,7);assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p);
});
