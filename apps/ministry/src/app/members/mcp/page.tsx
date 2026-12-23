import Link from 'next/link';
import {ListHeading} from '@/components/list-heading';
import {workspace} from '@/lib/workspace';

const config=JSON.stringify({mcpServers:{daegwang:{command:'node',args:['C:/대광교회/daegwangchurch-project/scripts/unit-mcp.mjs']}}},null,2);
export default async function Guide(){
 const {actor}=await workspace();
 return <>
  <ListHeading icon="members"><div><p className="eyebrow">교적 관리 · 사용 안내</p>
   <h1>AI 연결 안내</h1><p>내 PC에서 MCP로 교회 업무를 돕는 방법</p></div>
   <Link className="button" href="/members">교인 명부로</Link></ListHeading>
  <div className="mcp-guide">
   <section className="panel detail-body"><h2>무엇을 물어볼 수 있나요?</h2>
    <p>이 페이지를 열어도 AI에 연결되거나 자료가 전송되지 않습니다. 실제 사용은 교회에서 승인한 PC와 AI 환경에서만 진행하세요.</p>
    <div className="mcp-examples">
     <article><strong>교적 요약</strong><p>“교적 상태별 인원과 미배정 인원을 알려 줘.”</p><small>목회 최고관리자·사무 담당자</small></article>
     <article><strong>기관 출석</strong><p>“담당 기관을 확인하고 지난 주일 오전예배의 출석과 미확인 인원을 알려 줘.”</p><small>올해 담당 기관이 지정된 부서장</small></article>
     <article><strong>재정 요약</strong><p>“올해 수입·지출 합계와 예산, 잔액을 알려 줘.”</p><small>재정 책임자·기장 담당자·감사</small></article>
    </div>
    <p className="feedback">{actor.role==='LEADER'?'현재 목회 역할은 담당 기관 출석 조회 대상입니다.':'현재 목회 역할은 교적 요약 조회 대상입니다.'} 연결에 사용하는 계정의 실제 권한을 매번 확인하며 재정 권한은 별도입니다.</p>
   </section>
   <section className="panel detail-body"><h2>처음 연결하기</h2>
    <ol><li><strong>PC 준비</strong><p>Node.js 24와 교회 프로젝트 사본을 준비하고 터미널에서 <code>node -v</code>를 확인합니다. 아이폰·안드로이드에서 직접 출석을 체크할 때는 MCP가 필요 없습니다.</p></li>
    <li><strong>로컬 서버 등록</strong><p>사용하는 AI 프로그램에서 로컬 MCP 서버 추가를 선택하고 통신 방식은 stdio, 명령은 node, 인수는 아래 파일의 실제 절대 경로를 입력하세요. 웹 주소로 등록하는 방식은 지원하지 않습니다.</p>
    <details><summary>JSON 설정 예시 펼치기</summary><pre>{config}</pre><p>mcpServers 형식을 사용하는 프로그램의 예시입니다. 경로만 PC에 맞게 변경하세요.</p></details></li>
    <li><strong>인증 설정</strong><p>담당자가 승인한 비밀 관리 도구에서 본인 계정의 단기 Supabase 사용자 액세스 토큰을 서버 프로세스 환경 변수 <code>DAEGWANG_ACCESS_TOKEN</code>으로 전달해야 합니다. 브라우저 로그인은 자동 연동되지 않습니다. 현재 이 화면에서는 토큰을 발급하지 않습니다.</p><p>토큰은 계정 접근 권한을 갖습니다. 채팅·설정 파일·Git에 넣지 마세요. 관리자 서비스 키나 갱신 토큰을 사용하지 마세요. 안전하게 전달할 방법이 없으면 연결을 중단하세요.</p></li>
    <li><strong>확인</strong><p>서버를 다시 시작해 도구 목록을 확인하고 본인 역할에 맞는 예시 한 가지를 실행하세요. 목록에 도구가 보여도 권한이 없으면 실행되지 않습니다.</p></li></ol>
   </section>
   <section className="panel detail-body"><h2>출석을 입력할 때</h2>
    <p>기본 설정은 조회 전용입니다. 출석 입력을 켜면 미확인 교인의 이름이 AI 프로그램에 전달됩니다. 외부 전송 동의와 기관 승인을 먼저 확인하세요.</p>
    <details><summary>지정 임원의 입력 절차</summary><ol><li>사용자 확인 요청을 지원하는 클라이언트에서만 <code>DAEGWANG_ATTENDANCE_WRITE=1</code>을 별도로 설정하고 재시작합니다.</li>
    <li>기관·날짜·예배명을 지정하고 미확인 명단을 준비합니다. 해당 번호와 상태를 선택합니다.</li>
    <li>2분 이내에 확인창에서 기관, 날짜, 이름과 상태를 다시 확인하고 승인하세요. 승인하면 실제 교적에 저장됩니다. 잘못된 출석 정정은 <Link href="/attendance">출석부</Link>에서 사유를 입력하세요.</li></ol></details>
    <details><summary>오류 해결과 연결 해제</summary><p>인증 만료 시 새 단기 세션으로 다시 연결하세요. 기관이 보이지 않으면 담당 연도와 부서장 지정을 확인하세요. 입력 도구가 없으면 확인 요청 지원 여부를 확인하세요.</p><p>종료하려면 서버를 중지하고 AI 프로그램에서 등록을 삭제한 뒤 전달한 환경 변수를 제거하세요. 로그아웃 후에도 발급된 토큰은 만료 전까지 유효할 수 있습니다.</p></details>
   </section>
  </div>
 </>;
}