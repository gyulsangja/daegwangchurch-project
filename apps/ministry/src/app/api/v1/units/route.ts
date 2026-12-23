import {unitRequest,type Unit} from '@daegwang/contracts/unit';
import {financeTotals,type FinanceSnapshot} from '@daegwang/contracts/finance';
import {authClient} from '@/lib/auth';
import {readInput} from '@/lib/http';
import {accessQuery} from '@/lib/access-management';
import {operationalDirectory} from '@/lib/operational-directory';
import {operationalEnabled,trustedOrigin} from '@/lib/operational-config';

function headers(req:Request){
 const h=new Headers({'Cache-Control':'private, no-store','Vary':'Origin'});
 const origin=req.headers.get('origin');
 if(origin==='https://daegwangchurch.kr'||origin==='https://www.daegwangchurch.kr'){
  h.set('Access-Control-Allow-Origin',origin);
  h.set('Access-Control-Allow-Headers','Authorization, Content-Type');
  h.set('Access-Control-Allow-Methods','POST, OPTIONS');
 }
 return h;
}
export function OPTIONS(req:Request){return new Response(null,{headers:headers(req),status:204});}
export async function POST(req:Request){
 const h=headers(req);
 const reply=(data:unknown,status=200)=>Response.json(data,{headers:h,status});
 const denied=()=>reply({message:'담당 기관과 현재 권한을 확인해 주세요.'},403);
 const login=()=>reply({message:'로그인을 다시 해 주세요.'},401);
 try{
  if(!operationalEnabled()||!trustedOrigin(req.headers.get('host'))||(req.headers.has('origin')&&!h.has('Access-Control-Allow-Origin')))return denied();
  const jwt=req.headers.get('authorization')?.match(/^Bearer ([\w.-]+)$/)?.[1];
  if(!jwt)return login();
  const {data:{user},error}=await (await authClient(10000)).auth.getUser(jwt);
  if(error||!user||user.is_anonymous)return login();
  const aal=JSON.parse(Buffer.from(jwt.split('.')[1],'base64url').toString()).aal==='aal2'?'aal2':'aal1';
  if(aal!=='aal2'&&user.factors?.some(f=>f.status==='verified'))return reply({message:'2단계 인증이 필요합니다.'},403);
  const parsed=unitRequest.safeParse(await readInput(req,160000));
  if(!parsed.success)return reply({message:'날짜와 입력 내용을 확인해 주세요.'},400);
  const p=parsed.data;
  const board=<T,>(input:unknown)=>accessQuery<T>(user.id,aal,'SELECT ministry.unit_board($1::jsonb) AS result',[JSON.stringify(input)]);
  if(p.action==='finance'){
   const d=await accessQuery<FinanceSnapshot>(user.id,aal,'SELECT finance.giving_workspace($1::integer,$2::date,$3::date) AS result',[p.year,null,null]);
   if(!['MANAGER','BOOKKEEPER','AUDITOR'].includes(d.role??''))return denied();
   return reply(financeTotals(d));
  }
  if(p.action!=='registry'&&p.action!=='roster'&&p.action!=='save')return reply(await board(p));
  const {service,actor}=await operationalDirectory(user.id,process.env.MINISTRY_CHURCH_ID!,aal);
  if(p.action==='registry'){
   if(!['ADMIN','OFFICE'].includes(actor.role))return denied();
   const {total,unassigned,statuses}=await service.overview(actor);
   return reply({total,unassigned,statuses});
  }
  if(actor.role!=='LEADER'||!(await board<Unit[]>({action:'list'})).some(s=>s.officer&&s.id===p.organizationId&&s.year===p.year))return denied();
  const {date,event,organizationId}=p;
  const q={date,event,organizationId};
  if(p.action==='roster')return reply(await service.records.attendanceRoster(actor,q));
  return reply(await service.records.saveAttendance(actor,{...q,rows:p.rows,revision:p.revision,reason:p.reason}));
 }catch(e){
  const code=e instanceof Error?e.message:'';
  if(/CONFLICT|변경/.test(code))return reply({message:'기록이 변경됐습니다. 다시 열어 확인해 주세요.'},409);
  if(/DENIED|FORBIDDEN/.test(code))return denied();
  return reply({message:'처리하지 못했습니다. 권한과 날짜를 확인하고 다시 열어 주세요.'},400);
 }
}