import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {withAgePolicy} from '../packages/server/src/features/member/age-policy';
test('dashboard projection retains budgets, accounts and draft count, not ledger details',async()=>{
 const db=new PGlite();
 try{
 const sql=readFileSync('apps/ministry/src/lib/finance.ts','utf8').match(/WITH source AS MATERIALIZED[^\x60]+FROM source/)?.[0];
 assert.ok(sql);
 await db.exec(`create schema finance;
 create function finance.giving_workspace(int,date,date) returns jsonb language sql as $$
 select '{"role":"MANAGER","categories":[{"actual":300}],"accounts":[{"balance":100}],"members":["private"],"families":["private"],"entries":[{"status":"DRAFT","party":"private"},{"status":"POSTED"}],"issuer":"private","receipts":["private"],"grants":["private"],"events":["private"]}'::jsonb $$;`);
 const {rows}=await db.query<{result:{draftCount:number;accounts:{balance:number}[];categories:{actual:number}[]}}>(sql,[2026,null,null]);
 assert.equal(rows[0].result.draftCount,1);
 assert.equal(rows[0].result.accounts[0].balance,100);
 assert.equal(rows[0].result.categories[0].actual,300);
 assert.equal(JSON.stringify(rows).includes('private'),false);
 }finally{await db.close();}
});
test('signup keeps operator notices, age floor and versioned deletion distinction',()=>{
 const policy=withAgePolicy({version:'x'.repeat(100),terms:'기존 공지',privacy:'기존 안내',care:'',deletion:''});
 assert.ok(policy.version.length<=100);
 assert.match(policy.terms,/기존 공지/);assert.match(policy.terms,/만 14세/);
 assert.match(policy.privacy,/기존 안내/);assert.match(policy.privacy,/일괄 삭제되지/);
});