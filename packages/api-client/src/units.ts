import type {UnitRequest} from '@daegwang/contracts/unit';
export async function unitCall<T>(getToken:()=>Promise<string|null>,input:UnitRequest):Promise<T>{
 const token=await getToken();
 if(!token)throw new Error('다시 로그인해 주세요.');
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),18000);
 try{
  const response=await fetch('https://ministry.daegwangchurch.kr/api/v1/units',{method:'POST',credentials:'omit',redirect:'error',signal:controller.signal,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(input)});
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'처리하지 못했습니다.');
  return data as T;
 }finally{clearTimeout(timer);}
}