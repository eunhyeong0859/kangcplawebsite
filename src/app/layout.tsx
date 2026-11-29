// 페이지 메타데이터 타입을 가져옵니다.
import type { Metadata } from 'next';
// 전체 화면 공통 스타일을 불러옵니다.
import './globals.css';

// 브라우저 탭 제목과 설명입니다.
export const metadata: Metadata = {
  title: '강앤파트너스 노무관리센터', // 탭 제목
  description: '회원사 입사·퇴사·근로조건 변경 신고와 근로자·급여·근태 관리', // 설명
};

// 모든 페이지를 감싸는 최상위 레이아웃입니다.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  // 한국어 문서로 화면을 그립니다.
  return (
    <html lang="ko">
      <head>
        {/* Pretendard 가변 폰트(한글 최적화) */}
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
