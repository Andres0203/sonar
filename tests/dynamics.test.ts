import {test} from 'node:test';
import assert from 'node:assert/strict';
import {processDynamics,prepareDynamics,reductionDb,dynamicsSource,type DynamicsSettings} from '../src/audio/dynamics';
import {metrics,dbfs,PEAK_LIMIT} from '../src/audio/dsp';
import {DYNAMICS_LESSONS,dynamicsExample,dynamicsQuestion} from '../src/academy/dynamics';
import {LESSONS,questionsFor} from '../src/academy/curriculum';
import {begin,initialProgress,next,submit,validate,passed,type Progress} from '../src/academy/progress';
import {adaptiveQuestions,stats} from '../src/game/rewards';
const base:DynamicsSettings={kind:'compressor',thresholdDb:-20,ratio:4,attackMs:20,releaseMs:120};
function close(a:number,b:number,t=.08){assert.ok(Math.abs(a-b)<t,a+' vs '+b);}
for(const rate of [44100,48000]){
 test('B07 hard-knee transfer, ratio, expansion and bypass at '+rate,()=>{
  for(const ratio of [2,4,10]){
   const s={...base,ratio};
   for(const level of [-30,-20,-10,-6]){
    const input=new Float32Array(rate).fill(10**(level/20)),r=processDynamics(input,rate,s);
    const expected=Math.max(0,level-s.thresholdDb)*(1-1/ratio);
    close(dbfs(input[0]/r.data.at(-1)!),expected);
    close(r.gr.at(-1)!,expected);
   }
  }
  const input=new Float32Array(rate).fill(.01),s={...base,kind:'expander' as const,ratio:2};
  close(dbfs(input[0]/processDynamics(input,rate,s).data.at(-1)!),20);
  assert.deepEqual(processDynamics(input,rate,{...base,kind:'bypass'}).data,input);
  assert.equal(reductionDb(-30,base),0);
 });
 test('B07 attack time constant and release separation at '+rate,()=>{
  const input=new Float32Array(rate).fill(.5);const target=reductionDb(dbfs(.5),base);
  const r=processDynamics(input,rate,base);
  close(r.gr[Math.round(rate*.020)-1],target*(1-Math.exp(-1)),.025);
  const pulse=new Float32Array(rate).fill(.5);pulse.fill(.01,Math.round(rate*.3));
  const fast=processDynamics(pulse,rate,{...base,attackMs:1,releaseMs:30}),slow=processDynamics(pulse,rate,{...base,attackMs:80,releaseMs:400});
  assert.ok(fast.gr[Math.round(rate*.01)]>slow.gr[Math.round(rate*.01)]+5);
  assert.ok(slow.gr[Math.round(rate*.55)]>fast.gr[Math.round(rate*.55)]+2);
 });
 test('B07 limiter sample ceiling and continuity, no invalid samples at '+rate,()=>{
  const input=Float32Array.from({length:rate/2},(_,i)=>.9*Math.sin(i*.2));
  const s={...base,kind:'limiter' as const,thresholdDb:-12};
  const out=processDynamics(input,rate,s);
  assert.ok(metrics(out.data).peak<=10**(-12/20)+1e-7);
  assert.ok(out.maxReduction>10);assert.ok(out.gr.every(v=>v>=0&&Number.isFinite(v)));
  assert.throws(()=>processDynamics(new Float32Array([NaN]),rate,base));
  assert.throws(()=>processDynamics(input,rate,{...base,ratio:0}));
 });
 test('B07 all eight modes and grades, RMS/headroom/calibrated makeup at '+rate,()=>{
  for(const l of DYNAMICS_LESSONS)for(const o of l.options)for(const d of [0,1,2] as const){
   const e=dynamicsExample(l,dynamicsQuestion(o.id,()=>.12345678,d)),p=prepareDynamics(rate,e.scene,l.id==='dy8'?Number(o.id):undefined);
   for(const a of [p.a,p.b]){assert.equal(a.length,Math.round(rate*2.4));assert.equal(Math.abs(a[0]),0);assert.equal(Math.abs(a.at(-1)!),0);assert.ok(metrics(a).peak<=PEAK_LIMIT+1e-7);}
   if(e.scene.matchRms)close(dbfs(p.aMetrics.rms/p.bMetrics.rms),0,.001);
   if(l.id==='dy6'){
    close(p.peakReductionDb,Number(o.id),.1);
    close(dbfs(metrics(p.a.subarray(rate,rate*2)).rms/metrics(p.b.subarray(rate,rate*2)).rms),Number(o.id),.15);
   }
   if(l.id==='dy8'){close(p.rawRmsLossDb,Number(o.id),.03);close(dbfs(p.aMetrics.rms/p.bMetrics.rms),0,.03);}
  }
  const e=dynamicsExample(DYNAMICS_LESSONS[0],dynamicsQuestion('compressor',()=>.13));
  assert.deepEqual(dynamicsSource(rate,e.scene),dynamicsSource(rate,e.scene));
  assert.notDeepEqual(prepareDynamics(rate,e.scene).a,prepareDynamics(rate,e.scene).b);
 });
}
test('B07 all competencies persisted, diagnostic mastery and adaptive coverage',()=>{
 assert.equal(LESSONS.length,44);let p:Progress=initialProgress();
 for(const l of DYNAMICS_LESSONS){
  const qs=questionsFor(l);assert.equal(qs.length,l.questions);assert.equal(new Set(qs.map(q=>q.correctId)).size,l.options.length);
  p=begin(p,l.id,'diagnostic');assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p);
  while(p.session){const s=p.session;p=next(submit(p,s.questions[s.index].correctId));}
  assert.ok(passed(p,l.id));assert.ok(adaptiveQuestions(p,l).every(q=>q.dynamics?.difficulty===2));
 }
 assert.equal(stats(p).mastered,8);assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p);
 const r=p.results.at(-1)!;
 assert.throws(()=>validate({...p,results:[...p.results.slice(0,-1),{...r,questions:r.questions!.map(q=>({...q,dynamics:{seed:2,difficulty:9}}))}]}));
});

test('B07 makeup reference A remains identical for every manual gain choice',()=>{
 for(const rate of [44100,48000]){const e=dynamicsExample(DYNAMICS_LESSONS[7],dynamicsQuestion('6',()=>.37,2));const ref=prepareDynamics(rate,e.scene,0);
 for(const gainDb of [3,6,9,12]){const p=prepareDynamics(rate,e.scene,gainDb);assert.deepEqual(p.a,ref.a);close(dbfs(p.bMetrics.rms/ref.bMetrics.rms),gainDb,.002);assert.ok(p.bMetrics.peak<=PEAK_LIMIT+1e-7);}}
});
