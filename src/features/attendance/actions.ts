// 이 파일의 함수들은 서버에서 실행되는 서버 액션입니다.
'use server';

// 화면 캐시를 새로 고치는 함수를 가져옵니다.
import { revalidatePath } from 'next/cache';
// 서버용 Supabase 연결을 가져옵니다.
import { createClient } from '@/lib/supabase/server';
// 근태 구분 타입을 가져옵니다.
import type { AttendanceKind } from '@/lib/supabase/database.types';
// 근태 구분 목록을 가져옵니다.
import { ATTENDANCE_KINDS } from '@/shared/constants';
// 폼 값 변환 함수를 가져옵니다.
import { textOrNull, toInt } from '@/shared/format';

// 근태 입력 폼 결과 상태입니다.
export type AttendanceFormState = { error?: string; saved?: string };

// 근태 기록을 추가합니다. 시작일~종료일을 넣으면 하루씩 여러 건으로 저장합니다(연차 기간 등).
export async function addAttendance(_prev: AttendanceFormState, formData: FormData): Promise<AttendanceFormState> {
  // 근로자 번호입니다.
  const employeeId = toInt(formData.get('employee_id'));
  // 근태 구분입니다.
  const kind = String(formData.get('kind') ?? '') as AttendanceKind;
  // 시작일입니다.
  const from = String(formData.get('from') ?? '');
  // 종료일(비었으면 시작일과 같음)입니다.
  const to = String(formData.get('to') ?? '') || from;
  // 근로자는 필수입니다.
  if (!employeeId) return { error: '근로자를 선택해 주세요.' };
  // 구분이 목록에 있는지 확인합니다.
  if (!ATTENDANCE_KINDS.includes(kind)) return { error: '구분을 선택해 주세요.' };
  // 날짜 형식을 확인합니다.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || to < from) return { error: '날짜를 확인해 주세요.' };
  // 시간 입력값입니다(비었으면 null).
  const hoursRaw = String(formData.get('hours') ?? '').trim();
  // 숫자로 바꿉니다.
  const hours = hoursRaw === '' ? null : Number(hoursRaw);
  // 메모입니다.
  const memo = textOrNull(formData.get('memo'));
  // 저장할 날짜 목록을 만듭니다.
  const dates: string[] = [];
  // 시작일부터 하루씩 더해 갑니다(UTC 기준 계산이라 날짜가 밀리지 않습니다).
  for (let d = new Date(`${from}T00:00:00Z`); d <= new Date(`${to}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) dates.push(d.toISOString().slice(0, 10));
  // 한 번에 너무 많이 넣지 않도록 막습니다.
  if (dates.length > 31) return { error: '한 번에 31일까지 입력할 수 있습니다.' };
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 날짜마다 한 건씩 추가합니다(회사는 DB 트리거가 지정).
  const { error } = await supabase.from('attendance').insert(dates.map((work_date) => ({ employee_id: employeeId, work_date, kind, hours, memo })));
  // 실패하면 메시지를 돌려줍니다.
  if (error) return { error: error.message };
  // 근태 화면 캐시를 지웁니다.
  revalidatePath('/attendance');
  // 완료 메시지를 돌려줍니다.
  return { saved: `${kind} ${dates.length}건을 저장했습니다.` };
}

// 근태 기록 한 건을 삭제합니다.
export async function deleteAttendance(id: number): Promise<void> {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 해당 기록을 지웁니다(RLS 로 자기 회사만).
  await supabase.from('attendance').delete().eq('id', id);
  // 근태 화면 캐시를 지웁니다.
  revalidatePath('/attendance');
}
