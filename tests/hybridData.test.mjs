import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, goalProgress, monthly, parseData } from '../src/store/hybridData.ts';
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
