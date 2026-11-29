// 브라우저에서 동작하는 컴포넌트입니다(폼 상태 사용).
'use client';

// 서버 액션 결과 상태 훅을 가져옵니다.
import { useActionState } from 'react';
// 회원사 행 타입을 가져옵니다.
import type { Tables } from '@/lib/supabase/database.types';
// 회원사 등록·수정 서버 액션을 가져옵니다.
import { createCompany, updateCompany, type CompanyFormState } from './actions';

// 회원사 등록·수정 폼입니다. company 가 있으면 수정입니다.
export function CompanyForm({ company }: { company?: Tables<'companies'> }) {
  // 수정이면 번호를 묶은 액션, 아니면 등록 액션입니다.
  const submit = company ? updateCompany.bind(null, company.id) : createCompany;
  // 액션 결과와 제출 중 여부를 관리합니다.
  const [state, action, pending] = useActionState<CompanyFormState, FormData>(submit, {});
  // 폼을 그립니다.
  return (
    <form action={action}>
      <div className="fields">
        <div><label>회원사명 *</label><input name="name" required defaultValue={company?.name ?? ''} /></div>
        <div><label>사업자등록번호</label><input name="biz_no" placeholder="000-00-00000" defaultValue={company?.biz_no ?? ''} /></div>
        <div><label>대표 메일</label><input name="contact_email" type="email" defaultValue={company?.contact_email ?? ''} /></div>
        {company && <div className="wide"><label>관리자 메모</label><textarea name="memo" rows={2} defaultValue={company.memo ?? ''} /></div>}
      </div>
      {state.error && <p className="err">{state.error}</p>}
      {state.saved && <p className="ok">{state.saved}</p>}
      <div className="foot"><button className="primary" disabled={pending}>{company ? '저장' : '등록'}</button></div>
    </form>
  );
}
