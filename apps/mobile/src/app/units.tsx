import {useEffect,useState,useRef} from 'react';
import {Text,TextInput,View} from 'react-native';
import {router} from 'expo-router';
import {unitCall} from '@daegwang/api-client/units';
import type {Unit,Minute,Roll} from '@daegwang/contracts/unit';
import {AppScreen} from '../components/app-screen';
import {MemberGate,useMemberSession} from '../components/member-session';
import {Action,Card,styles} from '../components/ui';
import {DatePicker} from '../components/date-picker';
import {Choice} from '../components/form-controls';
import {DraftGuard} from '../components/draft-guard';
import {ConfirmDialog} from '../components/confirm-dialog';
import {sendMinute} from '../lib/minute-file';
import {koreaDate} from '../hooks/use-latest-devotional';

export default function Units(){
 return <MemberGate returnTo="/units"><Workspace/></MemberGate>;
}
const services=['주일오전예배','주일오후예배','수요기도회','교회학교 예배','기관 모임'];
const blank=():Minute=>({id:'',version:0,date:koreaDate(),title:'',body:'',published:false});
function Workspace(){
 const {getToken}=useMemberSession();
 const [units,setUnits]=useState<Unit[]>([]);
 const [unit,select]=useState<Unit>();
 const [screen,show]=useState<'home'|'roll'|'board'|'read'|'edit'>('home');
 const [date,setDate]=useState(koreaDate);
 const [event,setEvent]=useState(services[0]);
 const [roll,setRoll]=useState<Roll>();
 const [reason,setReason]=useState('');
 const [page,setPage]=useState(0);
 const [list,setList]=useState<Omit<Minute,'body'>[]>([]);
 const [doc,setDoc]=useState<Minute>(blank);
 const [busy,setBusy]=useState(true),lock=useRef(false);
 const [message,say]=useState('');
 const [dirty,mark]=useState(false);
 const [discard,confirm]=useState(false);
 async function run(fn:()=>Promise<void>){
  if(lock.current)return;
  lock.current=true;setBusy(true);say('');
  try{await fn();}catch(e){say(e instanceof Error&&/[가-힣]/.test(e.message)?e.message:'연결이나 공유 권한을 확인하세요. 저장 여부는 다시 열어 확인해 주세요.');}
  finally{lock.current=false;setBusy(false);}
 }
 function load(){void run(async()=>setUnits(await unitCall<Unit[]>(getToken,{action:'list'})));}
 useEffect(()=>{
  let active=true;
  void unitCall<Unit[]>(getToken,{action:'list'}).then(data=>{if(active)setUnits(data);}).catch(()=>{if(active)say('소속을 불러오지 못했습니다. 로그인과 연결 상태를 확인해 주세요.');}).finally(()=>{if(active)setBusy(false);});
  return ()=>{active=false;};
 },[getToken]);
 const scope={year:unit?.year??0,organizationId:unit?.id??''};
 function board(n:number){void run(async()=>{
  setList(await unitCall(getToken,{action:'minutes',...scope,page:n}));setPage(n);show('board');
 });}
 function back(){
  if(busy)return;
  if(dirty){confirm(true);return;}
  say('');
  if(screen==='home'&&!unit){if(router.canGoBack())router.back();else router.replace('/news');return;}
  if(screen==='home'){select(undefined);load();return;}
  if(screen==='read'||screen==='edit'){board(page);return;}
  setRoll(undefined);setReason('');show('home');
 }
 function edit(next:Partial<Minute>){setDoc({...doc,...next});mark(true);}
 function write(published:boolean){void run(async()=>{
  const saved=await unitCall<{id:string}>(getToken,{...doc,id:doc.id||undefined,action:'write',...scope,published});
  setDoc({...doc,id:saved.id,version:doc.version+1,published});mark(false);show('read');say(published?'소속 교인에게 공개했습니다.':'임원만 보는 초안으로 저장했습니다.');
 });}
 function output(share:boolean){void run(async()=>{
  await sendMinute([unit?.name,doc.date,doc.title,'',doc.body].join('\n'),'회의록-'+doc.date+'.txt',share);
 });}
 return <AppScreen key={screen} title={unit?.name??'기관 출석·회의록'} onBack={back}>
  <DraftGuard dirty={dirty} busy={busy}/>
  <ConfirmDialog visible={discard} title="작성을 그만둘까요?" message="저장하지 않은 내용은 사라집니다." confirmLabel="그만두기" onCancel={()=>confirm(false)} onConfirm={()=>{mark(false);confirm(false);setRoll(undefined);setReason('');show('home');say('');}}/>
  {busy&&<Text accessibilityLiveRegion="polite">처리 중…</Text>}
  {!!message&&<Text accessibilityRole="alert" style={styles.title}>{message}</Text>}
  {!unit?<>{units.map(u=><Action key={u.id} title={u.name+' · '+u.year+(u.officer?' 담당':' 소속')} onPress={()=>{select(u);say('');}}/>)}
   {!units.length&&!busy&&<Card title="연결된 기관이 없습니다">교회에 교인 확인과 교적 계정 연결, 올해 소속을 문의해 주세요.</Card>}
   <Action secondary title="소속 새로고침" disabled={busy} onPress={load}/></>:null}
  {unit&&screen==='home'&&<>
   {unit.officer&&<Action title="출석 체크" onPress={()=>show('roll')}/>}
   <Action title="기관 회의록" onPress={()=>board(0)}/>
   <Action secondary title="다른 기관 선택" onPress={back}/>
  </>}
  {screen==='roll'&&<>
   {!roll?<><DatePicker label="출석일" value={date} onChange={setDate} disabled={busy}/>
    <Choice label="예배·모임" options={services.map(s=>[s,s])} value={event} onChange={v=>{if(!busy)setEvent(v);}}/>
    <Action title="출석부 열기" disabled={busy||date>koreaDate()||!date.startsWith(String(scope.year))} onPress={()=>run(async()=>setRoll(await unitCall(getToken,{action:'roster',...scope,date,event})))}/>
    <Text style={styles.caption}>{scope.year}년 중 오늘까지 기록할 수 있습니다.</Text></>:<>
    <Card title={date+' · '+event}>{roll.rows.length}명 중 {roll.rows.filter(r=>r.value==='PRESENT'||r.value==='ONLINE').length}명 출석 · 미확인은 결석 처리되지 않습니다.</Card>
    {roll.rows.map(row=><View key={row.memberId}><Choice label={row.name} value={row.value} options={[['PRESENT','현장'],['ONLINE','온라인'],['ABSENT','결석'],['EXCUSED','사유'],['UNKNOWN','미확인']]} onChange={v=>{
     if(busy)return;
     setRoll({...roll,rows:roll.rows.map(r=>r===row?{...r,value:v as typeof r.value}:r)});mark(true);
    }}/></View>)}
    <TextInput style={styles.input} editable={!busy} placeholder="기존 기록 변경 시 정정 사유 필수" accessibilityLabel="정정 사유" maxLength={300} value={reason} onChangeText={setReason}/>
    <Action title="교적에 출석 저장" disabled={!dirty||busy} onPress={()=>run(async()=>{
     const result=await unitCall<{changed:number}>(getToken,{action:'save',...scope,date,event,reason,revision:roll.revision,rows:roll.rows.map(({memberId,value})=>({memberId,value}))});
     mark(false);setRoll(undefined);setReason('');show('home');say(result.changed+'건을 교적에 반영했습니다.');
    })}/>
   </>}
  </>}
  {screen==='board'&&<>
   {unit?.officer&&<Action title="회의록 작성" onPress={()=>{setDoc(blank());show('edit');say('');}}/>}
   {!list.length&&<Text>등록된 회의록이 없습니다.</Text>}
   {list.slice(0,30).map(d=><Action key={d.id} secondary title={d.date+' · '+(d.published?'':'[초안] ')+d.title} onPress={()=>run(async()=>{
    setDoc(await unitCall(getToken,{action:'detail',...scope,id:d.id}));show('read');
   })}/>)}
   {page>0&&<Action secondary title="이전 30건" onPress={()=>board(page-1)}/>}
   {list.length>30&&<Action secondary title="다음 30건" onPress={()=>board(page+1)}/>}
  </>}
  {screen==='edit'&&<>
   <DatePicker label="회의 날짜" value={doc.date} disabled={busy} onChange={date=>edit({date})}/>
   <TextInput style={styles.input} editable={!busy} accessibilityLabel="제목" placeholder="회의 제목" value={doc.title} maxLength={100} onChangeText={title=>edit({title})}/>
   <TextInput style={[styles.input,{minHeight:200,textAlignVertical:'top'}]} multiline editable={!busy} accessibilityLabel="회의 내용" placeholder="안건과 결정 사항을 기록하세요. 개인 연락처와 상담 내용은 제외해 주세요." value={doc.body} maxLength={12000} onChangeText={body=>edit({body})}/>
   <Action title="소속 교인에게 공개 저장" disabled={busy||!doc.title.trim()||!doc.body.trim()} onPress={()=>write(true)}/>
   <Action secondary title={doc.published?'공개 중단 후 초안 저장':'초안 저장'} disabled={busy||!doc.title.trim()||!doc.body.trim()} onPress={()=>write(false)}/>
  </>}
  {screen==='read'&&<>
   <Card title={doc.date+' · '+doc.title}>{doc.body}</Card>
   {unit?.officer&&<Action title="회의록 수정" onPress={()=>{show('edit');say('');}}/>}
   {doc.published&&<><Text style={styles.caption}>외부 공유 전 내용과 수신자를 확인하세요. 공유한 사본은 회수할 수 없습니다.</Text>
    <Action secondary title="회의록 저장 (.txt)" onPress={()=>output(false)}/>
    <Action secondary title="공유하기 · 카카오톡 등" onPress={()=>output(true)}/></>}
   <Action secondary title="목록으로" onPress={back}/>
  </>}
  {!!message&&screen!=='home'&&<Text style={styles.caption}>{message}</Text>}
 </AppScreen>;
}