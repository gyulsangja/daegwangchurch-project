'use client';
import {useEffect,useState,type ComponentProps} from 'react';
import {AttendanceSummary} from './attendance-summary';
export function AttendanceReport({today}:{today:string}){
 const [data,setData]=useState<Pick<ComponentProps<typeof AttendanceSummary>,'entries'|'members'>>();
 const [error,setError]=useState(false);
 const [retry,reload]=useState(0);
 useEffect(()=>{
  const cancel=new AbortController();
  const timer=setTimeout(()=>{void fetch('/api/v1/attendance/summary',{cache:'no-store',signal:cancel.signal})
   .then(r=>{if(!r.ok)throw Error();return r.json();})
   .then(rows=>{if(!cancel.signal.aborted)setData(rows);})
   .catch(()=>{if(!cancel.signal.aborted)setError(true);});
  },0);
  return ()=>{clearTimeout(timer);cancel.abort();};
 },[retry]);
 if(error)return <p role="alert">출석 통계를 불러오지 못했습니다. <button className="button" onClick={()=>{setError(false);reload(n=>n+1);}}>다시 시도</button></p>;
 return data?<AttendanceSummary today={today} {...data}/>:<p role="status">기간별 출석을 집계하고 있습니다…</p>;
}