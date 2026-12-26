import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LESSONS,questionsFor,required} from '../src/academy/curriculum';
import {begin,initialProgress,next,passed,quiz,submit,unlocked,validate} from '../src/academy/progress';
test('curriculum covers approved landmarks, ranges, and balanced exact frequency options',()=>{
  assert.equal(LESSONS.length,43);
  for(const l of LESSONS){
    for(let trial=0;trial<20;trial++){
      const q=questionsFor(l);
      assert.equal(q.length,l.questions);
      for(const o of l.options){
        assert.ok(q.some(x=>x.correctId===o.id));
        for(const x of q.filter(x=>x.correctId===o.id)){
          assert.ok(Number.isFinite(x.frequency)&&x.frequency>=o.from&&x.frequency<=o.to);
          if(l.kind==='exact')assert.equal(x.frequency,o.reference);
        }
      }
    }
  }
  for(const f of [125,250,500,630,800,1000])assert.ok(LESSONS.some(l=>l.kind==='exact'&&l.options.some(o=>o.reference===f)));
});
function finish(p=initialProgress(),correct=true){
  p=quiz(begin(p,LESSONS[0].id));
  while(p.session){
    const s=p.session,q=s.questions[s.index];
    p=submit(p,correct?q.correctId:LESSONS[0].options.find(o=>o.id!==q.correctId)!.id);
    assert.equal(p.session!.phase,'feedback');
    assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p);
    p=next(p);
  }
  return p;
}
test('mastery unlocks the next lesson only at threshold and never grants points on failure',()=>{
  const blank=initialProgress();
  assert.throws(()=>begin(blank,LESSONS[1].id));
  const failed=finish(blank,false);
  assert.equal(passed(failed,LESSONS[0].id),false);
  assert.equal(unlocked(failed,LESSONS[1].id),false);
  const passedProgress=finish(failed,true);
  assert.equal(passedProgress.results.length,2);
  assert.equal(passedProgress.results[1].score,LESSONS[0].questions);
  assert.equal(unlocked(passedProgress,LESSONS[1].id),true);
  assert.equal(unlocked(passedProgress,LESSONS[2].id),false);
  assert.equal(required(LESSONS[0]),7);
});
test('answers cannot be duplicated or progressed without feedback; malformed snapshots reject',()=>{
  let p=begin(initialProgress(),LESSONS[0].id);
  assert.throws(()=>submit(p,'low'));assert.throws(()=>next(p));
  p=quiz(p);
  assert.throws(()=>submit(p,'made-up'));
  const q=p.session!.questions[0];
  p=submit(p,q.correctId);
  assert.throws(()=>submit(p,q.correctId));
  assert.throws(()=>validate({...p,session:{...p.session,questions:[]}}));
  assert.throws(()=>validate({...p,session:{...p.session,answers:[{optionId:q.correctId,correct:false}]}}));
  assert.throws(()=>validate({version:2,results:[],session:null}));
  assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p);
});
