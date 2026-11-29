// 브라우저에서 동작하는 컴포넌트입니다(복사·다운로드).
'use client';

// React 상태·전환 훅을 가져옵니다.
import { useState, useTransition } from 'react';
// 신고 구분 타입을 가져옵니다.
import type { ReportType } from '@/lib/supabase/database.types';
// 신고 구분 목록을 가져옵니다.
import { REPORT_TYPES } from '@/shared/constants';
// 엑셀 열 정의와 행 변환 함수를 가져옵니다.
import { COLUMNS, toRows } from '@/shared/report/columns';
// 주민번호 원문 조회 서버 액션을 가져옵니다.
import { revealRrn } from '@/shared/report/actions';
// 신고서 한 건 타입을 가져옵니다.
import type { ReportRecord } from '@/shared/report/types';
// 엑셀 생성 함수들을 가져옵니다.
import { buildXlsx, MAX_ROWS, xlsxFileName } from '@/lib/xlsx/build';
// 다운로드 함수를 가져옵니다.
import { saveFile } from '@/lib/download';

// 선택한 회원사의 신고서를 원본 양식 엑셀로 내려받거나, 엑셀 붙여넣기용으로 복사하는 패널입니다.
export function ExportPanel({ reports, company }: { reports: ReportRecord[]; company: string }) {
  // 미리보기할 신고 구분입니다.
  const [type, setType] = useState<ReportType>('입사');
  // 안내 메시지입니다.
  const [message, setMessage] = useState('');
  // 서버 호출 중 여부입니다.
  const [pending, startTransition] = useTransition();
  // 미리보기 행 목록입니다.
  const rows = toRows(type, reports);

  // 주민번호가 있는 신고서는 원문으로 바꿔 끼운 목록을 만듭니다(관리자 열람 기록이 남음).
  async function withFullRrn(list: ReportRecord[]): Promise<ReportRecord[] | null> {
    // 주민번호가 있는 신고서 번호들입니다.
    const ids = list.filter((r) => r.rrnMasked).map((r) => r.id);
    // 없으면 그대로 돌려줍니다.
    if (!ids.length) return list;
    // 서버에 원문을 요청합니다.
    const res = await revealRrn(ids);
    // 실패하면 메시지를 보여 주고 멈춥니다.
    if (!res.ok) { setMessage(res.error); return null; }
    // 원문으로 바꿔 끼운 새 목록을 돌려줍니다.
    return list.map((r) => (res.value[r.id] ? { ...r, data: { ...r.data, 주민번호: res.value[r.id] as string } } : r));
  }

  // 원본 양식 엑셀을 내려받습니다(구분별 최대 20건).
  function download() {
    // 비동기 작업을 시작합니다.
    startTransition(async () => {
      // 신고서가 없으면 알립니다.
      if (!reports.length) return setMessage('신고내역이 없습니다.');
      // 주민번호 원문을 채웁니다.
      const full = await withFullRrn(reports);
      // 실패했으면 멈춥니다.
      if (!full) return;
      // 엑셀을 만들어 내려받습니다.
      saveFile(xlsxFileName(full, company), await buildXlsx(full));
      // 20건 초과 구분이 있으면 안내합니다.
      const over = REPORT_TYPES.filter((t) => full.filter((r) => r.type === t).length > MAX_ROWS);
      // 안내 메시지를 정합니다.
      setMessage(over.length ? `${over.join('·')}신고는 양식 칸이 ${MAX_ROWS}행이라 앞의 ${MAX_ROWS}건만 들어갔습니다. 기간을 나눠 받아 주세요.` : '엑셀을 내려받았습니다.');
    });
  }

  // 현재 구분의 행을 탭으로 구분한 텍스트로 복사합니다(엑셀 회사현황 첫 행에 붙여넣기용).
  function copy() {
    // 비동기 작업을 시작합니다.
    startTransition(async () => {
      // 주민번호 원문을 채웁니다.
      const full = await withFullRrn(reports.filter((r) => r.type === type));
      // 실패했으면 멈춥니다.
      if (!full) return;
      // 행마다 셀을 탭으로, 행은 줄바꿈으로 잇습니다.
      const text = toRows(type, full)
        // 각 행을 처리합니다.
        .map((row) => row.map((v) => {
          // 셀 안의 탭·줄바꿈은 공백으로 바꿉니다.
          const s = String(v).replace(/[\t\r\n]/g, ' ');
          // =,+,@,- 로 시작하면 엑셀 수식으로 해석되지 않게 앞에 ' 를 붙입니다.
          return /^[=+@-]/.test(s) ? `'${s}` : s;
        }).join('\t'))
        // 줄바꿈으로 잇습니다.
        .join('\n');
      // 클립보드 복사를 시도합니다.
      try {
        // 클립보드에 씁니다.
        await navigator.clipboard.writeText(text);
        // 완료 메시지를 보여 줍니다.
        setMessage(`${type}신고 ${full.length}건을 복사했습니다.`);
      } catch {
        // 실패하면 안내합니다.
        setMessage('클립보드 복사가 막혀 있습니다. 엑셀 받기를 이용해 주세요.');
      }
    });
  }

  // 패널을 그립니다.
  return (
    <>
      <div className="toolbar">
        <select value={type} onChange={(e) => setType(e.target.value as ReportType)} aria-label="신고 구분">
          {REPORT_TYPES.map((t) => <option key={t} value={t}>{t}신고 ({reports.filter((r) => r.type === t).length}건)</option>)}
        </select>
        <button type="button" disabled={pending} onClick={copy}>엑셀 붙여넣기용 복사</button>
        <button type="button" className="primary" disabled={pending} onClick={download}>양식 엑셀 받기</button>
      </div>
      <div className="notice">[양식 엑셀 받기]는 이 회원사의 입사·변경·퇴사 신고를 원본 양식에 채운 파일로 내려받습니다(구분별 최대 {MAX_ROWS}건). 주민번호 원문이 들어가며 열람 기록이 남습니다.</div>
      {message && <p className="ok">{message}</p>}
      <div className="scroll">
        <table>
          <thead><tr>{COLUMNS[type].map((k, i) => <th key={i}>{k}</th>)}</tr></thead>
          <tbody>
            {rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>)}
            {rows.length === 0 && <tr><td colSpan={COLUMNS[type].length}>해당 신고가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
