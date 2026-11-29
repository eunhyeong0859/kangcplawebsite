// 브라우저에서 동작하는 컴포넌트입니다(버튼 동작).
'use client';

// 전환(서버 호출 중 표시) 훅을 가져옵니다.
import { useTransition } from 'react';
// 담당자 변경 서버 액션을 가져옵니다.
import { updateMember } from './actions';

// 담당자 한 명의 승인·권한 버튼입니다.
export function MemberActions({ id, approved, role }: { id: string; approved: boolean; role: 'member' | 'admin' }) {
  // 서버 호출 중 여부입니다.
  const [pending, startTransition] = useTransition();
  // 서버 액션을 실행하는 도우미입니다.
  const run = (changes: Parameters<typeof updateMember>[1]) => startTransition(() => updateMember(id, changes));
  // 버튼들을 그립니다.
  return (
    <div className="row-actions">
      {/* 승인 상태에 따라 승인/승인 취소 버튼을 바꿉니다 */}
      {approved
        ? <button disabled={pending} onClick={() => run({ approved: false })}>승인 취소</button>
        : <button className="primary" disabled={pending} onClick={() => run({ approved: true })}>승인</button>}
      {/* 권한에 따라 관리자 지정/해제 버튼을 바꿉니다 */}
      {role === 'admin'
        ? <button disabled={pending} onClick={() => run({ role: 'member' })}>관리자 해제</button>
        : <button disabled={pending} onClick={() => run({ role: 'admin' })}>관리자 지정</button>}
    </div>
  );
}
