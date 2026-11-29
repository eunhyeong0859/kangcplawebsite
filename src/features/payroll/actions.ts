// 이 파일의 함수들은 서버에서 실행되는 서버 액션입니다.
'use server';

// 화면 캐시를 새로 고치는 함수를 가져옵니다.
import { revalidatePath } from 'next/cache';
// 서버용 Supabase 연결을 가져옵니다.
import { createClient } from '@/lib/supabase/server';
// 폼 값 변환 함수를 가져옵니다.
import { textOrNull, toInt } from '@/shared/format';

// 급여 입력 폼 결과 상태입니다.
export type PayrollFormState = { error?: string; saved?: string };

// 급여를 저장합니다. 같은 근로자·같은 달 기록이 있으면 덮어씁니다.
export async function savePayroll(_prev: PayrollFormState, formData: FormData): Promise<PayrollFormState> {
  // 근로자 번호입니다.
  const employeeId = toInt(formData.get('employee_id'));
  // 귀속월(YYYY-MM)입니다.
  const month = String(formData.get('pay_month') ?? '');
  // 근로자는 필수입니다.
  if (!employeeId) return { error: '근로자를 선택해 주세요.' };
  // 월 형식을 확인합니다.
  if (!/^\d{4}-\d{2}$/.test(month)) return { error: '귀속월을 선택해 주세요.' };
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 근로자+귀속월 기준으로 추가 또는 덮어쓰기를 합니다(회사는 DB 트리거가 지정).
  const { error } = await supabase.from('payroll').upsert(
    {
      employee_id: employeeId, // 근로자
      pay_month: `${month}-01`, // 귀속월은 1일로 저장
      base_pay: toInt(formData.get('base_pay')), // 기본급
      overtime_pay: toInt(formData.get('overtime_pay')), // 연장·야간·휴일수당
      other_pay: toInt(formData.get('other_pay')), // 기타 수당
      deductions: toInt(formData.get('deductions')), // 공제 합계
      paid_on: textOrNull(formData.get('paid_on')), // 지급일
      memo: textOrNull(formData.get('memo')), // 메모
    },
    // 중복 기준 열입니다.
    { onConflict: 'employee_id,pay_month' },
  );
  // 실패하면 메시지를 돌려줍니다.
  if (error) return { error: error.message };
  // 급여 화면 캐시를 지웁니다.
  revalidatePath('/payroll');
  // 저장 완료 메시지를 돌려줍니다.
  return { saved: `${month} 급여를 저장했습니다.` };
}

// 급여 기록 한 건을 삭제합니다.
export async function deletePayroll(id: number): Promise<void> {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 해당 기록을 지웁니다(RLS 로 자기 회사만).
  await supabase.from('payroll').delete().eq('id', id);
  // 급여 화면 캐시를 지웁니다.
  revalidatePath('/payroll');
}
