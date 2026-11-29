// 서버 전용 코드임을 표시합니다.
import 'server-only';
// 서버용 Supabase 연결을 가져옵니다.
import { createClient } from '@/lib/supabase/server';
// 근로자 상태 타입을 가져옵니다.
import type { EmployeeStatus } from '@/lib/supabase/database.types';

// 근로자 목록을 조회합니다(회원은 RLS 로 자기 회사만).
export async function listEmployees(opts: { companyId?: number | null; statuses?: EmployeeStatus[]; search?: string } = {}) {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 회원사 이름과 함께 이름순으로 조회를 준비합니다.
  let query = supabase.from('employees').select('*, companies(name)').order('name');
  // 회원사 조건을 붙입니다.
  if (opts.companyId) query = query.eq('company_id', opts.companyId);
  // 상태 조건을 붙입니다.
  if (opts.statuses?.length) query = query.in('status', opts.statuses);
  // 이름 검색 조건을 붙입니다(부분 일치, 특수문자 제거).
  if (opts.search) query = query.ilike('name', `%${opts.search.replace(/[%_,()]/g, '')}%`);
  // 조회를 실행합니다.
  const { data, error } = await query;
  // 오류면 던집니다.
  if (error) throw new Error(`근로자 목록을 불러오지 못했습니다: ${error.message}`);
  // 결과를 돌려줍니다.
  return data ?? [];
}

// 근로자 한 명을 조회합니다(권한 없으면 null).
export async function getEmployee(id: number) {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 회원사 이름과 함께 조회합니다.
  const { data } = await supabase.from('employees').select('*, companies(name)').eq('id', id).maybeSingle();
  // 결과를 돌려줍니다.
  return data;
}

// 신고서 작성 폼의 근로자 선택 상자용 목록을 만듭니다(퇴사자 제외).
export async function listEmployeeOptions(companyId: number | null) {
  // 재직 중인 근로자를 조회합니다.
  const rows = await listEmployees({ companyId, statuses: ['입사대기', '재직', '퇴사예정'] });
  // 선택 상자에 필요한 값만 남깁니다.
  return rows.map((e) => ({ id: e.id, name: e.name, rrnMasked: e.rrn_masked }));
}

// 근로자 수를 상태별로 셉니다(상태 열만 조회해 가볍습니다).
export async function countEmployeesByStatus(companyId: number | null) {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 상태 열만 조회합니다.
  let query = supabase.from('employees').select('status').in('status', ['입사대기', '재직', '퇴사예정']);
  // 회원사 조건을 붙입니다.
  if (companyId) query = query.eq('company_id', companyId);
  // 조회를 실행합니다.
  const { data, error } = await query;
  // 오류면 던집니다.
  if (error) throw new Error(`근로자 목록을 불러오지 못했습니다: ${error.message}`);
  // 상태별로 셉니다.
  const counts: Record<string, number> = { 입사대기: 0, 재직: 0, 퇴사예정: 0 };
  for (const row of data ?? []) counts[row.status] += 1;
  return counts;
}
