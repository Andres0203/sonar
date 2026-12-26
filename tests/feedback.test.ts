import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareFeedback,assessCorrection,responseDb,FEEDBACK_FREQUENCIES,FEEDBACK_RMS,type FeedbackScene} from '../src/audio/feedback';
import {metrics,PEAK_LIMIT,dbfs,type EQ} from '../src/audio/dsp';
import {FEEDBACK_LESSONS,feedbackQuestion,sceneFor,correctionId,suggestedCorrection,correctionLesson} from '../src/academy/feedback';
import {questionsFor,LESSONS} from '../src/academy/curriculum';
import {begin,initialProgress,next,submit,validate,passed,type Progress} from '../src/academy/progress';
import {adaptiveQuestions,confusionProfile,stats} from '../src/game/rewards';
function energyAt(data:Float32Array,rate:number,f:number){
 let re=0,im=0;const start=Math.round(.75*rate),end=Math.round(1.4*rate),w=2*Math.PI*f/rate;
 for(let i=start;i<end;i++){const h=.5-.5*Math.cos(2*Math.PI*(i-start)/(end-start-1));re+=data[i]*h*Math.cos(w*i);im+=data[i]*h*Math.sin(w*i);}
 return Math.hypot(re,im);
}
for(const rate of [44100,48000]){
 test('B06 simulated frequencies, deterministic onset, headroom and attenuation at '+rate,()=>{
  for(const f of FEEDBACK_FREQUENCIES){
   const scene:FeedbackScene={seed:90731,frequencies:[f],difficulty:0},p=prepareFeedback(rate,scene);
   const diff=p.b.map((v,i)=>v-p.a[i]);
   assert.ok(energyAt(diff,rate,f)>energyAt(diff,rate,f*1.1)*50);
   assert.ok(Math.max(...diff.subarray(0,Math.floor(rate*.1)).map(Math.abs))<1e-7);
   const eq=suggestedCorrection(scene),c=prepareFeedback(rate,scene,eq);
   const measured=dbfs(energyAt(c.b,rate,f)/energyAt(c.a,rate,f));
   assert.ok(Math.abs(measured+9)<.15,'center '+f+' measured '+measured);
   assert.ok(Math.abs(responseDb(rate,eq,f)+9)<.01);
   for(const a of [p.a,p.b,c.a,c.b]){
    assert.equal(a.length,Math.round(rate*1.5));assert.equal(Math.abs(a[0]),0);assert.equal(Math.abs(a.at(-1)!),0);assert.ok(metrics(a).peak<=PEAK_LIMIT+1e-7);
   }
  }
  const clean=prepareFeedback(rate,{seed:7,frequencies:[],difficulty:2});
  assert.deepEqual(clean.a,clean.b);assert.ok(Math.abs(clean.aMetrics.rms-FEEDBACK_RMS)<.001);
 });
 test('B06 two independent tones and bounded output at all difficulties '+rate,()=>{
  for(const d of [0,1,2] as const)for(const seed of [0,7,0xffffffff]){
   const scene:FeedbackScene={seed,frequencies:[800,3150],difficulty:d},p=prepareFeedback(rate,scene),c=prepareFeedback(rate,scene,suggestedCorrection(scene));
   assert.deepEqual(p,prepareFeedback(rate,scene));
   for(const f of scene.frequencies){
    const measured=dbfs(energyAt(c.b,rate,f)/energyAt(c.a,rate,f));
    assert.ok(Math.abs(measured-responseDb(rate,suggestedCorrection(scene),f))<.2);
   }
   assert.ok(c.bMetrics.rms<c.aMetrics.rms);assert.ok(c.aMetrics.peak<=PEAK_LIMIT&&c.bMetrics.peak<=PEAK_LIMIT);
  }
 });
}
test('B06 all correction references pass; weak, broad, wrong and duplicated cuts fail',()=>{
 for(const l of FEEDBACK_LESSONS.filter(correctionLesson))for(const o of l.options){
  const scene=sceneFor(l,feedbackQuestion(o.id,()=>.5)),ref=suggestedCorrection(scene);
  const a=assessCorrection(scene,ref);assert.ok(a.correct,JSON.stringify({scene,a}));
  assert.ok(!assessCorrection(scene,ref.map(f=>({...f,gainDb:-3}))).correct);
  assert.ok(!assessCorrection(scene,ref.map(f=>({...f,q:2}))).correct);
  assert.ok(!assessCorrection(scene,ref.map(f=>({...f,frequency:f.frequency===125?8000:125}))).correct);
  if(ref.length===2)assert.ok(!assessCorrection(scene,[ref[0],ref[0]]).correct);
 }
 const invalid={seed:1,frequencies:[800,800],difficulty:0 as const};assert.throws(()=>prepareFeedback(48000,invalid));
 assert.throws(()=>prepareFeedback(48000,{seed:1,frequencies:[800],difficulty:0},[{frequency:800,gainDb:6,q:6}]));
});
function finish(p:Progress,id:string,wrong=false){
 const l=FEEDBACK_LESSONS.find(l=>l.id===id)!;p=begin(p,id,'diagnostic');
 while(p.session){const s=p.session,q=s.questions[s.index],scene=sceneFor(l,q);
  const answer=correctionLesson(l)?correctionId(suggestedCorrection(scene).map(f=>wrong?{...f,gainDb:-3}:f)):wrong?l.options.find(o=>o.id!==q.correctId)!.id:q.correctId;
  p=next(submit(p,answer));
 }
 return validate(p);
}
test('B06 four lessons cover labels and grade persisted corrections by transfer function',()=>{
 assert.equal(LESSONS.length,44);
 let p=initialProgress();
 for(const l of FEEDBACK_LESSONS){
  const questions=questionsFor(l);
  assert.equal(new Set(questions.map(q=>q.correctId)).size,l.options.length);
  p=finish(p,l.id);assert.ok(passed(p,l.id));
 }
 assert.equal(stats(p).mastered,4);
 const r=p.results.at(-1)!;assert.throws(()=>validate({...p,results:[...p.results.slice(0,-1),{...r,answers:r.answers!.map((a,i)=>i===0?{...a,optionId:'bad'}:a)}]}));
 assert.throws(()=>validate({...p,results:[...p.results.slice(0,-1),{...r,questions:r.questions!.map(q=>({...q,feedback:{seed:1,difficulty:5}}))}]}));
 assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p);
 assert.ok(adaptiveQuestions(p,FEEDBACK_LESSONS[3]).every(q=>q.feedback?.difficulty===2));
 const failed=finish(initialProgress(),'fb3',true);assert.ok(!passed(failed,'fb3'));assert.ok(confusionProfile(failed).length>0);
 assert.ok(adaptiveQuestions(failed,FEEDBACK_LESSONS[2]).every(q=>q.feedback?.difficulty===0));
});
