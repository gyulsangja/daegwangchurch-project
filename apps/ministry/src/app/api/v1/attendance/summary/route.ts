import {handle} from '@/lib/http';
export function GET(request:Request){
 return handle(request,async(service,actor)=>{
  if(new URL(request.url).searchParams.get('events')==='1')return [...new Set((await service.records.attendanceHistory(actor)).map(row=>row.event))];
  const [history,members]=await Promise.all([service.records.attendanceHistory(actor),actor.role==='LEADER'?[]:service.families.candidates(actor)]);
  return {entries:history.map(({date,event,memberId,organizationId,value,label})=>({date,event,memberId,organizationId,value,label})),
    members:members.map(({id,name})=>({id,name}))};
 });
}