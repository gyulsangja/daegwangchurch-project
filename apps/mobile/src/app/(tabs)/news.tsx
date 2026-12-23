import { AppScreen, MenuCard } from '../../components/app-screen';
import {Text} from 'react-native';
import {styles} from '../../components/ui';
import { router } from 'expo-router';

export default function NewsHub() {
  return <AppScreen title="공동체">
    <Text accessibilityRole="header" style={styles.title}>우리 기관과 모임</Text>
    <MenuCard title="기관 출석·회의록" description="담당 출석부와 소속 기관 회의록" onPress={() => router.push('/units')} />
    <MenuCard title="우리 모임 소식" description="전도회·소속 소식과 관심 모임 알림" onPress={() => router.push('/groups')} />
    <Text accessibilityRole="header" style={styles.title}>교회 소식과 일정</Text>
    {[
      ['공지사항', '주요 공지와 교회 안내'], ['주보', '이번 주 주보와 지난 주보'],
      ['교회 행사', '다가오는 만남과 행사'], ['교회 일정', '공식 일정을 확인하세요.'],
      ['교회 공동기도', '교회와 이웃을 위해 함께 기도해요.'],
    ].map(([title, description]) => <MenuCard key={title} title={title} description={description} onPress={() => title === '공지사항' ? router.push('/notices') : title === '주보' ? router.push('/bulletins') : title === '교회 행사' ? router.push('/events') : title === '교회 일정' ? router.push('/church-calendar') : router.push('/prayers')} />)}
    <MenuCard title="교회 안내" description="예배 시간 · 새가족 · 위치 · 헌금 · 상담" onPress={()=>router.push('/church')}/>
  </AppScreen>;
}
