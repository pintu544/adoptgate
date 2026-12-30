import test from 'node:test';import assert from 'node:assert';
import {scoreEvidence,parseInput,verdict} from '../lib/score.mjs';
test('healthy package adopts',()=>{const r=scoreEvidence({vulns:0,downloads:5000000,stars:30000,daysSincePush:5,license:'MIT'});assert.equal(r.verdict,'Adopt')});
test('archived vulnerable avoids',()=>{const r=scoreEvidence({vulns:5,downloads:10,stars:2,daysSincePush:900,archived:true});assert.equal(r.verdict,'Avoid')});
test('parse input',()=>{assert.equal(parseInput('https://github.com/prisma/prisma'),'prisma/prisma');assert.equal(parseInput('bad input'),null);assert.equal(parseInput('@scope/pkg'),'@scope/pkg')});
test('verdict bands',()=>{assert.equal(verdict(70),'Adopt');assert.equal(verdict(45),'Watch');assert.equal(verdict(44),'Avoid')});
test('no Adopt without vuln check or with current vuln',()=>{assert.equal(scoreEvidence({downloads:5000000,stars:30000,daysSincePush:5,license:'MIT'}).verdict,'Watch');assert.equal(scoreEvidence({vulns:1,downloads:5000000,stars:30000,daysSincePush:5,license:'MIT'}).verdict,'Watch')});
test('empty evidence avoids, company match unscored',()=>{assert.equal(scoreEvidence({}).verdict,'Avoid');assert.equal(scoreEvidence({vulns:0,companyMatch:'PRISMA'}).score,65)});
test('object license',()=>{assert.match(scoreEvidence({vulns:0,license:{type:'MIT'}}).reasons.join(' '),/MIT/)});
