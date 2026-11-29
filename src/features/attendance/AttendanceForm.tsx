// 브라우저에서 동작하는 컴포넌트입니다(폼 상태 사용).
'use client';

// 서버 액션 결과 상태 훅을 가져옵니다.
import { useActionState } from 'react';
// 근태 구분 목록을 가져옵니다.
import { ATTENDANCE_KINDS } from '@/shared/constants';
// 근태 추가 서버 액션을 가져옵니다.
import { addAttendance, type AttendanceFormState } from './actions';

// 근태 입력 폼입니다.
export function AttendanceForm({ employees }: { employees: { id: number; name: string; company?: string }[] }) {
  // 액션 결과와 제출 중 여부를 관리합니다.
  const [state, action, pending] = useActionState<AttendanceFormState, FormData>(addAttendance, {});
  // 폼을 그립니다.
  return (
    <form action={action}>
      <div className="fields">
        <div>
          <label>근로자 *</label>
          <select name="employee_id" required defaultValue="">
            <option value="">선택해 주세요</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name}{e.company ? ` (${e.company})` : ''}</option>)}
          </select>
        </div>
        <div>
          <label>구분 *</label>
          <select name="kind" required defaultValue="">
            <option value="">선택해 주세요</option>
            {ATTENDANCE_KINDS.map((k) => <option key={k}>{k}</option>)}
          </select>
        </div>
        <div><label>시작일 *</label><input name="from" type="date" required /></div>
        <div><label>종료일 (하루면 비워 두세요)</label><input name="to" type="date" /></div>
        <div><label>시간</label><input name="hours" type="number" min={0} max={24} step={0.5} placeholder="예: 8, 4(반차)" /></div>
        <div><label>메모</label><input name="memo" /></div>
      </div>
      {state.error && <p className="err">{state.error}</p>}
      {state.saved && <p className="ok">{state.saved}</p>}
      <div className="foot"><button className="primary" disabled={pending}>{pending ? '저장 중…' : '근태 저장'}</button></div>
    </form>
  );
}
