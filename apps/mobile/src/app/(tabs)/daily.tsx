import {router} from 'expo-router';
import {AppScreen,MenuCard,IntroCard} from '../../components/app-screen';
import {useMemberSession} from '../../components/member-session';
export default function Daily(){
 const {session}=useMemberSession();
 return <AppScreen title="묵상과 기도">
  <IntroCard title="오늘의 말씀을 마음에 담기">말씀을 듣고, 마음에 남은 한 구절과 기도를 기록해 보세요.</IntroCard>
  <MenuCard title="첫시간 주님께" description="오늘의 말씀 듣기" onPress={()=>router.push('/devotional')}/>
  <MenuCard title="잠시 기도하기" description="기도에 집중하는 시간" onPress={()=>router.push('/quiet-prayer')}/>
  <MenuCard title="말씀 · 묵상 · 기도 캘린더" description={session?'날짜별로 나의 기록 보기':'로그인 후 나만의 기록을 남길 수 있어요'} onPress={()=>router.push('/records')}/>
  <MenuCard title="이어가는 기도제목" description="제목별 기도와 응답" onPress={()=>router.push({pathname:'/records',params:{kind:'SPECIAL_PRAYER'}})}/>
  <MenuCard title="교회 공동기도" onPress={()=>router.push('/prayers')}/>
 </AppScreen>;
}