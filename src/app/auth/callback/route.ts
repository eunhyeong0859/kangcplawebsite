// Next.js 요청·응답 객체를 가져옵니다.
import { NextResponse, type NextRequest } from 'next/server';
// 서버용 Supabase 연결을 가져옵니다.
import { createClient } from '@/lib/supabase/server';

// 가입 확인 메일의 링크를 눌렀을 때 들어오는 주소입니다. 받은 코드를 로그인 세션으로 바꿉니다.
export async function GET(request: NextRequest) {
  // 주소에서 code 값을 꺼냅니다.
  const code = request.nextUrl.searchParams.get('code');
  // 코드가 있으면 세션으로 교환합니다.
  if (code) {
    // Supabase 연결을 만듭니다.
    const supabase = await createClient();
    // 코드를 세션 쿠키로 바꿉니다.
    await supabase.auth.exchangeCodeForSession(code);
  }
  // 홈으로 이동합니다(세션이 없으면 proxy 가 로그인 화면으로 보냅니다).
  return NextResponse.redirect(new URL('/', request.url));
}
