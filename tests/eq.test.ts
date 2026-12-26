import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyEQ,coefficients,dbfs,metrics,PEAK_LIMIT,preparePair,rawSignal,type EQ} from '../src/audio/dsp';
import {EQ_LESSONS,eqExample,eqQuestion,candidateFor,difficultyFor} from '../src/academy/eq';
import {questionsFor,byId,LESSONS} from '../src/academy/curriculum';
import {begin,initialProgress,next,submit,validate,passed,unlocked,type Progress} from '../src/academy/progress';
import {adaptiveQuestions,stats} from '../src/game/rewards';
function measured(rate:number,eq:EQ,f:number){
 const x=rawSignal(rate,{kind:'tone',frequency:f,seconds:.5}),y=applyEQ(x,rate,eq);
 return dbfs(metrics(y.subarray(rate/4)).rms/metrics(x.subarray(rate/4)).rms);
}
function close(actual:number,expected:number,tol=.12){assert.ok(Math.abs(actual-expected)<tol,actual+' vs '+expected);}
for(const rate of [44100,48000]){
 test('B05 pass/shelf frequency response at '+rate,()=>{
  for(const kind of ['highpass','lowpass'] as const){
   const e={kind,frequency:1000,q:Math.SQRT1_2,gainDb:0};
   close(measured(rate,e,1000),-3.0103);close(measured(rate,e,kind==='highpass'?8000:125),0);
   assert.ok(measured(rate,e,kind==='highpass'?125:8000)<-30);
  }
  for(const kind of ['lowshelf','highshelf'] as const)for(const gainDb of [-12,6,12]){
   const e={kind,frequency:1000,q:1.4,gainDb};
   close(measured(rate,e,1000),gainDb/2);
   close(measured(rate,e,kind==='lowshelf'?125:8000),gainDb);
   close(measured(rate,e,kind==='lowshelf'?8000:125),0);
  }
  const broad={frequency:1000,gainDb:9,q:.5},narrow={...broad,q:4};
  close(measured(rate,broad,1000),9);close(measured(rate,narrow,1000),9);
  assert.ok(measured(rate,broad,500)-measured(rate,narrow,500)>4);
 });
 test('B05 all six modalities, levels and options finite and RMS matched at '+rate,()=>{
  for(const lesson of EQ_LESSONS)for(const o of lesson.options)for(const d of [0,1,2] as const){
   const q=eqQuestion(o.id,()=>.12345678,d),{source,target}=eqExample(lesson,q);
   const pair=preparePair(rate,{...source,seconds:.25},target,lesson.id==='eq6'?candidateFor(lesson.options[0].id):undefined);
   assert.ok(Math.abs(dbfs(pair.aMetrics.rms/pair.bMetrics.rms))<.001);
   for(const a of [pair.a,pair.b]){assert.ok(metrics(a).peak<=PEAK_LIMIT+1e-7);assert.equal(Math.abs(a[0]),0);assert.equal(Math.abs(a.at(-1)!),0);}
   const {a1,a2}=coefficients(rate,target);
   // Jury stability criterion for normalized second-order denominator.
   assert.ok(1+a1+a2>0&&1-a1+a2>0&&1-a2>0);
  }
  const e=candidateFor('800:6:2.8'),p=preparePair(rate,{kind:'pink',frequency:800,seconds:.25,seed:234},e,e);
  assert.deepEqual(p.a,p.b);
  assert.throws(()=>coefficients(rate,{kind:'highpass',frequency:800,q:.7,gainDb:6}));
  assert.throws(()=>coefficients(rate,{kind:'bad' as never,frequency:800,q:.7,gainDb:0}));
 });
}
function finish(p:Progress,id:string,miss?:string){
 p=begin(p,id,'diagnostic');
 while(p.session){const s=p.session,question=s.questions[s.index];p=next(submit(p,question.correctId===miss?byId(id)!.options.find(o=>o.id!==miss)!.id:question.correctId));}
 return validate(p);
}
test('B05 curriculum, deterministic reconstruction and legacy compatible trace',()=>{
 assert.equal(LESSONS.length,19);
 for(const lesson of EQ_LESSONS){
  const qs=questionsFor(lesson);assert.equal(qs.length,lesson.questions);
  assert.equal(new Set(qs.map(q=>q.correctId)).size,lesson.options.length);
  for(const q of qs)assert.deepEqual(eqExample(lesson,q),eqExample(lesson,JSON.parse(JSON.stringify(q))));
  const p=begin(initialProgress(),lesson.id,'diagnostic');
  assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p);
  assert.throws(()=>validate({...p,session:{...p.session,questions:p.session!.questions.map(q=>({...q,eq:{seed:1,difficulty:9}}))}}));
 }
 assert.throws(()=>candidateFor('800:99:2.8'));
});
test('B05 diagnosis proves only its own skill; adaptive practice escalates and retains coverage',()=>{
 let p=finish(initialProgress(),'eq1');assert.ok(passed(p,'eq1'));assert.ok(unlocked(p,'eq2'));assert.ok(!passed(p,'f5'));
 p=finish(p,'eq1');assert.equal(difficultyFor(p.results),2);
 assert.ok(adaptiveQuestions(p,EQ_LESSONS[0]).every(q=>q.eq?.difficulty===2));
 p=finish(initialProgress(),'eq2','cut');
 const qs=adaptiveQuestions(p,EQ_LESSONS[1],()=>.3);
 assert.ok(qs.filter(q=>q.correctId==='cut').length>=5);
 assert.ok(qs.some(q=>q.correctId==='boost'));assert.ok(qs.every(q=>q.eq?.difficulty===0));
 assert.equal(stats(p).mastered,0);
});
test('B05 production-length noise on both sources and boundary-filter stability',()=>{
 for(const rate of [44100,48000])for(const kind of ['pink','white'] as const){
  for(const filter of ['bell','highpass','lowpass','lowshelf','highshelf'] as const){
   for(const frequency of [20,800,Math.min(20000,rate*.45)]){
    const eq:EQ={kind:filter,frequency,gainDb:filter==='highpass'||filter==='lowpass'?0:-12,q:12};
    const {a1,a2}=coefficients(rate,eq);
    assert.ok(1+a1+a2>0&&1-a1+a2>0&&1-a2>0);
   }
   // Actual 1.5 s duration, both positive and negative gains, real exercise range.
   for(const gainDb of [-12,12]){
    const p=preparePair(rate,{kind,frequency:800,seconds:1.5,seed:0xdeadbeef},{kind:filter,frequency:800,gainDb:filter==='highpass'||filter==='lowpass'?0:gainDb,q:filter==='highpass'||filter==='lowpass'?Math.SQRT1_2:2.8});
    assert.equal(p.a.length,rate*1.5);assert.ok(p.aMetrics.peak<=PEAK_LIMIT+1e-7&&p.bMetrics.peak<=PEAK_LIMIT+1e-7);
    assert.ok(Math.abs(dbfs(p.aMetrics.rms/p.bMetrics.rms))<.001);
   }
  }
 }
});
