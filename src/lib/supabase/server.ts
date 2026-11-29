// 서버 전용 코드임을 표시해 실수로 브라우저 번들에 들어가지 않게 합니다.
import 'server-only';
// 서버용 Supabase 클라이언트를 만드는 함수를 가져옵니다.
import { createServerClient } from '@supabase/ssr';
// 요청 쿠키를 읽고 쓰는 Next.js 함수를 가져옵니다.
import { cookies } from 'next/headers';
// 데이터베이스 타입을 가져옵니다.
import type { Database } from './database.types';
// 환경변수 값을 가져옵니다.
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './env';

// 서버 컴포넌트·서버 액션에서 쓰는 Supabase 연결을 만듭니다(로그인 쿠키를 그대로 사용).
export async function createClient() {
  // 현재 요청의 쿠키 저장소를 가져옵니다.
  const cookieStore = await cookies();
  // 쿠키를 통해 로그인 세션을 주고받는 클라이언트를 돌려줍니다.
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    // 쿠키 읽기·쓰기 방법을 알려 줍니다.
    cookies: {
      // 모든 쿠키를 읽어 Supabase에 넘깁니다.
      getAll() {
        // 쿠키 목록을 그대로 돌려줍니다.
        return cookieStore.getAll();
      },
      // Supabase가 갱신한 세션 쿠키를 저장합니다.
      setAll(cookiesToSet) {
        // 서버 컴포넌트에서는 쿠키를 쓸 수 없어 오류가 나므로 감쌉니다.
        try {
          // 받은 쿠키를 하나씩 저장합니다.
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // 서버 컴포넌트에서 호출된 경우입니다. 세션 갱신은 proxy.ts 가 대신 처리하므로 무시합니다.
        }
      },
    },
  });
}
