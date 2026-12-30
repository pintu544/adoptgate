import test from 'node:test';import assert from 'node:assert';
import {buildRepoExecuteCode,parseExecuteRepo} from '../lib/produck.mjs';
test('execute code discovers then calls',()=>{const c=buildRepoExecuteCode('prisma/prisma');assert.match(c,/produck\.search/);assert.match(c,/produck\.call/);assert.match(c,/"prisma"/)});
test('execute code rejects unsafe repo',()=>{assert.equal(buildRepoExecuteCode("a';evil()"),null);assert.equal(buildRepoExecuteCode(''),null)});
test('parse execute repo only on 200',()=>{assert.deepEqual(parseExecuteRepo({result:{status:200,body:{stargazers_count:1}}}),{stargazers_count:1});assert.equal(parseExecuteRepo({result:{status:403,body:{message:'rate'}}}),null);assert.equal(parseExecuteRepo(null),null)});
import {buildOsvExecuteCode,parseExecuteBody} from '../lib/produck.mjs';
test('osv execute code',()=>{assert.match(buildOsvExecuteCode('prisma'),/provider:'osv'/);assert.equal(buildOsvExecuteCode("x';evil"),null);assert.deepEqual(parseExecuteBody({result:{status:200,body:{}}}),{})});
test('osv code is version-aware and scoped-safe',()=>{const c=buildOsvExecuteCode('@prisma/client','6.0.0');assert.match(c,/@prisma\/client/);assert.match(c,/"version":"6.0.0"/);assert.equal(buildOsvExecuteCode('prisma',"1';evil"),null)});
test('osv error object is not a clean result',()=>{assert.equal(parseExecuteBody({result:{status:200,body:{code:3,message:'bad'}}}),null);assert.equal(parseExecuteRepo({result:{status:200,body:{message:'rate'}}}),null)});
