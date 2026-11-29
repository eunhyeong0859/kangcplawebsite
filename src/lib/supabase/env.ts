// 환경변수에서 Supabase 접속 주소를 읽습니다(없으면 빈 문자열).
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
// 환경변수에서 Supabase 공개(anon) 키를 읽습니다(없으면 빈 문자열).
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
// 두 값이 모두 있어야 Supabase에 연결할 수 있으므로 설정 완료 여부를 미리 계산합니다.
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
