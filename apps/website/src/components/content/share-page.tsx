"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";

export function SharePage(){
  const [message,setMessage]=useState("");
  const [manual,setManual]=useState("");
  async function share(){
    const url=document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href || location.origin+location.pathname;
    setMessage("");setManual("");
    if(navigator.share){
      try { await navigator.share({title:document.title,url}); return; }
      catch(error){if(error instanceof Error && error.name==="AbortError")return;}
    }
    try {await navigator.clipboard.writeText(url);setMessage("링크를 복사했습니다.");}
    catch {setManual(url);}
  }
  return <div className="flex flex-wrap items-center gap-2 print:hidden">
    <button type="button" onClick={share} className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 font-bold"><Share2 size={16} aria-hidden="true"/>공유하기</button>
    <span role="status" className="text-sm">{message}</span>
    {manual&&<label className="text-sm">공유 주소 <input readOnly value={manual} onFocus={e=>e.target.select()}/></label>}
  </div>;
}
