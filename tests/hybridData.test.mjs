import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, goalProgress, monthly, parseData, withActivityIndicators, sportSummary, activityRate, withCompetitionCalendar, withCompetitionGoals } from '../src/store/hybridData.ts';
test('gauge for increasing and decreasing targets',()=>{
 const g={id:'g',title:'Test',category:'Force',unit:'rep',baseline:1,current:3,target:5,direction:'up'};
 assert.equal(goalProgress(g),50);
 assert.equal(goalProgress({...g,current:9}),100);
 assert.equal(goalProgress({...g,current:0}),0);
 assert.equal(goalProgress({...g,baseline:55,current:52.5,target:50,direction:'down'}),50);
 assert.equal(goalProgress({...g,baseline:null}),null);
 assert.equal(goalProgress({...g,current:null}),null);
});
test('monthly report uses actual sessions and filters year',()=>{
 const d=emptyData();
 d.activities=[{id:'a',date:'2027-01-03',sport:'Course',minutes:30,distance:5,note:''},{id:'b',date:'2027-01-04',sport:'Natation',minutes:20,distance:250,note:''},{id:'c',date:'2026-01-04',sport:'Force',minutes:60,note:''}];
 const m=monthly(d,'2027');
 assert.equal(m[0].minutes,50);
 assert.equal(m[0].sessions,2);
 assert.equal(m[0].sports.find(x=>x.sport==='Natation').distance,250);
 assert.equal(m[1].minutes,0);
});
test('backup validation rejects malformed records',()=>{
 const d=emptyData();
 assert.deepEqual(parseData(JSON.parse(JSON.stringify(d))),d);
 assert.throws(()=>parseData({version:2}));
 assert.throws(()=>parseData({...d,activities:[{id:'x',date:'2027-02-31',sport:'Course',minutes:30,note:''}]}));
 assert.throws(()=>parseData({...d,goals:[d.goals[0],d.goals[0]]}));
});

test('one linked result updates all derived metrics and can be corrected or removed',()=>{
 const d=emptyData();
 const a={id:'a',date:'2027-01-05',sport:'Course',minutes:55,distance:10,benchmark:'10k',benchmarkMinutes:55,planKey:'2027-01-04:r1',note:''};
 const input={...d,activities:[a],plan:{[a.planKey]:{status:'missed'}}};
 const v=withActivityIndicators(input);
 assert.equal(v.plan[a.planKey].status,'done');
 assert.equal(v.goals.find(g=>g.id==='run10').current,55);
 assert.equal(v.measurements.find(m=>m.goalId==='run10').activityId,'a');
 assert.equal(activityRate(a),'5′30″/km');
 assert.equal(sportSummary(input.activities,'2027-01-01','2027-12-31').runKm,10);
 assert.equal(withActivityIndicators({...input,activities:[{...a,adapted:true}]}).plan[a.planKey].status,'adapted');
 assert.equal(withActivityIndicators({...input,activities:[]}).goals.find(g=>g.id==='run10').current,null);
 assert.equal(withActivityIndicators({...input,activities:[{...a,benchmark:undefined,benchmarkMinutes:undefined}]}).goals.find(g=>g.id==='run10').current,55);
 assert.equal(withActivityIndicators({...input,activities:[{...a,distance:11,benchmark:undefined,benchmarkMinutes:undefined}]}).goals.find(g=>g.id==='run10').current,null);
});
test('force and swimming metrics reflect only reported sets and continuous distance',()=>{
 const d=emptyData();
 d.activities=[{id:'a',date:'2027-01-05',sport:'Force',minutes:45,note:'',pullups:3,strengthSets:[{exercise:'Squat',reps:8,weight:25}]},{id:'b',date:'2027-01-06',sport:'Natation',minutes:30,distance:750,continuousSwim:100,note:''}];
 const stats=sportSummary(d.activities,'2027-01-01','2027-12-31');
 assert.equal(stats.volume,200);assert.equal(stats.reps,8);assert.equal(stats.swimM,750);
 assert.equal(withActivityIndicators(d).goals.find(g=>g.id==='swim').current,100);
 assert.equal(withActivityIndicators(d).goals.find(g=>g.id==='pull').current,3);
 assert.deepEqual(parseData(JSON.parse(JSON.stringify(d))),d);
});

test('2027 competition preset updates legacy placeholders once and preserves user edits',()=>{
 const original={...emptyData(),competitionPreset:undefined,events:[{id:'may-half',title:'Semi-marathon de mai',date:'',month:'2027-05',done:false}]};
 const result=withCompetitionCalendar(original);
 assert.equal(result.events.length,5);
 assert.equal(result.events.find(e=>e.id==='may-half').date,'2027-05-16');
 assert.equal(result.events.find(e=>e.id==='urban-tours').date,'2027-03-14');
 assert.equal(result.events.find(e=>e.id==='aug-tri').tentative,true);
 const edited={...result,events:result.events.filter(e=>e.id!=='urban-tours')};
 assert.deepEqual(withCompetitionCalendar(edited),edited);
 assert.deepEqual(parseData(JSON.parse(JSON.stringify(result))),result);
});

test('race-linked activity establishes official result and milestone; generic profiles have no race preset',()=>{
 const d=withCompetitionGoals(withCompetitionCalendar(emptyData()));
 assert.equal(emptyData().events.length,0);
 const a={id:'race',date:'2027-05-23',sport:'Course',minutes:49.5,distance:10.12,note:'',eventId:'adidas-10k'};
 const v=withActivityIndicators({...d,activities:[a]});
 assert.equal(v.events.find(e=>e.id==='adidas-10k').done,true);
 assert.equal(v.goals.find(g=>g.id==='run10').current,49.5);
 assert.equal(v.goals.find(g=>g.id==='adidas-finish').current,1);
 assert.equal(withActivityIndicators(d).events.find(e=>e.id==='adidas-10k').done,false);
});
