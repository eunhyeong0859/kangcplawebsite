// 이 파일의 함수들은 서버에서 실행되는 서버 액션입니다.
'use server';

// 다른 주소로 보내는 함수를 가져옵니다.
import { redirect } from 'next/navigation';
// 서버용 Supabase 연결을 가져옵니다.
import { createClient } from '@/lib/supabase/server';

// 로그인·회원가입 폼의 결과 상태입니다(오류 메시지 또는 안내 메시지).
export type AuthState = { error?: string; message?: string };

// 이메일·비밀번호로 로그인합니다.
export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  // 이메일을 소문자로 정리합니다.
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  // 비밀번호를 읽습니다.
  const password = String(formData.get('password') ?? '');
  // 로그인 후 돌아갈 주소입니다(외부 주소로 튀지 않게 / 로 시작하는 것만 허용).
  const nextRaw = String(formData.get('next') ?? '/');
  // '//' 로 시작하면 다른 사이트로 갈 수 있으므로 막습니다.
  const next = nextRaw.startsWith('/') && !nextRaw.startsWith('//') ? nextRaw : '/';
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 로그인을 시도합니다.
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  // 실패하면 오류 메시지를 돌려줍니다.
  if (error) return { error: error.message.includes('Email not confirmed') ? '메일함에서 가입 확인 링크를 먼저 눌러 주세요.' : '이메일 또는 비밀번호가 맞지 않습니다.' };
  // 성공하면 원래 가려던 화면으로 이동합니다.
  redirect(next);
}

// 회원사 담당자로 회원가입합니다(회사명·성명·연락처는 가입 트리거가 프로필에 저장).
export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  // 폼 값을 읽습니다.
  const get = (k: string) => String(formData.get(k) ?? '').trim();
  // 비밀번호와 비밀번호 확인이 같은지 봅니다.
  if (get('password') !== get('password2')) return { error: '비밀번호 확인이 일치하지 않습니다.' };
  // 비밀번호 길이를 확인합니다.
  if (get('password').length < 8) return { error: '비밀번호는 8자 이상이어야 합니다.' };
  // 개인정보 동의 여부를 확인합니다.
  if (formData.get('agree') !== 'on') return { error: '개인정보 수집·이용에 동의해 주세요.' };
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 가입 확인 메일의 링크가 돌아올 주소입니다.
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  // 가입을 요청합니다.
  const { data, error } = await supabase.auth.signUp({
    email: get('email').toLowerCase(), // 업체 이메일
    password: get('password'), // 비밀번호
    options: { // 추가 옵션
      // 프로필 생성 트리거가 읽을 추가 정보입니다.
      data: { company: get('company'), name: get('name'), phone: get('phone') },
      // 확인 링크를 누르면 이 주소로 돌아옵니다.
      emailRedirectTo: `${site}/auth/callback`,
    },
  });
  // 실패하면 오류를 알려 줍니다.
  if (error) return { error: error.message.includes('already') ? '이미 가입된 이메일입니다.' : `가입하지 못했습니다: ${error.message}` };
  // 메일 확인이 꺼져 있으면 바로 로그인된 상태이므로 홈으로 보냅니다.
  if (data.session) redirect('/');
  // 메일 확인이 켜져 있으면 안내 메시지를 보여 줍니다.
  return { message: '가입 확인 메일을 보냈습니다. 메일의 링크를 누른 뒤 로그인해 주세요. 관리자 승인 후 신고를 제출할 수 있습니다.' };
}

// 로그아웃합니다.
export async function signOut(): Promise<void> {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 세션을 끝냅니다.
  await supabase.auth.signOut();
  // 로그인 화면으로 이동합니다.
  redirect('/login');
}
