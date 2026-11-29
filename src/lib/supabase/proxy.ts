// 서버용 Supabase 클라이언트를 만드는 함수를 가져옵니다.
import { createServerClient } from '@supabase/ssr';
// Next.js 요청·응답 객체를 가져옵니다.
import { NextResponse, type NextRequest } from 'next/server';
// 데이터베이스 타입을 가져옵니다.
import type { Database } from './database.types';
// 환경변수 값과 설정 여부를 가져옵니다.
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from './env';

// 로그인하지 않아도 열 수 있는 주소 목록입니다.
const PUBLIC_PATHS = ['/login', '/signup', '/auth', '/setup'];

// 모든 요청마다 로그인 세션을 갱신하고, 비로그인 사용자를 로그인 화면으로 보냅니다.
export async function updateSession(request: NextRequest) {
  // 환경변수가 아직 없으면 설정 안내 화면으로 보냅니다.
  if (!isSupabaseConfigured) {
    // 이미 안내 화면이면 그대로 통과시킵니다.
    if (request.nextUrl.pathname.startsWith('/setup')) return NextResponse.next();
    // 안내 화면 주소를 만듭니다.
    const url = request.nextUrl.clone();
    // 경로를 /setup 으로 바꿉니다.
    url.pathname = '/setup';
    // 안내 화면으로 이동시킵니다.
    return NextResponse.redirect(url);
  }

  // 기본 응답(그대로 통과)을 준비합니다.
  let response = NextResponse.next({ request });

  // 요청 쿠키로 Supabase 클라이언트를 만듭니다.
  const supabase = createServerClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    // 쿠키 읽기·쓰기 방법을 알려 줍니다.
    cookies: {
      // 요청에 담긴 쿠키를 모두 읽습니다.
      getAll() {
        // 쿠키 목록을 돌려줍니다.
        return request.cookies.getAll();
      },
      // 갱신된 세션 쿠키를 요청과 응답 양쪽에 씁니다.
      setAll(cookiesToSet) {
        // 이후 서버 코드가 새 쿠키를 보도록 요청 쿠키를 바꿉니다.
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        // 바뀐 요청으로 응답을 다시 만듭니다.
        response = NextResponse.next({ request });
        // 브라우저에도 새 쿠키가 저장되도록 응답 쿠키를 씁니다.
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // 토큰을 검증하고 필요하면 갱신합니다(이 호출이 있어야 세션이 유지됩니다).
  const { data } = await supabase.auth.getClaims();
  // 로그인한 사용자 정보(없으면 undefined)입니다.
  const user = data?.claims;
  // 현재 요청 경로입니다.
  const path = request.nextUrl.pathname;
  // 공개 주소인지 확인합니다.
  const isPublic = PUBLIC_PATHS.some((p) => path.startsWith(p));

  // 로그인하지 않았고 공개 주소도 아니면 로그인 화면으로 보냅니다.
  if (!user && !isPublic) {
    // 로그인 화면 주소를 만듭니다.
    const url = request.nextUrl.clone();
    // 경로를 /login 으로 바꿉니다.
    url.pathname = '/login';
    // 로그인 후 돌아올 원래 주소를 남깁니다.
    url.searchParams.set('next', path);
    // 로그인 화면으로 이동시킵니다.
    return NextResponse.redirect(url);
  }

  // 갱신된 쿠키가 담긴 응답을 돌려줍니다.
  return response;
}
