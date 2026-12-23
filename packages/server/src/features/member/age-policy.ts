import {churchTerms,signupPrivacy} from '@daegwang/contracts/church-policy';
import type { AccountPolicy } from './account-service';

// Versioned notice also becomes part of the persisted consent snapshot.
export function withAgePolicy(policy: AccountPolicy): AccountPolicy {
  return {
    ...policy,
    version: `${policy.version.slice(0, 80)}-age14-community-v2`,
    terms: [policy.terms,'2026년 12월 24일 개정 · 신규 가입 시 적용',...churchTerms.map(([title,body],index)=>'제'+(index+1)+'조 '+title+'\n'+body)].join('\n\n').trim(),
    privacy: [policy.privacy,signupPrivacy,'교적을 연결하면 소속 기관의 공개 회의록을 읽을 수 있습니다. 지정 임원이 기록한 출석과 교회가 별도로 관리하는 교적·회의록은 앱 탈퇴만으로 일괄 삭제되지 않습니다. 상담·심방 요청은 최대 5년 보관하며 탈퇴 시 연결된 요청을 삭제합니다.','개인정보 보호 담당자 한상은 성도 · 교회 대표번호 02-857-0191','상세 안내 https://daegwangchurch.kr/privacy','계정 삭제 https://daegwangchurch.kr/account-deletion'].join('\n\n').trim(),
  };
}
