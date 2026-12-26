import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LESSONS,byId} from '../src/academy/curriculum';
import {begin,initialProgress,next,passed,quiz,submit,unlocked,validate,type Progress,type Mode} from '../src/academy/progress';
import {adaptiveQuestions,confusionProfile,equip,localDay,optionExperience,recommend,stats} from '../src/game/rewards';
const time=new Date(2026,11,26,12);
function finish(p:Progress,id='r1',mode:Mode='lesson',miss?:string,when=time){
 p=begin(p,id,mode);if(p.session!.phase==='learn')p=quiz(p);
 while(p.session){const s=p.session,q=s.questions[s.index];const option=q.correctId===miss?byId(id)!.options.find(o=>o.id!==q.correctId)!.id:q.correctId;p=next(submit(p,option),when.toISOString());}
 return validate(p);
}
test('XP, streak, coins, rank and single first-mastery bonus derived from completed results',()=>{
 let p=finish(initialProgress());
 let s=stats(p,time);assert.equal(s.xp,335);assert.equal(s.coins,15);assert.equal(s.mastered,1);assert.equal(s.streak,1);assert.equal(s.rank,'Aprendiz');
 p=finish(p);s=stats(p,time);assert.equal(s.xp,490);assert.equal(s.coins,25);assert.equal(s.streak,1);
 p=finish(p,'r1','practice',undefined,new Date(2026,11,27,12));s=stats(p,new Date(2026,11,28,12));assert.equal(s.streak,2);assert.equal(s.today,false);assert.equal(s.mastered,1);
 assert.equal(stats(p,new Date(2026,11,30,12)).streak,0);
});
test('practice does not unlock mastery; diagnostic can prove a selected lesson without granting skipped skills',()=>{
 let p=finish(initialProgress(),'r1','practice');assert.equal(passed(p,'r1'),false);assert.equal(unlocked(p,'r2'),false);
 p=begin(p,'f4','diagnostic');assert.equal(p.session?.phase,'quiz');assert.throws(()=>begin(p,'r1'));while(p.session){const s=p.session;p=next(submit(p,s.questions[s.index].correctId),time.toISOString());}
 assert.equal(passed(p,'f4'),true);assert.equal(passed(p,'f3'),false);assert.equal(unlocked(p,'f5'),true);assert.equal(unlocked(p,'f4'),true);
});
test('adaptive practice prioritizes observed weak labels without omitting coverage',()=>{
 const p=finish(initialProgress(),'r1','lesson','low');const experience=optionExperience(p,'r1');assert.equal(experience.low.misses,4);assert.equal(experience.high.misses,0);assert.deepEqual(confusionProfile(p),[{lessonId:'r1',expected:'Graves',selected:'Agudos',count:4}]);
 const q=adaptiveQuestions(p,LESSONS[0],()=>.3);assert.equal(q.length,8);assert.ok(q.filter(q=>q.correctId==='low').length>=5);assert.ok(q.some(q=>q.correctId==='high'));
 assert.equal(recommend(p,[LESSONS[0]],time).lesson.id,'r1');
});
test('cosmetic reward is purchased once, equipped for free thereafter and validates balances',()=>{
 let p=initialProgress();assert.throws(()=>equip(p,'mint'));
 p=finish(finish(p));p=equip(p,'mint');assert.equal(stats(p,time).coins,0);assert.equal(p.rewards!.equipped,'mint');
 p=equip(equip(p,null),'mint');assert.equal(stats(p,time).coins,0);assert.equal(p.rewards!.owned.length,1);
 assert.throws(()=>validate({...p,rewards:{owned:['gold'],equipped:'gold'}}));
});
test('legacy backups remain readable and new detail rejects inconsistent result scores',()=>{
 const legacy:Progress={version:1,session:null,results:[{lessonId:'r1',score:7,total:8,finishedAt:time.toISOString()}]};
 assert.deepEqual(validate(legacy),legacy);assert.equal(stats(legacy,time).mastered,1);assert.equal(localDay(time),'2026-12-26');
 const p=finish(initialProgress());assert.throws(()=>validate({...p,results:[{...p.results[0],score:0}]}));
});
