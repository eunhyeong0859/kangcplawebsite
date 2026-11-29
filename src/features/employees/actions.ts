// 이 파일의 함수들은 서버에서 실행되는 서버 액션입니다.
'use server';

// 화면 캐시를 새로 고치는 함수를 가져옵니다.
import { revalidatePath } from 'next/cache';
// 다른 주소로 보내는 함수를 가져옵니다.
import { redirect } from 'next/navigation';
// 서버용 Supabase 연결을 가져옵니다.
import { createClient } from '@/lib/supabase/server';
// 세션 함수를 가져옵니다.
import { getSession } from '@/features/auth/session';
// 근로자 상태 타입을 가져옵니다.
import type { EmployeeStatus } from '@/lib/supabase/database.types';
// 폼 값 변환 함수를 가져옵니다.
import { textOrNull, toInt } from '@/shared/format';

// 폼 결과 상태입니다.
export type EmployeeFormState = { error?: string; saved?: boolean };

// 허용하는 근로자 상태 목록입니다.
const STATUSES: EmployeeStatus[] = ['입사대기', '재직', '퇴사예정', '퇴사'];

// 폼 입력값을 employees 테이블 열 값으로 바꿉니다.
function readEmployeeForm(formData: FormData) {
  // 상태 입력값입니다.
  const status = String(formData.get('status') ?? '재직') as EmployeeStatus;
  // 급여 총액입니다(비었으면 null).
  const payTotal = toInt(formData.get('pay_total'));
  // 열 이름별 값을 돌려줍니다.
  return {
    name: String(formData.get('name') ?? '').trim(), // 성명
    status: STATUSES.includes(status) ? status : '재직', // 상태
    hire_date: textOrNull(formData.get('hire_date')), // 입사일
    resign_date: textOrNull(formData.get('resign_date')), // 퇴사일
    position: textOrNull(formData.get('position')), // 직위
    department: textOrNull(formData.get('department')), // 부서
    work_place: textOrNull(formData.get('work_place')), // 근무장소
    job: textOrNull(formData.get('job')), // 업무내용
    fixed_term: formData.get('fixed_term') === 'on', // 기간제 여부
    contract_end: textOrNull(formData.get('contract_end')), // 계약 만료일
    pay_mode: textOrNull(formData.get('pay_mode')), // 급여운영 방식
    pay_type: textOrNull(formData.get('pay_type')), // 급여제
    pay_total: payTotal || null, // 급여 총액
    phone: textOrNull(formData.get('phone')), // 연락처
    memo: textOrNull(formData.get('memo')), // 메모
  };
}

// 근로자를 직접 등록합니다(입사신고 없이 기존 직원을 명부에 올릴 때).
export async function createEmployee(_prev: EmployeeFormState, formData: FormData): Promise<EmployeeFormState> {
  // 로그인 정보를 가져옵니다.
  const session = await getSession();
  // 로그인하지 않았으면 거절합니다.
  if (!session) return { error: '로그인이 필요합니다.' };
  // 폼 값을 열 값으로 바꿉니다.
  const values = readEmployeeForm(formData);
  // 성명은 필수입니다.
  if (!values.name) return { error: '성명을 입력해 주세요.' };
  // 회원은 자기 회사, 관리자는 폼에서 고른 회사입니다.
  const companyId = session.isAdmin ? toInt(formData.get('company_id')) : session.profile.company_id;
  // 회사가 없으면 거절합니다.
  if (!companyId) return { error: '회원사를 선택해 주세요.' };
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 근로자를 추가하고 새 번호를 받습니다.
  const { data, error } = await supabase.from('employees').insert({ ...values, company_id: companyId }).select('id').single();
  // 실패하면 메시지를 돌려줍니다.
  if (error) return { error: error.message };
  // 목록 캐시를 지웁니다.
  revalidatePath('/employees');
  // 새 근로자 상세 화면으로 이동합니다.
  redirect(`/employees/${data.id}`);
}

// 근로자 정보를 수정합니다.
export async function updateEmployee(id: number, _prev: EmployeeFormState, formData: FormData): Promise<EmployeeFormState> {
  // 폼 값을 열 값으로 바꿉니다.
  const values = readEmployeeForm(formData);
  // 성명은 필수입니다.
  if (!values.name) return { error: '성명을 입력해 주세요.' };
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 해당 근로자를 수정합니다(RLS 로 자기 회사만 성공).
  const { error } = await supabase.from('employees').update(values).eq('id', id);
  // 실패하면 메시지를 돌려줍니다.
  if (error) return { error: error.message };
  // 상세·목록 캐시를 지웁니다.
  revalidatePath(`/employees/${id}`);
  // 저장 완료를 알립니다.
  return { saved: true };
}

// 근로자를 삭제합니다(관리자만, 급여·근태 기록도 함께 삭제).
export async function deleteEmployee(id: number): Promise<void> {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 신고서와의 연결을 먼저 끊을 수 없으므로(열 권한 없음) 연결된 신고가 있으면 DB 가 거절합니다.
  const { error } = await supabase.from('employees').delete().eq('id', id);
  // 실패하면 오류를 던져 화면에 보여 줍니다.
  if (error) throw new Error(`삭제하지 못했습니다(신고서가 연결된 근로자는 삭제할 수 없습니다): ${error.message}`);
  // 목록 캐시를 지웁니다.
  revalidatePath('/employees');
  // 목록으로 이동합니다.
  redirect('/employees');
}
