// 브라우저에서 동작하는 컴포넌트입니다(버튼 동작).
'use client';

// React 상태·전환 훅을 가져옵니다.
import { useState, useTransition } from 'react';
// 화면을 새로 고치는 라우터 훅을 가져옵니다.
import { useRouter } from 'next/navigation';
// 엑셀 생성·파일명 함수를 가져옵니다.
import { buildXlsx, xlsxFileName } from '@/lib/xlsx/build';
// 다운로드 함수를 가져옵니다.
import { saveFile } from '@/lib/download';
// 처리완료·주민번호 조회 서버 액션을 가져옵니다.
import { markProcessed, revealRrn } from './actions';
// 신고서 한 건 타입을 가져옵니다.
import type { ReportRecord } from './types';

// 신고 상세 화면 아래쪽 버튼들입니다(엑셀 다운로드, 주민번호 보기, 처리완료).
export function ReportActions({ record, isAdmin }: { record: ReportRecord; isAdmin: boolean }) {
  // 라우터(처리 후 화면 새로 고침용)입니다.
  const router = useRouter();
  // 관리자가 확인한 주민번호 원문입니다.
  const [rrn, setRrn] = useState<string | null>(null);
  // 오류 메시지입니다.
  const [error, setError] = useState('');
  // 서버 호출 중 여부입니다.
  const [pending, startTransition] = useTransition();
  // 주민번호가 있는 신고(입사·퇴사)인지 확인합니다.
  const hasRrn = Boolean(record.rrnMasked);

  // 주민번호 원문을 불러옵니다(열람 기록이 남습니다).
  async function loadRrn(): Promise<string | null> {
    // 이미 불러왔으면 그대로 씁니다.
    if (rrn) return rrn;
    // 서버에 요청합니다.
    const res = await revealRrn([record.id]);
    // 실패하면 오류를 보여 줍니다.
    if (!res.ok) { setError(res.error); return null; }
    // 결과를 저장합니다.
    const value = res.value[record.id] ?? null;
    // 화면에 반영합니다.
    setRrn(value);
    // 값을 돌려줍니다.
    return value;
  }

  // 엑셀을 내려받습니다. 관리자는 주민번호 원문을 넣고, 회원은 가린 값이 들어갑니다.
  function download() {
    // 비동기 작업을 시작합니다.
    startTransition(async () => {
      // 관리자이고 주민번호가 있으면 원문을 가져옵니다.
      const full = isAdmin && hasRrn ? await loadRrn() : null;
      // 원문이 있으면 입력값의 주민번호를 바꿔 끼웁니다.
      const data = full ? { ...record.data, 주민번호: full } : record.data;
      // 엑셀을 만들어 내려받습니다.
      saveFile(xlsxFileName([record], record.company), await buildXlsx([{ type: record.type, data }]));
    });
  }

  // 처리완료로 바꿉니다.
  function process() {
    // 비동기 작업을 시작합니다.
    startTransition(async () => {
      // 서버에 요청합니다.
      const res = await markProcessed(record.id);
      // 실패하면 오류를 보여 줍니다.
      if (!res.ok) return setError(res.error);
      // 성공하면 화면을 새로 그립니다.
      router.refresh();
    });
  }

  // 버튼과 결과를 그립니다.
  return (
    <>
      {rrn && <div className="notice">주민번호: <b>{rrn}</b> (열람 기록이 남았습니다)</div>}
      {error && <p className="err">{error}</p>}
      <div className="foot">
        {isAdmin && hasRrn && !rrn && <button type="button" disabled={pending} onClick={() => startTransition(async () => { await loadRrn(); })}>주민번호 보기</button>}
        {isAdmin && <button type="button" disabled={pending} onClick={download}>엑셀 다운로드</button>}
        {isAdmin && record.status !== '처리완료' && <button type="button" className="primary" disabled={pending} onClick={process}>처리완료</button>}
      </div>
    </>
  );
}
