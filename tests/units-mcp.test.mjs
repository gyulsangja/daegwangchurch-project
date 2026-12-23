import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
test('MCP defaults to summaries, writes require both opt-in and confirmation support',()=>{
 for(const write of ['0','1'])for(const ask of [true,false]){
  const input=[{id:1,method:'initialize',params:{capabilities:ask?{elicitation:{}}:{}}},{id:2,method:'tools/list'},{id:3,method:'tools/call',params:{name:'attendance_save',arguments:{ticket:'invalid',changes:[]}}}].map(x=>JSON.stringify(x)).join('\n')+'\n';
  const proc=spawnSync(process.execPath,['scripts/unit-mcp.mjs'],{encoding:'utf8',env:{DAEGWANG_ATTENDANCE_WRITE:write},input});
  assert.equal(proc.status,0);
  const rows=proc.stdout.trim().split('\n').map(x=>JSON.parse(x));
  assert.equal(rows.find(x=>x.id===2).result.tools.some(t=>t.name==='attendance_save'),write==='1'&&ask);
  assert.equal(rows.find(x=>x.id===3).result.isError,true);
 }
});