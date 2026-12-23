// Local stdio only. No disk persistence, OAuth refresh or remote listener.
import {createInterface} from 'node:readline';
import {randomUUID} from 'node:crypto';
const token=process.env.DAEGWANG_ACCESS_TOKEN;
const write=process.env.DAEGWANG_ATTENDANCE_WRITE==='1';
const output=packet=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',...packet})+'\n');
const result=(id,data)=>output({id,result:data});
const answer=(id,data,isError=false)=>result(id,{isError,content:[{type:'text',text:JSON.stringify(data)}]});
const failure=id=>answer(id,'권한, 로그인 만료, 입력값 또는 명단 변경을 확인하세요.',true);
let interactive=false,preview,pending;
const str={type:'string'};
const tool=(name,description,properties={})=>({name,description,inputSchema:{type:'object',properties,required:Object.keys(properties),additionalProperties:false}});
const tools=()=>[
 tool('registry_summary','교적 상태별 인원 합계'),
 tool('finance_summary','연간 수입·지출·예산·잔액 합계',{year:{type:'integer'}}),
 tool('unit_list','담당 기관 목록'),
 tool('attendance_summary','담당 기관의 출석 상태별 인원 합계',{organizationId:str,year:{type:'integer'},date:str,event:str}),
 ...(write&&interactive?[tool('attendance_prepare','담당 명단과 일회용 확인 번호 조회',{organizationId:str,year:{type:'integer'},date:str,event:str}),
 tool('attendance_save','변경할 번호와 상태만 지정. 사용자 확인 필수',{ticket:str,changes:{type:'array',items:{type:'object',additionalProperties:false,required:['number','value'],properties:{number:{type:'integer'},value:{type:'string',enum:['PRESENT','ONLINE','ABSENT','EXCUSED']}}}}})]:[])
];
async function api(data){
 if(!token)throw Error();
 const response=await fetch('https://ministry.daegwangchurch.kr/api/v1/units',{method:'POST',headers:{authorization:'Bearer '+token,'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(18000),body:JSON.stringify(data)});
 if(!response.ok)throw Error();
 return response.json();
}
async function handle(m){
 const {id,method,params}=m;
 if(id==null)return;
 if(!method){
  if(!pending||id!==pending.id)return;
  const task=pending;pending=null;clearTimeout(task.timer);
  if(m.result?.action!=='accept'||m.result.content?.confirm!==true||Date.now()>task.until)return failure(task.call);
  try{answer(task.call,await api(task.data));}catch{failure(task.call);}
  return;
 }
 if(method==='initialize'){
  interactive=!!params.capabilities?.elicitation;
  return result(id,{protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'daegwang-units',version:'1.0.0'}});
 }
 if(method==='ping')return result(id,{});
 if(method==='tools/list')return result(id,{tools:tools()});
 if(method!=='tools/call')return output({id,error:{code:-32601,message:'Unknown method'}});
 const {name,arguments:a={}}=params;
 if(!tools().some(t=>t.name===name))return failure(id);
 if(name==='registry_summary')return answer(id,await api({action:'registry'}));
 if(name==='finance_summary')return answer(id,await api({action:'finance',year:a.year}));
 if(name==='unit_list')return answer(id,(await api({action:'list'})).filter(u=>u.officer));
 if(name==='attendance_save'){
  const p=preview;
  if(!p||pending||p.ticket!==a.ticket||p.until<Date.now()||!Array.isArray(a.changes)||!a.changes.length)return failure(id);
  const rows=p.rows.map(({memberId,value})=>({memberId,value}));
  const summary=[];
  for(const {number,value} of a.changes){
   if(!Number.isInteger(number)||!rows[number-1]||rows[number-1].value!=='UNKNOWN'||!['PRESENT','ONLINE','ABSENT','EXCUSED'].includes(value))return failure(id);
   rows[number-1].value=value;summary.push(p.rows[number-1].name+' → '+value);
  }
  preview=null;
  const request=randomUUID();
  pending={id:request,until:p.until,call:id,data:{...p.q,action:'save',revision:p.revision,rows,reason:''},timer:setTimeout(()=>{pending=null;failure(id);},p.until-Date.now())};
  return output({id:request,method:'elicitation/create',params:{message:[p.unit,p.q.date,p.q.event,...summary,'위 출석을 실제 교적에 저장할까요?'].join('\n'),requestedSchema:{type:'object',properties:{confirm:{type:'boolean',title:'출석 입력 승인'}},required:['confirm']}}});
 }
 const q={organizationId:a.organizationId,year:a.year,date:a.date,event:a.event};
 const {rows,revision}=await api({...q,action:'roster'});
 if(name==='attendance_summary'){
  const counts={};for(const {value} of rows)counts[value]=(counts[value]??0)+1;
  return answer(id,counts);
 }
 const unit=(await api({action:'list'})).find(u=>u.officer&&u.id===q.organizationId&&u.year===q.year);
 if(!unit||!['주일오전예배','주일오후예배','수요기도회','교회학교 예배','기관 모임'].includes(q.event))return failure(id);
 preview={ticket:randomUUID(),unit:unit.name,q,rows,revision,until:Date.now()+120000};
 answer(id,{ticket:preview.ticket,rows:rows.flatMap(({name,value},i)=>value==='UNKNOWN'?[{name,number:i+1}]:[])});
}
const input=createInterface({input:process.stdin});
input.on('line',line=>{try{const m=JSON.parse(line);void handle(m).catch(()=>failure(m?.id));}catch{output({id:null,error:{code:-32700,message:'Invalid JSON'}});}});
input.on('close',()=>{if(pending)clearTimeout(pending.timer);pending=null;preview=null;});