// 브라우저 전용 Supabase 클라이언트를 만드는 함수를 가져옵니다.
import { createBrowserClient } from '@supabase/ssr';
// 데이터베이스 타입을 가져옵니다.
import type { Database } from './database.types';
// 환경변수 값을 가져옵니다.
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './env';

// 클라이언트 컴포넌트('use client')에서 쓰는 Supabase 연결을 만듭니다.
export function createClient() {
  // 같은 브라우저에서는 내부적으로 하나의 연결을 재사용합니다.
  return createBrowserClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY);
}
