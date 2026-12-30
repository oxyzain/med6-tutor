import test from 'node:test';
import assert from 'node:assert/strict';
import {checkEvidence, preparationState} from './ai-contract.mjs';

const rows = [{id:'p3:r1',text:'Training example: value 0.5 mg.'},
  {id:'p4:r1',text:'Training example: duration 4–72 hours; not always present.'}];
const sections = [{evidence:rows.map(r => ({id:r.id,quote:r.text}))}];
const audio = {mode:'audio',evidenceErrors:[],requiredAudio:['lesson-v1:1','lesson-v1:2']};
test('exact source references cover both rows',()=>assert.deepEqual(checkEvidence(rows,sections),[]));
test('changed numeric value rejected',()=>assert.ok(checkEvidence(rows,[{evidence:[{id:rows[0].id,quote:'Training example: value 5 mg.'}]}]).includes('invalid-evidence:0')));
test('missing source row reported',()=>assert.ok(checkEvidence(rows,[{evidence:[sections[0].evidence[0]]}]).includes('uncovered:p4:r1')));
test('invented reference rejected',()=>assert.ok(checkEvidence(rows,[{evidence:[{id:'p9:r1',quote:'Invented'}]}]).includes('invalid-evidence:0')));
test('duplicate row IDs fail',()=>assert.throws(()=>checkEvidence([rows[0],rows[0]],sections)));
test('no audio mode cannot claim audio ready',()=>assert.equal(preparationState({...audio,mode:'text'}),'ready-text'));
test('partial audio never ready',()=>assert.equal(preparationState({...audio,verifiedAudio:['lesson-v1:1']}),'audio-incomplete'));
test('old revision audio cannot satisfy new revision',()=>assert.equal(preparationState({...audio,verifiedAudio:['lesson-v0:1','lesson-v0:2']}),'audio-incomplete'));
test('all read-back IDs required',()=>assert.equal(preparationState({...audio,verifiedAudio:audio.requiredAudio}),'ready-audio'));
test('evidence errors block completion',()=>assert.equal(preparationState({...audio,evidenceErrors:['uncovered:p4:r1'],verifiedAudio:audio.requiredAudio}),'review-required'));
test('empty required audio cannot pass',()=>assert.equal(preparationState({...audio,requiredAudio:[],verifiedAudio:[]}),'not-ready'));
