// 이 파일의 함수들은 서버에서 실행되는 서버 액션입니다.
'use server';

// 화면 캐시를 새로 고치는 함수를 가져옵니다.
import { revalidatePath } from 'next/cache';
// 서버용 Supabase 연결을 가져옵니다.
import { createClient } from '@/lib/supabase/server';
// 관리자 확인 함수를 가져옵니다.
import { getSession } from '@/features/auth/session';
// 권한 타입을 가져옵니다.
import type { Role } from '@/lib/supabase/database.types';
// 폼 값 변환 함수를 가져옵니다.
import { textOrNull } from '@/shared/format';

// 회원사 폼 결과 상태입니다.
export type CompanyFormState = { error?: string; saved?: string };

// 관리자가 아니면 오류 메시지를, 관리자면 null 을 돌려줍니다.
async function adminGuard(): Promise<string | null> {
  // 로그인 정보를 가져옵니다.
  const session = await getSession();
  // 관리자 여부로 판단합니다.
  return session?.isAdmin ? null : '관리자만 할 수 있습니다.';
}

// 회원사를 새로 등록합니다.
export async function createCompany(_prev: CompanyFormState, formData: FormData): Promise<CompanyFormState> {
  // 관리자 확인을 합니다.
  const denied = await adminGuard();
  // 관리자가 아니면 거절합니다.
  if (denied) return { error: denied };
  // 회원사명을 읽습니다.
  const name = String(formData.get('name') ?? '').trim();
  // 이름은 필수입니다.
  if (!name) return { error: '회원사명을 입력해 주세요.' };
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 회원사를 추가합니다.
  const { error } = await supabase.from('companies').insert({ name, biz_no: textOrNull(formData.get('biz_no')), contact_email: textOrNull(formData.get('contact_email')) });
  // 같은 이름이 있으면 알려 줍니다.
  if (error) return { error: error.code === '23505' ? '이미 등록된 회원사명입니다.' : error.message };
  // 회원사 화면 캐시를 지웁니다.
  revalidatePath('/companies');
  // 완료 메시지를 돌려줍니다.
  return { saved: `${name}을(를) 등록했습니다.` };
}

// 회원사 정보를 수정합니다.
export async function updateCompany(id: number, _prev: CompanyFormState, formData: FormData): Promise<CompanyFormState> {
  // 관리자 확인을 합니다.
  const denied = await adminGuard();
  // 관리자가 아니면 거절합니다.
  if (denied) return { error: denied };
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 회원사 정보를 바꿉니다.
  const { error } = await supabase.from('companies').update({
    name: String(formData.get('name') ?? '').trim(), // 회원사명
    biz_no: textOrNull(formData.get('biz_no')), // 사업자등록번호
    contact_email: textOrNull(formData.get('contact_email')), // 대표 메일
    memo: textOrNull(formData.get('memo')), // 메모
  }).eq('id', id);
  // 실패하면 메시지를 돌려줍니다.
  if (error) return { error: error.code === '23505' ? '이미 등록된 회원사명입니다.' : error.message };
  // 캐시를 지웁니다.
  revalidatePath('/companies', 'layout');
  // 완료 메시지를 돌려줍니다.
  return { saved: '저장했습니다.' };
}

// 담당자의 승인 여부·권한·소속을 바꿉니다.
export async function updateMember(profileId: string, changes: { approved?: boolean; role?: Role; company_id?: number | null }): Promise<void> {
  // 관리자 확인을 합니다.
  const denied = await adminGuard();
  // 관리자가 아니면 오류를 던집니다.
  if (denied) throw new Error(denied);
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 프로필을 바꿉니다.
  const { data, error } = await supabase.from('profiles').update(changes).eq('id', profileId).select('id');
  // 실패하면 오류를 던집니다.
  if (error) throw new Error(error.message);
  // 권한 등으로 한 행도 바뀌지 않았다면 성공으로 착각하지 않도록 오류를 던집니다.
  if (!data?.length) throw new Error('변경되지 않았습니다. 관리자 권한을 확인해 주세요.');
  // 캐시를 지웁니다.
  revalidatePath('/companies', 'layout');
}
