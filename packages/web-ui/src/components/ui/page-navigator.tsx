'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useId,useRef} from 'react';
import styles from './page-navigator.module.css';

type Props = {
  page:number; pages?:number; hasNext?:boolean; disabled?:boolean;
  label?:string; total?:number;
} & ({setPage:(zeroBased:number)=>void;url?:never;param?:never;offset?:never} |
     {url:string;param?:string;offset?:0|1;setPage?:never});

// The API may return only nextPage. Never invent an end page or prefetch a private list.
export function PageNavigator({page,pages,hasNext,disabled,label='목록 페이지',total,setPage,url,param='page',offset=1}:Props){
  const router=useRouter();
  const fieldOwner=useId();
  const field=useRef<HTMLInputElement>(null);
  const known=pages!==undefined;
  const last=known?Math.max(0,pages-1):Math.min(10000,page+(hasNext?1:0));
  const current=Math.max(0,Math.min(page,last));
  const start=Math.max(0,Math.min(current-2,last-4));
  const numbers=Array.from({length:Math.min(5,last+1)},(_,i)=>start+i);
  function href(n:number){
    const [path,params]=(url??'').split('?');
    const query=new URLSearchParams(params);
    query.set(param,String(n+offset));
    return path+'?'+query;
  }
  function go(n:number){
    if(disabled||n===current)return;
    if(setPage)setPage(n);else router.push(href(n));
  }
  function jump(){
    const input=field.current;
    if(!input||!input.reportValidity())return;
    const next=input.valueAsNumber-1;
    if(Number.isInteger(next)&&next>=0)go(next);
  }
  function control(n:number,text:string,description:string,active=false){
    const common={'aria-label':description,className:styles.control};
    if(active)return <span {...common} aria-current="page">{text}</span>;
    if(!disabled&&n>=0&&n<=last&&url!==undefined)return <Link {...common} prefetch={false} href={href(n)}>{text}</Link>;
    return <button {...common} type="button" disabled={disabled||n<0||n>last} onClick={()=>go(n)}>{text}</button>;
  }
  if(!last)return total===undefined?null:<p className={styles.meta}>검색 결과 {total.toLocaleString('ko-KR')}건</p>;
  return <nav className={styles.nav} aria-label={label}>
    <span className={styles.meta} aria-live="polite">{total!==undefined&&'총 '+total.toLocaleString('ko-KR')+'건 · '}{current+1}{known&&' / '+(last+1)}페이지</span>
    <div className={styles.controls}>
      {control(0,'«','첫 페이지')}
      {control(current-1,'‹','이전 페이지')}
      {numbers.map(n=><span key={n} className={Math.abs(n-current)>1?styles.far:undefined}>{control(n,String(n+1),(n+1)+'페이지',n===current)}</span>)}
      {control(current+1,'›','다음 페이지')}
      {known&&control(last,'»','마지막 페이지')}
    </div>
    {(last>=5||(!known&&hasNext))&&<div className={styles.jump}>
      <input ref={field} key={current} aria-label="이동할 페이지" type="number" form={fieldOwner} inputMode="numeric" min={1} max={known||!hasNext?last+1:10001} placeholder="쪽" disabled={disabled}
        onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(e.currentTarget.value)jump();}}}/>
      <button type="button" disabled={disabled} onClick={()=>{if(field.current?.value)jump();else field.current?.focus();}}>이동</button>
    </div>}
  </nav>;
}
