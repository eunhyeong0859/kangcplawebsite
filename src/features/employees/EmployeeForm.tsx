// 브라우저에서 동작하는 컴포넌트입니다(폼 상태 사용).
'use client';

// 서버 액션 결과 상태 훅을 가져옵니다.
import { useActionState } from 'react';
// 근로자 행 타입을 가져옵니다.
import type { Tables } from '@/lib/supabase/database.types';
// 급여 선택지 상수를 가져옵니다.
import { PAY_MODES, PAY_TYPES } from '@/shared/constants';
// 근로자 등록·수정 서버 액션을 가져옵니다.
import { createEmployee, updateEmployee, type EmployeeFormState } from './actions';

// 근로자 등록·수정 폼입니다. employee 가 있으면 수정, 없으면 신규 등록입니다.
export function EmployeeForm({ employee, companies }: { employee?: Tables<'employees'>; companies?: { id: number; name: string }[] }) {
  // 수정이면 근로자 번호를 미리 묶은 액션, 아니면 등록 액션을 씁니다.
  const submit = employee ? updateEmployee.bind(null, employee.id) : createEmployee;
  // 액션 결과와 제출 중 여부를 관리합니다.
  const [state, action, pending] = useActionState<EmployeeFormState, FormData>(submit, {});
  // 기존 값(없으면 빈 값)을 꺼내는 도우미입니다.
  const v = (k: keyof Tables<'employees'>) => (employee?.[k] ?? '') as string;
  // 폼을 그립니다.
  return (
    <form action={action}>
      <div className="fields">
        {/* 관리자일 때만 회원사 선택 칸을 보여 줍니다 */}
        {companies && (
          <div className="wide">
            <label>회원사 *</label>
            <select name="company_id" required defaultValue="">
              <option value="">선택해 주세요</option>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
        <div><label>성명 *</label><input name="name" required defaultValue={v('name')} /></div>
        <div>
          <label>상태</label>
          <select name="status" defaultValue={v('status') || '재직'}>
            {['입사대기', '재직', '퇴사예정', '퇴사'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div><label>입사일</label><input name="hire_date" type="date" defaultValue={v('hire_date')} /></div>
        <div><label>퇴사일</label><input name="resign_date" type="date" defaultValue={v('resign_date')} /></div>
        <div><label>직위</label><input name="position" defaultValue={v('position')} /></div>
        <div><label>부서</label><input name="department" defaultValue={v('department')} /></div>
        <div><label>근무장소</label><input name="work_place" defaultValue={v('work_place')} /></div>
        <div><label>업무내용</label><input name="job" defaultValue={v('job')} /></div>
        <div><label className="agree"><input type="checkbox" name="fixed_term" defaultChecked={employee?.fixed_term} /> 기간제 근로자</label></div>
        <div><label>계약 만료일</label><input name="contract_end" type="date" defaultValue={v('contract_end')} /></div>
        <div>
          <label>급여운영 방식</label>
          <select name="pay_mode" defaultValue={v('pay_mode')}>
            <option value="">선택 안 함</option>
            {PAY_MODES.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label>급여제</label>
          <select name="pay_type" defaultValue={v('pay_type')}>
            <option value="">선택 안 함</option>
            {PAY_TYPES.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div><label>급여 총액</label><input name="pay_total" type="number" min={0} defaultValue={employee?.pay_total ?? ''} /></div>
        <div><label>연락처</label><input name="phone" type="tel" defaultValue={v('phone')} /></div>
        <div className="wide"><label>메모</label><textarea name="memo" rows={2} defaultValue={v('memo')} /></div>
      </div>
      {state.error && <p className="err">{state.error}</p>}
      {state.saved && <p className="ok">저장했습니다.</p>}
      <div className="foot"><button className="primary" disabled={pending}>{pending ? '저장 중…' : employee ? '수정 저장' : '근로자 등록'}</button></div>
    </form>
  );
}
