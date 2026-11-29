// 신고서 제출 후 담당자에게 보낼 메일을 만드는 모듈입니다.
// '제출 시 담당자 메일로 송부하기' 기능과 같은 방식(mailto + 엑셀 직접 첨부)을 그대로 옮겼습니다.
// 나중에 서버 자동 발송으로 바꿀 때는 이 파일의 openMail 만 서버 API 호출로 바꾸면 됩니다.

// 신고서 한 건 타입을 가져옵니다.
import type { ReportRecord } from './types';

// 메일을 받을 담당자 주소입니다(.env 의 NEXT_PUBLIC_REPORT_MAIL_TO, 없으면 기본 주소).
export const MAIL_TO = process.env.NEXT_PUBLIC_REPORT_MAIL_TO || 'eunhyeong99@naver.com';

// 작성된 메일 한 통의 모양입니다.
export type ComposedMail = {
  to: string; // 받는 사람
  subject: string; // 제목
  body: string; // 본문
  href: string; // 메일 앱을 여는 mailto 주소
  fileName: string; // 첨부할 엑셀 파일명
};

// 신고서와 엑셀 파일명으로 메일 제목·본문을 만듭니다.
export function composeMail(record: Pick<ReportRecord, 'type' | 'company' | 'data' | 'submitter'>, fileName: string): ComposedMail {
  // 제목: [입사신고] 회사명 - 성명
  const subject = `[${record.type}신고] ${record.company} - ${record.data['성명'] ?? ''}`;
  // 제출 담당자 표기입니다.
  const by = record.submitter ? `${record.submitter.name} (${record.submitter.email}, ${record.submitter.phone ?? ''})` : '';
  // 본문 줄 목록을 만듭니다.
  const lines = [
    `회원사: ${record.company}`, // 회원사
    `신고구분: ${record.type}신고`, // 신고 구분
    `담당자: ${by}`, // 제출 담당자
    `제출일시: ${new Date().toLocaleString('ko-KR')}`, // 제출 시각
    `첨부파일: ${fileName}`, // 첨부 파일명
    '', // 빈 줄
    // 값이 있는 입력 항목만 '항목: 값' 으로 나열합니다.
    ...Object.entries(record.data).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
  ];
  // 줄바꿈으로 이어 본문을 만듭니다.
  const body = lines.join('\n');
  // mailto 주소(제목·본문은 URL 인코딩)를 만듭니다.
  const href = `mailto:${MAIL_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  // 완성된 메일 정보를 돌려줍니다.
  return { to: MAIL_TO, subject, body, href, fileName };
}

// PC 기본 메일 앱을 열고, 본문이 잘릴 때를 대비해 클립보드에도 복사합니다.
export async function openMail(mail: ComposedMail): Promise<void> {
  // 클립보드 복사는 실패해도 메일 앱 열기는 계속합니다.
  try {
    // 본문을 클립보드에 복사합니다.
    await navigator.clipboard?.writeText(mail.body);
  } catch {
    // 권한이 없으면 조용히 넘어갑니다(화면의 [본문 복사] 버튼으로 다시 시도 가능).
  }
  // 메일 앱을 엽니다.
  window.location.href = mail.href;
}
