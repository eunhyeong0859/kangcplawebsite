// 이 파일의 함수들은 서버에서 실행되는 서버 액션입니다.
'use server';

// 화면 캐시를 새로 고치는 함수를 가져옵니다.
import { revalidatePath } from 'next/cache';
// 서버용 Supabase 연결을 가져옵니다.
import { createClient } from '@/lib/supabase/server';
// 신고 구분 타입을 가져옵니다.
import type { ReportType } from '@/lib/supabase/database.types';
// 신고서 입력값 타입을 가져옵니다.
import type { ReportData } from './types';

// 서버 액션 공통 결과 모양입니다.
export type ActionResult<T = undefined> = { ok: true; value: T } | { ok: false; error: string };

// 신고서를 제출합니다. 주민번호는 DB 함수(submit_report)가 암호화해서 저장합니다.
export async function submitReport(input: { type: ReportType; data: ReportData; employeeId?: number | null }): Promise<ActionResult<number>> {
  // 입사·변경·퇴사 외의 값은 거절합니다.
  if (!['입사', '변경', '퇴사'].includes(input.type)) return { ok: false, error: '신고 구분이 올바르지 않습니다.' };
  // 성명을 꺼냅니다.
  const name = (input.data['성명'] ?? '').trim();
  // 성명은 필수입니다.
  if (!name) return { ok: false, error: '성명을 입력해 주세요.' };
  // 신고 구분별 적용일(입사일·변경일·마지막 근로일)을 꺼냅니다.
  const date = input.data['입사일'] || input.data['변경일'] || input.data['마지막 근로일'] || null;
  // 주민번호는 data 에서 분리해 따로 넘깁니다(DB 함수가 data 에서도 다시 지웁니다).
  const { 주민번호: rrn, ...rest } = input.data;
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // DB 함수를 호출해 신고서를 저장합니다.
  const { data, error } = await supabase.rpc('submit_report', {
    p_type: input.type, // 신고 구분
    p_employee_name: name, // 근로자 성명
    p_effective_date: date, // 적용일
    p_data: rest, // 주민번호를 뺀 입력값
    p_rrn: rrn || null, // 주민번호
    p_employee_id: input.employeeId ?? null, // 연결할 근로자
  });
  // 실패하면 DB 가 준 메시지를 돌려줍니다.
  if (error) return { ok: false, error: error.message };
  // 목록 화면들이 새 신고를 보이도록 캐시를 지웁니다.
  revalidatePath('/', 'layout');
  // 새 신고 번호를 돌려줍니다.
  return { ok: true, value: data };
}

// 관리자가 신고서를 처리완료로 바꿉니다(근로자 명부는 DB 트리거가 자동 반영).
export async function markProcessed(reportId: number): Promise<ActionResult> {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 처리한 관리자를 기록하기 위해 사용자 정보를 가져옵니다.
  const { data: { user } } = await supabase.auth.getUser();
  // 상태·처리시각·처리자를 바꿉니다(RLS 로 관리자만 성공).
  const { error, count } = await supabase
    .from('reports') // 신고서 테이블
    .update({ status: '처리완료', processed_at: new Date().toISOString(), processed_by: user?.id ?? null }, { count: 'exact' }) // 바꿀 값
    .eq('id', reportId); // 대상 신고
  // 실패하면 메시지를 돌려줍니다.
  if (error) return { ok: false, error: error.message };
  // 바뀐 행이 없으면 권한이 없는 것입니다.
  if (!count) return { ok: false, error: '관리자만 처리할 수 있습니다.' };
  // 화면 캐시를 지웁니다.
  revalidatePath('/', 'layout');
  // 성공을 알립니다.
  return { ok: true, value: undefined };
}

// 관리자가 주민번호 원문을 조회합니다(조회할 때마다 열람 기록이 남습니다).
export async function revealRrn(reportIds: number[]): Promise<ActionResult<Record<number, string | null>>> {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 결과를 담을 사전입니다.
  const result: Record<number, string | null> = {};
  // 신고서마다 DB 함수를 호출합니다.
  for (const id of reportIds) {
    // 원문을 요청합니다.
    const { data, error } = await supabase.rpc('get_rrn', { p_report_id: id });
    // 권한이 없거나 오류면 바로 알립니다.
    if (error) return { ok: false, error: error.message };
    // 결과를 저장합니다.
    result[id] = data;
  }
  // 모든 결과를 돌려줍니다.
  return { ok: true, value: result };
}
