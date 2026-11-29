// 서버 전용 코드임을 표시합니다.
import 'server-only';
// 한 요청 안에서 같은 조회를 한 번만 하도록 캐시하는 함수를 가져옵니다.
import { cache } from 'react';
// 다른 주소로 보내는 함수를 가져옵니다.
import { redirect } from 'next/navigation';
// 서버용 Supabase 연결을 가져옵니다.
import { createClient } from '@/lib/supabase/server';
// 프로필 행 타입을 가져옵니다.
import type { Tables } from '@/lib/supabase/database.types';

// 로그인한 사람의 정보 모음입니다.
export type Session = {
  userId: string; // 사용자 ID
  profile: Tables<'profiles'>; // 프로필(이름·권한·승인 여부 등)
  companyName: string; // 소속 회원사명(관리자는 '강앤파트너스')
  isAdmin: boolean; // 승인된 관리자인지
};

// 현재 로그인한 사람의 세션 정보를 가져옵니다(로그인 안 했으면 null).
export const getSession = cache(async (): Promise<Session | null> => {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 토큰 서명을 로컬에서 검증합니다(인증 서버 왕복 없음. proxy.ts 도 같은 방식으로 이미 검증함).
  const { data } = await supabase.auth.getClaims();
  // 사용자 ID 입니다(로그인하지 않았으면 없음).
  const userId = data?.claims?.sub;
  // 로그인하지 않았으면 null 입니다.
  if (!userId) return null;
  // 프로필과 소속 회원사 이름을 함께 조회합니다.
  const { data: profile } = await supabase.from('profiles').select('*, companies(name)').eq('id', userId).single();
  // 프로필이 없으면(가입 트리거 미설치 등) null 입니다.
  if (!profile) return null;
  // 조회 결과에서 회사 정보와 프로필 열을 분리합니다.
  const { companies, ...rest } = profile;
  // 관리자 여부를 계산합니다(승인까지 된 admin 만).
  const isAdmin = rest.role === 'admin' && rest.approved;
  // 세션 정보를 돌려줍니다.
  return { userId, profile: rest, companyName: companies?.name ?? (isAdmin ? '강앤파트너스' : ''), isAdmin };
});

// 로그인이 필요한 화면에서 호출합니다. 로그인 안 했으면 로그인 화면으로 보냅니다.
export async function requireSession(): Promise<Session> {
  // 세션을 가져옵니다.
  const session = await getSession();
  // 없으면 로그인 화면으로 이동합니다.
  if (!session) redirect('/login');
  // 있으면 돌려줍니다.
  return session;
}

// 관리자만 들어갈 수 있는 화면에서 호출합니다. 관리자가 아니면 홈으로 보냅니다.
export async function requireAdmin(): Promise<Session> {
  // 로그인부터 확인합니다.
  const session = await requireSession();
  // 관리자가 아니면 홈으로 이동합니다.
  if (!session.isAdmin) redirect('/');
  // 관리자면 돌려줍니다.
  return session;
}
