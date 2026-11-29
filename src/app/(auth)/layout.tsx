// 페이지 이동 링크 컴포넌트를 가져옵니다.
import Link from 'next/link';

// 로그인·회원가입 화면 공통 레이아웃입니다(왼쪽 브랜드 영역 + 오른쪽 폼).
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-wrap">
      <section className="auth-hero">
        <Link href="/" className="brand"><strong>강앤파트너스</strong><span>Labor Management</span></Link>
        <div>
          <div className="rule" />
          <h2>정확한 노무관리,<br />신뢰할 수 있는 파트너.</h2>
          <p>입사·퇴사·근로조건 변경 신고부터 급여와 근태까지, 한곳에서 차분하게 관리하세요.</p>
        </div>
        <small className="muted" style={{ color: 'rgba(248,247,243,.5)' }}>© 강앤파트너스 노무법인</small>
      </section>
      <div id="auth">{children}</div>
    </div>
  );
}
