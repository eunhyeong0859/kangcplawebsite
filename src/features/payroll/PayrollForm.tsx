// 브라우저에서 동작하는 컴포넌트입니다(폼 상태 사용).
'use client';

// 서버 액션 결과 상태 훅과 상태 훅을 가져옵니다.
import { useActionState, useState } from 'react';
// 급여 저장 서버 액션을 가져옵니다.
import { savePayroll, type PayrollFormState } from './actions';

// 급여 입력 폼입니다. 입력하는 동안 실지급액을 바로 계산해 보여 줍니다.
export function PayrollForm({ employees, month }: { employees: { id: number; name: string; company?: string }[]; month: string }) {
  // 액션 결과와 제출 중 여부를 관리합니다.
  const [state, action, pending] = useActionState<PayrollFormState, FormData>(savePayroll, {});
  // 금액 입력값들입니다(실지급액 미리보기용).
  const [amounts, setAmounts] = useState({ base_pay: 0, overtime_pay: 0, other_pay: 0, deductions: 0 });
  // 금액 칸이 바뀌면 숫자로 저장합니다.
  const onAmount = (k: keyof typeof amounts) => (e: React.ChangeEvent<HTMLInputElement>) => setAmounts({ ...amounts, [k]: Number(e.target.value) || 0 });
  // 실지급액 = 기본급 + 수당 + 기타 - 공제 입니다.
  const net = amounts.base_pay + amounts.overtime_pay + amounts.other_pay - amounts.deductions;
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
        <div><label>귀속월 *</label><input name="pay_month" type="month" required defaultValue={month} /></div>
        <div><label>기본급</label><input name="base_pay" type="number" min={0} onChange={onAmount('base_pay')} /></div>
        <div><label>연장·야간·휴일수당</label><input name="overtime_pay" type="number" min={0} onChange={onAmount('overtime_pay')} /></div>
        <div><label>기타 수당(식대 등)</label><input name="other_pay" type="number" min={0} onChange={onAmount('other_pay')} /></div>
        <div><label>공제 합계(4대보험·세금)</label><input name="deductions" type="number" min={0} onChange={onAmount('deductions')} /></div>
        <div><label>지급일</label><input name="paid_on" type="date" /></div>
        <div><label>메모</label><input name="memo" /></div>
      </div>
      <p>실지급액 미리보기: <b>{net.toLocaleString('ko-KR')}원</b> <span className="muted">(같은 근로자·같은 달을 다시 저장하면 덮어씁니다)</span></p>
      {state.error && <p className="err">{state.error}</p>}
      {state.saved && <p className="ok">{state.saved}</p>}
      <div className="foot"><button className="primary" disabled={pending}>{pending ? '저장 중…' : '급여 저장'}</button></div>
    </form>
  );
}
