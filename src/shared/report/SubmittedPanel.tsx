// 페이지 이동 링크 컴포넌트를 가져옵니다.
import Link from 'next/link';

// 신고서 제출 직후 보여 주는 완료 안내 패널입니다(엑셀은 관리자가 따로 내려받습니다).
export function SubmittedPanel({ reportId, listHref }: { reportId: number; listHref: string }) {
  // 안내 패널을 그립니다.
  return (
    <>
      <h1>제출 완료</h1>
      <section className="panel">
        <p>신고서가 접수되었습니다. 관리자가 확인 후 처리합니다.</p>
      </section>
      <div className="foot">
        <Link className="btn" href={`/reports/${reportId}`}>제출한 신고 보기</Link>
        <Link className="btn" href={listHref}>목록으로</Link>
      </div>
    </>
  );
}
