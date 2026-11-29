// Next.js 요청 타입을 가져옵니다.
import type { NextRequest } from 'next/server';
// 세션 갱신 함수를 가져옵니다.
import { updateSession } from '@/lib/supabase/proxy';

// Next.js 16의 proxy(구 middleware): 모든 페이지 요청 전에 실행됩니다.
export async function proxy(request: NextRequest) {
  // 로그인 세션을 갱신하고 접근을 제어합니다.
  return updateSession(request);
}

// proxy 를 실행할 주소 범위입니다(정적 파일·이미지는 제외).
export const config = {
  // _next 정적 파일, 파비콘, 이미지 파일을 제외한 모든 경로에 적용합니다.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
};
