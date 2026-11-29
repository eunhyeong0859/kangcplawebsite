// 서버 전용 코드임을 표시합니다.
import 'server-only';
// 서버용 Supabase 연결을 가져옵니다.
import { createClient } from '@/lib/supabase/server';
// 세션 타입을 가져옵니다.
import type { Session } from '@/features/auth/session';

// 회원사 목록(번호·이름)을 이름순으로 가져옵니다.
export async function listCompanyOptions(): Promise<{ id: number; name: string }[]> {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 번호와 이름만 조회합니다.
  const { data } = await supabase.from('companies').select('id, name').order('name');
  // 결과가 없으면 빈 배열입니다.
  return data ?? [];
}

// 회원사 전체 정보와 소속 담당자 수, 근로자 수를 가져옵니다(관리자 화면용).
export async function listCompaniesWithCounts() {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 회원사, 담당자, 근로자를 동시에 조회합니다.
  const [companies, profiles, employees] = await Promise.all([
    supabase.from('companies').select('*').order('name'), // 회원사
    supabase.from('profiles').select('company_id'), // 담당자의 소속
    supabase.from('employees').select('company_id, status'), // 근로자의 소속·상태
  ]);
  // 회원사마다 숫자를 붙여 돌려줍니다.
  return (companies.data ?? []).map((c) => ({
    ...c, // 회원사 정보
    members: (profiles.data ?? []).filter((p) => p.company_id === c.id).length, // 담당자 수
    activeEmployees: (employees.data ?? []).filter((e) => e.company_id === c.id && e.status !== '퇴사').length, // 재직 근로자 수
  }));
}

// 회원사 한 곳의 정보와 담당자 목록을 가져옵니다.
export async function getCompany(id: number) {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 회원사와 담당자를 동시에 조회합니다.
  const [company, members] = await Promise.all([
    supabase.from('companies').select('*').eq('id', id).maybeSingle(), // 회원사 1곳
    supabase.from('profiles').select('*').eq('company_id', id).order('created_at'), // 소속 담당자
  ]);
  // 두 결과를 묶어 돌려줍니다.
  return { company: company.data, members: members.data ?? [] };
}

// 승인을 기다리는 담당자 목록을 가져옵니다(관리자 화면용).
export async function listPendingMembers() {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 미승인 담당자를 회사명과 함께 가입순으로 조회합니다.
  const { data } = await supabase.from('profiles').select('*, companies(name)').eq('approved', false).order('created_at');
  // 결과가 없으면 빈 배열입니다.
  return data ?? [];
}

// 화면에서 볼 회원사 범위를 정합니다. 회원은 항상 자기 회사, 관리자는 ?company= 로 고른 회사(없으면 전체=null).
export function resolveCompanyScope(session: Session, companyParam?: string): number | null {
  // 회원이면 자기 회사 번호를 씁니다.
  if (!session.isAdmin) return session.profile.company_id;
  // 관리자가 고른 값을 숫자로 바꿉니다.
  const id = Number(companyParam);
  // 올바른 숫자면 그 회사, 아니면 전체입니다.
  return Number.isInteger(id) && id > 0 ? id : null;
}
