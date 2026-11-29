// 신고 구분 타입을 가져옵니다.
import type { ReportType } from '@/lib/supabase/database.types';
// 신고 구분 목록을 가져옵니다.
import { REPORT_TYPES } from '@/shared/constants';
// 엑셀 열 정의와 행 변환 함수를 가져옵니다.
import { COLUMNS, toRows } from '@/shared/report/columns';
// 신고서 한 건 타입을 가져옵니다.
import type { ReportRecord } from '@/shared/report/types';
// 날짜 문자열 함수를 가져옵니다.
import { yymmdd } from '@/shared/format';
// zip 묶기 함수를 가져옵니다.
import { zip } from './zip';

// 신고 구분별 [시트 파일 경로, 데이터 시작 행]입니다(원본 양식 기준).
const SHEETS: Record<ReportType, [string, number]> = {
  입사: ['xl/worksheets/sheet2.xml', 16], // 입사신고 시트, 16행부터
  변경: ['xl/worksheets/sheet3.xml', 18], // 변경신고 시트, 18행부터
  퇴사: ['xl/worksheets/sheet4.xml', 14], // 퇴사신고 시트, 14행부터
};
// 양식에 준비된 최대 입력 행 수입니다.
export const MAX_ROWS = 20;

// 0부터 시작하는 열 번호를 엑셀 열 문자(A, B, …, AA)로 바꿉니다.
const colName = (index: number): string => {
  // 결과 문자열입니다.
  let s = '';
  // 1부터 세도록 바꿉니다.
  let i = index + 1;
  // 26진법처럼 뒤에서부터 글자를 만듭니다.
  while (i) {
    // 이번 자리의 나머지입니다.
    const m = (i - 1) % 26;
    // 글자를 앞에 붙입니다.
    s = String.fromCharCode(65 + m) + s;
    // 다음 자리로 넘어갑니다.
    i = (i - m - 1) / 26;
  }
  // 완성된 열 문자를 돌려줍니다.
  return s;
};

// XML 에 넣을 문자열의 특수문자와 제어문자를 정리합니다.
const xmlEscape = (v: string): string =>
  // &, <, >, " 를 XML 엔티티로 바꾸고 허용되지 않는 제어문자를 지웁니다.
  v.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

// 시트 XML 의 특정 셀(ref, 예: B16)에 값을 써 넣습니다. 원래 셀 서식(s=)은 유지합니다.
function setCell(xml: string, ref: string, value: string | number, isNumber: boolean): string {
  // 해당 셀을 찾는 정규식입니다(빈 셀 <c .../> 와 값 있는 셀 모두).
  const re = new RegExp(`<c r="${ref}"([^>]*?)(/>|>[\\s\\S]*?</c>)`);
  // 셀을 찾습니다.
  const m = xml.match(re);
  // 원래 셀의 서식 속성(s="번호")을 꺼냅니다.
  const style = (m && (m[1].match(/ s="\d+"/) || [''])[0]) || '';
  // 숫자면 <v>, 글자면 인라인 문자열로 셀을 만듭니다.
  const cell = isNumber
    ? `<c r="${ref}"${style}><v>${value}</v></c>` // 숫자 셀
    : `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${xmlEscape(String(value))}</t></is></c>`; // 글자 셀
  // 셀이 양식에 있을 때만 바꿉니다(없으면 그대로 둡니다).
  return m ? xml.replace(re, cell) : xml;
}

// base64 문자열을 바이트 배열로 바꿉니다.
const fromBase64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

// 신고서 목록을 원본 양식에 채운 xlsx 파일(Blob)로 만듭니다. 브라우저에서만 호출합니다.
export async function buildXlsx(records: Pick<ReportRecord, 'type' | 'data'>[]): Promise<Blob> {
  // 190KB 크기의 양식 데이터는 필요할 때만 불러옵니다(첫 화면 로딩을 가볍게).
  const { XLSX_TEMPLATE } = await import('./template-data');
  // XML 바이트를 문자열로 바꾸는 도구입니다.
  const dec = new TextDecoder();
  // 문자열을 XML 바이트로 바꾸는 도구입니다.
  const enc = new TextEncoder();
  // 양식의 내부 파일들을 [경로, 바이트] 목록으로 풉니다.
  const files: [string, Uint8Array][] = Object.entries(XLSX_TEMPLATE).map(([name, b64]) => [name, fromBase64(b64)]);
  // 입사·변경·퇴사 시트를 차례로 채웁니다.
  for (const type of REPORT_TYPES) {
    // 이 구분의 신고만 고릅니다.
    const list = records.filter((r) => r.type === type);
    // 없으면 이 시트는 건너뜁니다.
    if (!list.length) continue;
    // 시트 경로와 시작 행입니다.
    const [path, start] = SHEETS[type];
    // 해당 시트 파일을 찾습니다.
    const file = files.find((f) => f[0] === path);
    // 양식에 시트가 없으면 건너뜁니다.
    if (!file) continue;
    // 시트 XML 문자열입니다.
    let xml = dec.decode(file[1]);
    // 행 데이터를 최대 20건까지 셀에 씁니다.
    toRows(type, list).slice(0, MAX_ROWS).forEach((row, i) =>
      // 행의 각 열 값을 처리합니다.
      row.forEach((value, c) => {
        // 이 열의 항목 이름입니다.
        const key = COLUMNS[type][c];
        // 빈 열·순번(양식에 이미 있음)·빈 값은 건너뜁니다.
        if (!key || key === '순번' || value === '' || value == null) return;
        // 주민번호는 숫자처럼 보여도 글자로, 그 밖의 숫자는 숫자 셀로 씁니다.
        const isNumber = key !== '주민번호' && /^\d{1,15}$/.test(String(value));
        // 셀에 값을 씁니다.
        xml = setCell(xml, colName(c) + (start + i), isNumber ? Number(value) : value, isNumber);
      }),
    );
    // 바뀐 XML 을 다시 바이트로 저장합니다.
    file[1] = enc.encode(xml);
  }
  // 모든 파일을 zip 으로 묶어 돌려줍니다.
  return zip(files);
}

// '송부일(YYMMDD)-노무관리신고서(입사1,퇴사1)-회사명.xlsx' 형식의 파일명을 만듭니다.
export function xlsxFileName(records: Pick<ReportRecord, 'type'>[], company: string): string {
  // 구분별 건수를 '입사1,퇴사1' 처럼 만듭니다.
  const counts = REPORT_TYPES
    // 각 구분의 건수를 셉니다.
    .map((t) => [t, records.filter((r) => r.type === t).length] as const)
    // 0건은 뺍니다.
    .filter(([, n]) => n > 0)
    // '입사1' 형식으로 바꿉니다.
    .map(([t, n]) => `${t}${n}`)
    // 쉼표로 잇습니다.
    .join(',');
  // 파일명에 쓸 수 없는 문자를 _ 로 바꾼 회사명입니다.
  const safeCompany = company.replace(/[\\/:*?"<>|]/g, '_');
  // 완성된 파일명을 돌려줍니다.
  return `${yymmdd()}-노무관리신고서(${counts})-${safeCompany}.xlsx`;
}
