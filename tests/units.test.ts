import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {rollup} from '../packages/ministry-core/src/attendance-rollup';
import {unitRequest} from '../packages/contracts/src/unit';
test('same service and member counted once, retaining distinct dates and conflicts',()=>{
 const a={date:'2026-01-01',event:'주일 오전',memberId:'a',value:'ABSENT' as const};
 const r=rollup([a,{...a,event:'주일오전',value:'PRESENT'},{...a,memberId:'b'},{...a,date:'2026-01-02'}]);
 assert.equal(r.rows.length,3);assert.equal(r.conflicts,1);assert.equal(r.rows[0].value,'PRESENT');
 assert.equal(unitRequest.safeParse({action:'roster',year:2026,date:a.date,event:a.event,organizationId:''}).success,false);
});
test('private minutes scoped by church, current year, assignment, link, confirmation and version',async()=>{
 const db=new PGlite();
 const officer='00000000-0000-4000-8000-000000000001',reader='00000000-0000-4000-8000-000000000002';
 try{
 await db.exec(`create role anon;create role authenticated;create role service_role;create role daegwang_ministry_runtime;
 create schema ministry;grant usage on schema ministry to daegwang_ministry_runtime;
 create table ministry.churches(id text primary key);
 create table ministry.years(church_id text,id text,payload jsonb);
 create table ministry.members(church_id text,id text,payload jsonb);
 create table ministry.account_links(church_id text,user_id uuid,member_id text);
 create table public.church_memberships("ownerId" uuid,status text);
 create table ministry.access_grants(church_id text,user_id uuid,role text,active boolean,scope_year int,organization_ids text[]);
 insert into ministry.churches values('c');
 insert into ministry.years values('c','2026','{"state":"ACTIVE","organizations":[{"id":"a","name":"A"},{"id":"b","name":"B"}]}');
 insert into ministry.members values('c','m','{"status":"ACTIVE","organizationIds":["a"]}');
 insert into ministry.account_links values('c','${reader}','m');
 insert into public.church_memberships values('${reader}','CONFIRMED');
 insert into ministry.access_grants values('c','${officer}','LEADER',true,2026,'{a}');`);
 await db.exec(readFileSync('packages/database/ministry/019_unit_minutes.sql','utf8'));
 const login=(id:string)=>db.exec(`set role daegwang_ministry_runtime;set ministry.church_id='c';set ministry.user_id='${id}'`);
 const call=async(p:object)=>(await db.query<{r:unknown}>('select ministry.unit_board($1::jsonb) as r',[JSON.stringify(p)])).rows[0].r;
 const q={organizationId:'a',year:2026},write={...q,action:'write',title:'A',date:'2026-02-03',body:'draft',version:0,published:false};
 await login(officer);
 await assert.rejects(db.query('select * from ministry.unit_minutes'));
 await assert.rejects(call({...write,organizationId:'b'}),/UNIT_DENIED/);
 await assert.rejects(call({...write,year:2027}),/UNIT_DENIED/);
 const {id}=await call(write) as {id:string};
 await login(reader);
 assert.deepEqual(await call({...q,action:'minutes',page:0}),[]);
 await assert.rejects(call({...q,action:'detail',id}),/UNIT_DENIED/);
 await assert.rejects(call(write),/UNIT_DENIED/);
 await login(officer);
 const publish={...write,id,version:1,published:true};
 await call(publish);await assert.rejects(call(publish),/UNIT_CONFLICT/);
 await login(reader);
 assert.equal((await call({...q,action:'detail',id}) as {version:number}).version,2);
 await db.exec("reset role;update public.church_memberships set status='UNCONFIRMED';update ministry.access_grants set active=false");
 for(const user of [reader,officer]){await login(user);assert.deepEqual(await call({action:'list'}),[]);}
 }finally{await db.close();}
});