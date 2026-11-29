// 브라우저에서 동작하는 컴포넌트입니다(입력에 따라 항목을 보이고 숨김).
'use client';

// React 상태·전환 훅을 가져옵니다.
import { useState, useTransition } from 'react';
// 페이지 이동 링크 컴포넌트를 가져옵니다.
import Link from 'next/link';
// 신고 구분 타입을 가져옵니다.
import type { ReportType } from '@/lib/supabase/database.types';
// 선택지 상수를 가져옵니다.
import { NOTES, PAY_MODES, PAY_PARTS, PAY_TYPES, RESIGN_REASONS } from '@/shared/constants';
// 신고 제출 서버 액션을 가져옵니다.
import { submitReport } from './actions';
// 제출 완료 안내 패널을 가져옵니다.
import { SubmittedPanel } from './SubmittedPanel';
// 입력값 타입을 가져옵니다.
import type { ReportData } from './types';

// 입력칸 하나의 설정입니다.
type FieldProps = {
  name: string; // 항목 이름(엑셀 열 이름과 같음)
  type?: 'text' | 'date' | 'number' | 'select' | 'textarea'; // 입력 종류
  options?: readonly (string | number)[]; // 선택지(select 일 때)
  required?: boolean; // 필수 여부
  wide?: boolean; // 두 칸 너비 사용 여부
  disabled?: boolean; // 비활성(제출에서 제외) 여부
  value?: string; // 제어 값(성명처럼 자동으로 채울 때)
  onChange?: (v: string) => void; // 값 변경 시 알림
};

// 라벨이 붙은 입력칸 하나를 그립니다.
function Field({ name, type = 'text', options = [], required, wide, disabled, value, onChange }: FieldProps) {
  // 값을 바깥에서 제어할 때 쓰는 속성입니다.
  const controlled = value !== undefined ? { value, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => onChange?.(e.target.value) } : onChange ? { onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => onChange(e.target.value) } : {};
  // 입력 종류별로 다른 요소를 그립니다.
  return (
    <div className={wide ? 'wide' : ''}>
      <label>{name}{required ? ' *' : ''}</label>
      {/* 선택 상자 / 여러 줄 입력 / 한 줄 입력 중 하나를 그립니다 */}
      {type === 'select' ? (
        <select name={name} required={required} disabled={disabled} defaultValue={value === undefined ? '' : undefined} {...controlled}>
          <option value="">선택해 주세요</option>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : type === 'textarea' ? (
        <textarea name={name} rows={3} required={required} disabled={disabled} {...controlled} />
      ) : (
        <input
          name={name}
          type={type}
          required={required}
          disabled={disabled}
          min={type === 'number' ? 0 : undefined}
          step={type === 'number' ? 1 : undefined}
          placeholder={name === '주민번호' ? '000000-0000000' : undefined}
          pattern={name === '주민번호' ? '\\d{6}-?\\d{7}' : undefined}
          {...controlled}
        />
      )}
    </div>
  );
}

// 제목이 있는 입력 묶음 상자입니다.
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  // 상자를 그립니다.
  return <section className="panel"><h2>{title}</h2>{children}</section>;
}

// 급여 정보 입력 묶음입니다(입사·변경 공통). disabled 면 통째로 제출에서 빠집니다.
function PayFields({ disabled = false }: { disabled?: boolean }) {
  // 선택한 급여운영 방식입니다(안내 문구용).
  const [mode, setMode] = useState('');
  // 선택한 급여제입니다(월급제일 때만 구성 항목 입력).
  const [payType, setPayType] = useState('');
  // 입력칸들을 그립니다.
  return (
    <div className="fields">
      <Field name="급여운영 방식" type="select" options={PAY_MODES} required disabled={disabled} onChange={setMode} />
      <Field name="급여제" type="select" options={PAY_TYPES} required disabled={disabled} onChange={setPayType} />
      <Field name="급여 총액" type="number" required wide disabled={disabled} />
      <div className="wide muted">{mode ? (mode === PAY_MODES[0] ? '공제 전 계약금액을 입력하세요.' : '약정한 금액을 입력하세요.') : ''}</div>
      {/* 월급제일 때만 월급 구성 항목 칸을 보여 줍니다 */}
      {payType === '월급제' && !disabled && (
        <div className="wide"><div className="fields">{PAY_PARTS.map((n) => <Field key={n} name={n} type="number" />)}</div></div>
      )}
    </div>
  );
}

// 근로자 선택 상자에 쓰는 근로자 정보입니다.
export type EmployeeOption = { id: number; name: string; rrnMasked: string | null };

// 신고서 작성 폼의 속성입니다.
type ReportFormProps = {
  type: ReportType; // 신고 구분
  companyName: string; // 회원사명(엑셀 파일명·메일 제목용)
  submitter: { name: string; email: string; phone: string | null }; // 제출 담당자
  employees?: EmployeeOption[]; // 선택할 수 있는 근로자 목록(변경·퇴사)
  initialEmployeeId?: number | null; // 처음 선택해 둘 근로자
  listHref: string; // 취소·완료 후 돌아갈 목록 주소
};

// 입사·변경·퇴사 신고서 작성 폼입니다. 제출하면 DB 저장 → 엑셀 다운로드 → 메일 앱 열기 순서로 진행합니다.
export function ReportForm({ type, companyName, submitter, employees = [], initialEmployeeId = null, listHref }: ReportFormProps) {
  // 선택한 근로자 번호입니다.
  const [employeeId, setEmployeeId] = useState<number | null>(initialEmployeeId);
  // 성명 입력값입니다(근로자를 고르면 자동으로 채움).
  const [name, setName] = useState(() => employees.find((e) => e.id === initialEmployeeId)?.name ?? '');
  // 기간제 여부(○ 이면 계약 만료일 입력)입니다.
  const [fixedTerm, setFixedTerm] = useState('');
  // 변경신고에서 고른 변경 항목들입니다.
  const [changes, setChanges] = useState({ contract: false, salary: false, other: false });
  // 오류 메시지입니다.
  const [error, setError] = useState('');
  // 제출 중 여부와 전환 함수입니다.
  const [pending, startTransition] = useTransition();
  // 제출 완료 후 신고 번호입니다.
  const [done, setDone] = useState<{ reportId: number } | null>(null);

  // 근로자 선택이 바뀌면 번호와 성명을 함께 바꿉니다.
  function pickEmployee(value: string) {
    // 고른 근로자를 찾습니다.
    const emp = employees.find((e) => String(e.id) === value);
    // 번호를 저장합니다(직접 입력이면 null).
    setEmployeeId(emp ? emp.id : null);
    // 성명을 채웁니다.
    if (emp) setName(emp.name);
  }

  // 폼 제출 시 실행합니다.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    // 브라우저 기본 제출(새로고침)을 막습니다.
    e.preventDefault();
    // 변경신고는 변경 항목을 하나 이상 골라야 합니다.
    if (type === '변경' && !changes.contract && !changes.salary && !changes.other) {
      // 오류를 보여 주고 멈춥니다.
      setError('변경 항목을 하나 이상 선택하세요.');
      // 더 진행하지 않습니다.
      return;
    }
    // 입력값을 '항목: 값' 사전으로 모읍니다(비활성 칸은 자동 제외).
    const data = Object.fromEntries(
      // FormData 의 각 항목을 문자열로 바꿉니다.
      [...new FormData(e.currentTarget).entries()].filter(([k]) => k !== '근로자 선택').map(([k, v]) => [k, String(v).trim()]),
    ) as ReportData;
    // 오류 메시지를 지웁니다.
    setError('');
    // 서버 호출 동안 버튼을 잠급니다.
    startTransition(async () => {
      // 서버에 제출합니다.
      const res = await submitReport({ type, data, employeeId });
      // 실패하면 오류를 보여 줍니다.
      if (!res.ok) return setError(res.error);
      // 완료 화면으로 바꿉니다(엑셀은 관리자 화면에서만 내려받습니다).
      setDone({ reportId: res.value });
    });
  }

  // 제출이 끝났으면 메일 송부 안내를 보여 줍니다.
  if (done) return <SubmittedPanel reportId={done.reportId} listHref={listHref} />;

  // 근로자 선택 상자입니다(변경·퇴사에서 근로자 명부가 있을 때).
  const employeePicker = employees.length > 0 && (
    <div className="wide">
      <label>근로자 선택</label>
      <select name="근로자 선택" value={employeeId ?? ''} onChange={(e) => pickEmployee(e.target.value)}>
        <option value="">직접 입력</option>
        {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}{emp.rrnMasked ? ` (${emp.rrnMasked.slice(0, 6)})` : ''}</option>)}
      </select>
    </div>
  );

  // 신고 구분별 입력 항목을 그립니다.
  return (
    <>
      <h1>{type === '변경' ? '근로조건 변경' : type}신고서 작성</h1>
      <p>필수 항목(*)을 입력해 주세요.</p>
      <form onSubmit={onSubmit}>
        {/* 입사신고 입력 항목입니다 */}
        {type === '입사' && (
          <>
            <Section title="01. 근로자 기본정보">
              <div className="fields">
                <Field name="성명" required />
                <Field name="주민번호" required />
                <Field name="주소" required wide />
                <Field name="입사일" type="date" required />
              </div>
            </Section>
            <Section title="02. 근로계약 정보">
              <div className="fields">
                <Field name="기간제 여부" type="select" options={['○', 'Ⅹ']} required onChange={setFixedTerm} />
                {fixedTerm === '○' ? <Field name="계약 만료일" type="date" required /> : <div />}
                {['직위', '부서', '근무장소', '업무내용'].map((n) => <Field key={n} name={n} />)}
              </div>
            </Section>
            <Section title="03. 급여 정보"><PayFields /></Section>
            <Section title="04. 근로형태 및 기타사항">
              <Field name="유형" type="select" options={Array.from({ length: 20 }, (_, i) => i + 1)} />
              <details>
                <summary>비고 항목 추가</summary>
                <div className="fields">{NOTES.map((n) => <Field key={n} name={n} />)}</div>
              </details>
            </Section>
          </>
        )}
        {/* 근로조건 변경신고 입력 항목입니다 */}
        {type === '변경' && (
          <>
            <Section title="01. 변경 대상">
              <div className="fields">
                {employeePicker}
                <Field name="성명" required value={name} onChange={setName} />
                <Field name="변경일" type="date" required />
              </div>
            </Section>
            <Section title="02. 변경 항목 선택">
              <div className="checks">
                {/* 변경 항목 체크박스 3개를 그립니다 */}
                {([['contract', '계약 만료일'], ['salary', '급여 조건'], ['other', '급여 외 근로조건']] as const).map(([id, label]) => (
                  <label key={id}>
                    <input type="checkbox" checked={changes[id]} onChange={(e) => setChanges({ ...changes, [id]: e.target.checked })} /> {label}
                  </label>
                ))}
              </div>
              {/* 고른 변경 항목의 입력 칸만 보여 줍니다 */}
              {changes.contract && <Field name="변경된 계약 만료일" type="date" required />}
              {changes.salary && <PayFields />}
              {changes.other && <Field name="급여 외 근로조건 변경 내용" type="textarea" required />}
            </Section>
            <Section title="03. 기타 전달사항"><Field name="비고" type="textarea" /></Section>
          </>
        )}
        {/* 퇴사신고 입력 항목입니다 */}
        {type === '퇴사' && (
          <>
            <Section title="01. 퇴사 근로자 정보">
              <div className="fields">
                {employeePicker}
                <Field name="성명" required value={name} onChange={setName} />
                <Field name="주민번호" required />
              </div>
            </Section>
            <Section title="02. 퇴사 정보">
              <div className="fields">
                <Field name="퇴사사유" type="select" options={RESIGN_REASONS} required />
                <Field name="마지막 근로일" type="date" required />
                <Field name="비고" type="textarea" wide />
              </div>
            </Section>
          </>
        )}
        <div className="notice">
          제출하면 신고서가 접수되며, 관리자가 확인 후 처리합니다.
        </div>
        {error && <p className="err">{error}</p>}
        <div className="foot">
          <Link className="btn" href={listHref}>취소</Link>
          <button className="primary" disabled={pending}>{pending ? '제출 중…' : '작성 완료 및 제출'}</button>
        </div>
      </form>
    </>
  );
}
