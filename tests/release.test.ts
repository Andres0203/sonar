import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProgressValidator,initialProgress,validate,begin,submit,next} from '../src/academy/progress';
import {FOH_DEFAULT,suggestedFoh} from '../src/audio/foh';
import {fohScene,fohAnswerId} from '../src/academy/foh';
import {LESSONS} from '../src/academy/curriculum';
test('B11 incremental validator revalidates changed history, rejects forged grade and non-string metadata',()=>{
 const check=createProgressValidator();let p=begin(initialProgress(),'foh1','diagnostic');
 while(p.session){const q=p.session.questions[p.session.index],s=fohScene(q);p=next(submit(p,fohAnswerId(s.fault,suggestedFoh(s))));}
 assert.deepEqual(check(p),p);assert.deepEqual(check(structuredClone(p)),p);
 const tampered=structuredClone(p);tampered.results[0].answers![0].correct=false;tampered.results[0].score--;
 assert.throws(()=>check(tampered));assert.deepEqual(check(p),p);
 const mode=structuredClone(p) as any;mode.results[0].mode=['diagnostic'];assert.throws(()=>check(mode));
 const date=structuredClone(p) as any;date.results[0].finishedAt=new Date(date.results[0].finishedAt);assert.throws(()=>check(date));
 const changed=structuredClone(p);const q=changed.results[0].questions![0];changed.results[0].answers![0].optionId=fohAnswerId(fohScene(q).fault,FOH_DEFAULT);assert.throws(()=>check(changed));
 assert.deepEqual(check(p),p);
});
test('B11 long legacy history survives repeated validation, appends and total mastery unchanged',()=>{
 const check=createProgressValidator();const l=LESSONS[0],r={lessonId:l.id,total:l.questions,score:l.questions,finishedAt:'2026-12-26T12:00:00.000Z'};
 const p={...initialProgress(),results:Array.from({length:2500},()=>({...r}))};
 assert.equal(check(p).results.length,2500);
 const appended={...p,results:[...p.results,r]};assert.deepEqual(check(appended),validate(appended));
 const bad={...appended,results:[...appended.results.slice(0,-1),{...r,score:-1}]};assert.throws(()=>check(bad));
});
