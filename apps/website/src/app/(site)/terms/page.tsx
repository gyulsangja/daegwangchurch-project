import Link from 'next/link';
import {churchTerms} from '@daegwang/contracts/church-policy';
import {ContentShell} from '../../../components/site/content-shell';
import {PageHero} from '../../../components/site/page-hero';
export const metadata={title:'이용약관',alternates:{canonical:'/terms'}};
export default function Terms(){
 return <><PageHero eyebrow="TERMS" title="이용약관" description="대광교회 홈페이지와 앱을 함께 이용하기 위한 약속입니다."/>
 <ContentShell narrow>
  <div className="rounded-2xl bg-background-warm p-5">
   <strong>공개 말씀·주보는 누구나 볼 수 있고, 회원가입은 만 14세부터 가능합니다.</strong>
   <nav className="mt-3 flex flex-wrap gap-5 font-bold text-primary-700"><Link href="/privacy">개인정보처리방침</Link><Link href="/account-deletion">계정 삭제 요청</Link></nav>
  </div>
  {churchTerms.map(([title,body],i)=><section key={title} className="border-b border-border py-6"><h2 className="text-xl font-bold">제{i+1}조　{title}</h2><p className="mt-3 leading-8 text-text-secondary">{body}</p></section>)}
  <p className="mt-6 text-sm text-text-secondary">2026년 12월 24일 게시 · 신규 가입 시 적용합니다. 기존 회원의 별도 동의가 필요한 변경은 동의 후 적용합니다.</p>
 </ContentShell></>;
}