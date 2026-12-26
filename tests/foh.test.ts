import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FOH_CASES,FOH_DEFAULT,FOH_SECONDS,assessFoh,prepareFoh,suggestedFoh,faultSettings} from '../src/audio/foh';
import {metrics,PEAK_LIMIT} from '../src/audio/dsp';
import {FOH_LESSONS,fohAnswerId,fohScene,parseFohAnswer} from '../src/academy/foh';
import {LESSONS,questionsFor} from '../src/academy/curriculum';
import {begin,initialProgress,next,passed,quiz,submit,validate} from '../src/academy/progress';
import {adaptiveQuestions,confusionProfile,stats} from '../src/game/rewards';
for(const rate of [44100,48000])test('B10 each scene, two channels, headroom, invariant A and monitor at '+rate,()=>{
 for(const fault of FOH_CASES)for(const difficulty of [0,1,2] as const){
  const s={fault,difficulty,seed:3},adjust=suggestedFoh(s),bad=prepareFoh(rate,s,FOH_DEFAULT),good=prepareFoh(rate,s,adjust);
  assert.deepEqual(bad.a,bad.b);assert.deepEqual(bad.a,good.a);assert.notDeepEqual(good.a,good.b);
  for(const x of [...good.a,...good.b]){assert.equal(x.length,Math.round(rate*FOH_SECONDS));assert.ok(metrics(x).peak<=PEAK_LIMIT+1e-7);assert.equal(Math.abs(x[0]),0);assert.equal(Math.abs(x.at(-1)!),0);}
  if(fault==='polarity'){const mono=prepareFoh(rate,s,adjust,true);assert.equal(mono.aMetrics.rms,0);assert.ok(mono.bMetrics.rms>0);assert.deepEqual(mono.b[0],mono.b[1]);}
 }
 const s={fault:'eq' as const,difficulty:0 as const,seed:11};
 assert.deepEqual(prepareFoh(rate,s,FOH_DEFAULT),prepareFoh(rate,s,FOH_DEFAULT));
 assert.throws(()=>prepareFoh(rate,s,{...FOH_DEFAULT,gainDb:1}));assert.throws(()=>prepareFoh(rate,{...s,seed:NaN},FOH_DEFAULT));
});
test('B10 objective grading accepts actual correction and rejects untouched audio, wrong EQ and partial combined repair',()=>{
 for(const fault of FOH_CASES)for(const difficulty of [0,1,2] as const)for(const seed of [0,1,2,3]){
  const s={fault,difficulty,seed},a=suggestedFoh(s),good=assessFoh(s,a),bad=assessFoh(s,FOH_DEFAULT);
  assert.ok(good.correct,JSON.stringify({s,good}));assert.equal(bad.correct,false);
  assert.ok(good.improvementDb>=5);assert.ok(Math.abs(good.levelErrorDb)<=1.5);
  if(fault==='combined')assert.equal(assessFoh(s,{...a,send:-1}).correct,false);
  if(fault==='feedback'){assert.equal(assessFoh(s,{...a,q:.7}).correct,false);assert.ok(good.attenuation!>=9);assert.ok(good.collateral!<=1.5);}
 }
 const s={fault:'eq' as const,difficulty:0 as const,seed:3};const a=suggestedFoh(s);
 assert.equal(assessFoh(s,{...a,frequency:125}).correct,false);
 // An alternative Q or gain can pass if it brings the signal close to target.
 const alternate={...a,gainDb:-9,q:1.4};const candidates=[alternate,{...a,gainDb:-6},{...a,gainDb:-12}];
 assert.ok(candidates.some(c=>assessFoh(s,c).correct),'grade must not require exact preset');
});
test('B10 complete diagnostic, valid history, mixed answers, adaptive coverage and invalid data rejection',()=>{
 assert.equal(LESSONS.length,44);const lesson=FOH_LESSONS[0];
 const qs=questionsFor(lesson);assert.equal(new Set(qs.map(q=>q.correctId)).size,6);
 let p=begin(initialProgress(),lesson.id,'diagnostic');assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p);
 assert.throws(()=>parseFohAnswer('eq:500:-6:1.4:0:-1:2'));assert.throws(()=>parseFohAnswer('eq:500:-6:1.4:0:-1:0:0'));
 assert.throws(()=>validate({...p,session:{...p.session!,questions:p.session!.questions.map(q=>({...q,stereo:{seed:1,difficulty:0}}))}}));
 while(p.session){const s=p.session,q=s.questions[s.index],scene=fohScene(q),id=fohAnswerId(scene.fault,suggestedFoh(scene));p=next(submit(p,id));}
 assert.ok(passed(p,lesson.id));assert.equal(stats(p).mastered,1);assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p);
 const practice=adaptiveQuestions(p,lesson);assert.ok(practice.every(q=>q.foh?.difficulty===2));assert.equal(new Set(practice.map(q=>q.correctId)).size,6);
 p=quiz(begin(p,lesson.id,'practice'));while(p.session){const s=p.session,scene=fohScene(s.questions[s.index]);p=next(submit(p,fohAnswerId(scene.fault,FOH_DEFAULT)));}
 assert.ok(confusionProfile(p).length>0);assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p);
});
