'use client';
import {FinanceCommittee} from './finance-committee';
import {PriorPeriod} from './finance-prior-period';
import {budgetRate as ratio,groupedAccounts} from './finance-account-groups';
import { Fragment, useState } from 'react';
import { financeTotals, type FinanceSnapshot } from '@daegwang/contracts/finance';

const won = (value: number) => value.toLocaleString('ko-KR');

const titles = { settlement: '세입·세출 결산서', budget: '세입·세출 예산안', journal: '현금거래 분개장' };
type DocumentKind = keyof typeof titles;

type ReportProps={data:FinanceSnapshot;period:string;range:{start:string;end:string}|null;enabled:boolean;save:(command:Record<string,unknown>)=>Promise<boolean>;editAccounts:()=>void;closeBooks:()=>void;download:(rows:(string|number)[][],name:string)=>void};
export function MeetingReport({data,period,range,enabled,save,editAccounts,closeBooks,download}:ReportProps) {
  const [kind, setKind] = useState<DocumentKind>('settlement');
  const [committee,setCommittee]=useState(false);
  const [editId,setEditId]=useState('');
  const [meeting, setMeeting] = useState('제직회');
  const [date, setDate] = useState(() => new Date().toLocaleDateString('sv-SE', {timeZone:'Asia/Seoul'}));
  const detail = !!data.role && data.role !== 'REPORTER';
  const documentKind = kind === 'journal' && !detail ? 'settlement' : kind;
  const budgetOnly = documentKind === 'budget';
  const [section,setSection]=useState('');
  const sections=[...new Set(data.categories.map(c=>c.section).filter((v):v is string=>!!v))].sort((a,b)=>a.localeCompare(b,'ko'));
  const scoped=documentKind!=='journal'&&sections.includes(section);
  const reportCategories=scoped?data.categories.filter(c=>c.section===section):data.categories;
  const sums=financeTotals({accounts:scoped?[]:data.accounts,categories:reportCategories});
  const opening = sums.balance - sums.income + sums.expense;
  const accounts = new Map(data.accounts.map(a => [a.id, a.name]));
  const categories = new Map(data.categories.map(c => [c.id, [c.section, c.name].filter(Boolean).join(' / ')]));
  const posted = documentKind === 'journal' ? data.entries.filter(e => e.status === 'POSTED').sort((a,b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)) : [];
  const journalTotal = posted.reduce((sum,e) => sum + e.amount, 0);
  const incomeBudget = reportCategories.filter(c => c.kind === 'INCOME').reduce((sum,c) => sum + c.budget, 0);
  return <section className="panel detail-body finance-print finance-meeting">
    <div className="finance-view-switch finance-no-print" aria-label="재정 자료 선택">{(Object.keys(titles) as DocumentKind[]).filter(k=>k!=='journal'||detail).map(k=><button type="button" key={k} className="button" aria-pressed={!committee&&documentKind===k} onClick={()=>{setCommittee(false);setKind(k);setEditId('')}}>{k==='settlement'?'결산':k==='budget'?'예산안':'분개장'}</button>)}<button type="button" className="button" aria-pressed={committee} onClick={()=>setCommittee(true)}>위원회 자료</button></div>
    {committee?<><label className="finance-no-print">위원회 회의일<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><FinanceCommittee manager={data.role==='MANAGER'} key={data.year+'-'+data.version} year={data.year} version={data.version} meetingDate={date}/></>:<>
    <div className="finance-actions finance-no-print">
      <label>보고 회의<select value={meeting} onChange={e=>setMeeting(e.target.value)}><option>당회</option><option>제직회</option><option>공동의회</option></select></label>
      {documentKind!=='journal'&&sections.length>0&&<label>보고 범위<select value={scoped?section:''} onChange={e=>setSection(e.target.value)}><option value="">교회 전체</option>{sections.map(name=><option key={name}>{name}</option>)}</select></label>}
      {data.role==='MANAGER'&&budgetOnly&&<button className="button" onClick={editAccounts}>예산 항목 관리</button>}
      {data.role==='MANAGER'&&documentKind==='settlement'&&<button className="button" onClick={closeBooks}>장부 마감 관리</button>}
      <details className="finance-output-options"><summary className="button">인쇄·내려받기</summary><div className="finance-actions">

      <label>회의일<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
      <button className="button primary" disabled={!data.version} onClick={()=>window.print()}>인쇄 / PDF 저장</button>
      <button className="button" disabled={!data.version} onClick={()=>{
        if(documentKind==='journal'){download([['거래일','차변','차변 금액','대변','대변 금액'],...posted.map(e=>{const source=accounts.get(e.accountId)??'';const category=categories.get(e.categoryId??'')??'';return [e.date,e.kind==='TRANSFER'?accounts.get(e.destinationId??'')??'':e.kind==='INCOME'?source:category,e.amount,e.kind==='INCOME'?category:source,e.amount]})],titles.journal);return;}
        download([[budgetOnly?'회계연도':'보고 기간','구분','상위 분류','항목','연간 예산',budgetOnly?'연간 누계 실적':'기간 결산','세입 달성률 / 세출 집행률'],...reportCategories.map(c=>[budgetOnly?data.year:period,c.kind==='EXPENSE'?'세출':c.offering?'세입 · 헌금':'세입 · 기타 수입',c.section??'',c.name,c.budget,budgetOnly?(c.annualActual??c.actual):c.actual,ratio(budgetOnly?(c.annualActual??c.actual):c.actual,c.budget)])],[meeting,scoped?section:'',titles[documentKind]].filter(Boolean).join('-'));
      }}>CSV 저장</button></div></details>
    </div>
    <small>대한예수교장로회 대광교회 · {meeting}{scoped&&' · '+section}</small>
    <h2>{titles[documentKind]}</h2>
    <p>{budgetOnly ? data.year+'년도 연간 예산' : period}{date && '　|　회의일 '+date}　·　단위 원</p>
    {documentKind === 'journal' ? <>
      <p>선택 기간에 장부에 반영된 수입·지출·계좌이체를 날짜순으로 표시합니다.</p>
      <div className="finance-table"><table><thead><tr>{['거래일','차변 계정','차변 금액','대변 계정','대변 금액'].map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{posted.map(e => {
        const source = accounts.get(e.accountId);
        const category = categories.get(e.categoryId ?? '');
        const debit = e.kind === 'TRANSFER' ? accounts.get(e.destinationId ?? '') : e.kind === 'INCOME' ? source : category;
        const credit = e.kind === 'INCOME' ? category : source;
        return <tr key={e.id}><td>{e.date}</td><td>{debit ?? '계정 확인 필요'}</td><td>{won(e.amount)}</td><td>{credit ?? '계정 확인 필요'}</td><td>{won(e.amount)}</td></tr>;
      })}{!posted.length && <tr><td colSpan={5}>이 기간에 반영된 거래가 없습니다.</td></tr>}</tbody>
      <tfoot><tr><th colSpan={2}>합계</th><td>{won(journalTotal)}</td><td></td><td>{won(journalTotal)}</td></tr></tfoot></table></div>
    </> : <>
      {budgetOnly ? <><p>세입 예산 {won(incomeBudget)}원　·　세출 예산 {won(sums.budget)}원　·　차액 {won(incomeBudget-sums.budget)}원</p>{!scoped&&<p>연초 이월금 {won(data.accounts.reduce((n,a)=>n+a.opening,0))}원 · 이월 포함 가용 예산 {won(incomeBudget+data.accounts.reduce((n,a)=>n+a.opening,0))}원</p>}</>
      : <><p>{data.closed ? '마감 회계연도' : '회계연도 마감 전 집계'}</p><div className="finance-summary-pair">
        {([{title:'세입 달성률',budget:incomeBudget,actual:sums.income},{title:'세출 집행률',budget:sums.budget,actual:sums.expense}]).map(item=><div key={item.title}><h3>{item.title}</h3><strong>{ratio(item.actual,item.budget)}</strong><p>기간 실적 {won(item.actual)}원 / 연간 {item.title==='세입 달성률'?'목표':'예산'} {won(item.budget)}원</p></div>)}</div>
        {!scoped&&<><h3>수지 총괄</h3>
        <div className="finance-table"><table><thead><tr>{['기초 이월금','기간 세입','이월 포함 가용액','기간 세출','차기 이월 잔액'].map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody><tr>{[opening,sums.income,opening+sums.income,sums.expense,sums.balance].map((n,i) => <td key={i}>{won(n)}</td>)}</tr></tbody></table></div></>}</>}
      {(['INCOME','EXPENSE'] as const).map(type => {
        const rows = reportCategories.filter(c => c.kind === type).map(c=>budgetOnly ? {...c,actual:c.annualActual??c.actual} : c);
        const budget = rows.reduce((sum,c) => sum+c.budget,0);
        const actual = rows.reduce((sum,c) => sum+c.actual,0);
        const totalActual=type==='INCOME'?sums.income:sums.expense;
        const values = (b:number,a:number) => <><td>{won(b)}</td><td>{won(a)}</td><td><strong>{ratio(a,b)}</strong></td>{!budgetOnly && <><td>{won(type==='INCOME' ? a-b : b-a)}</td><td>{totalActual?(100*a/totalActual).toFixed(1)+'%':'—'}</td></>}</>;
        return <section key={type}><h3>{type==='INCOME' ? '세입' : '세출'} {budgetOnly ? '예산안' : '결산 명세'}</h3>
          <div className="finance-table"><table><thead><tr><th>항목</th><th>{type==='INCOME'?'연간 세입 목표액':'연간 세출 예산액'}</th><th>{budgetOnly?'연간 누계 실적':'기간 결산액'}</th><th>{type==='INCOME'?'세입 달성률':'세출 집행률'}</th>{budgetOnly&&data.role==='MANAGER'&&<th className="finance-no-print">편성</th>}{!budgetOnly && <><th>{type==='INCOME' ? '목표 대비 증감' : '예산 대비 차액'}</th><th>구성비</th></>}</tr></thead>
          <tbody>{groupedAccounts(rows).map(group=><Fragment key={group.name}><tr className="finance-group-total"><th scope="row">{group.name} 소계</th>{values(group.budget,group.actual)}{budgetOnly&&data.role==='MANAGER'&&<td className="finance-no-print"/>}</tr>{group.items.map(c=><Fragment key={c.id}><tr><th scope="row" className="finance-account-name">{c.name}{c.active===false?' (사용 중지)':''}</th>{values(c.budget,c.actual)}{budgetOnly&&data.role==='MANAGER'&&<td className="finance-no-print"><button type="button" className="button" disabled={!enabled} aria-label={c.name+' 예산 수정'} onClick={()=>setEditId(c.id)}>수정</button></td>}</tr>{editId===c.id&&budgetOnly&&data.role==='MANAGER'&&<tr className="finance-no-print"><td colSpan={5}><form className="finance-actions" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);if(await save({action:'BUDGET_SAVE',categoryId:c.id,amount:Number(f.get('amount')),reason:f.get('reason')}))setEditId('')}}><label>{c.name} 연간 예산 · 원<input autoFocus required type="number" name="amount" min="0" max="1000000000000" defaultValue={c.budget}/></label><label>편성·추경 사유<input required name="reason" maxLength={300}/></label><button className="button primary" disabled={!enabled}>예산 저장</button><button type="button" className="button" onClick={()=>setEditId('')}>취소</button></form></td></tr>}</Fragment>)}</Fragment>)}</tbody><tfoot><tr><th>합계</th>{values(budget,actual)}</tr></tfoot></table></div></section>;
      })}
      {!budgetOnly && !scoped && <><PriorPeriod key={period} year={data.year} period={range} current={sums}/><h3>통장·현금별 기말 잔액</h3><div className="finance-table"><table><thead><tr><th>계좌</th><th>잔액</th></tr></thead><tbody>{data.accounts.map(a => <tr key={a.id}><td>{a.name}</td><td>{won(a.balance)}</td></tr>)}</tbody><tfoot><tr><th>합계</th><td>{won(sums.balance)}</td></tr></tfoot></table></div><section><h3>작성 기준</h3><p>선택 기간에 장부에 반영한 현금·예금 거래를 집계했습니다. 이월금은 가용액에 포함하고 당기 세입 달성률에서 제외합니다. 통장과 현금함 사이의 이동도 세입·세출에 포함하지 않습니다. 예산 대비율은 해당 연도 편성액을, 구성비는 같은 기간의 세입 또는 세출 총액을 기준으로 합니다.</p></section></>}
    </>}
    </>}
  </section>;
}
