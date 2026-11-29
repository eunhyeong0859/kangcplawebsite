// 로그인 세션 확인 함수를 가져옵니다.
import { requireSession } from '@/features/auth/session';
// 로그아웃 서버 액션을 가져옵니다.
import { signOut } from '@/features/auth/actions';
// 왼쪽 메뉴 컴포넌트를 가져옵니다.
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Nav } from '@/shared/ui/Nav';

// 로그인 후 화면 공통 레이아웃입니다(상단 머리글 + 왼쪽 메뉴 + 본문).
export default async function MainLayout({ children }: { children: React.ReactNode }) {
  // 로그인한 사람의 정보를 가져옵니다(안 했으면 로그인 화면으로 이동).
  const session = await requireSession();
  // 화면을 그립니다.
  return (
    <>
      <header className="site">
        <Link href="/" className="brand"><strong>강앤파트너스</strong><span>Labor Management</span></Link>
        <div className="hright">
          <span id="who">{session.companyName} · {session.profile.name}{session.isAdmin ? ' (관리자)' : ''}</span>
          <form action={signOut}><Button id="logout" variant="outline" size="sm">로그아웃</Button></form>
        </div>
      </header>
      {/* 승인된 회원이면 메뉴와 본문을, 아니면 승인 대기 안내를 보여 줍니다 */}
      {session.profile.approved ? (
        <div className="layout">
          <Nav isAdmin={session.isAdmin} />
          <main id="main">{children}</main>
        </div>
      ) : (
        <main style={{ margin: '0 auto' }}>
          <small className="muted">Pending</small>
          <h1>관리자 승인 대기 중입니다</h1>
          <div className="notice">
            {session.companyName} {session.profile.name} 님의 가입 신청이 접수되었습니다. 강앤파트너스 관리자가 승인하면 신고 작성과 근로자 관리를 이용할 수 있습니다.
          </div>
        </main>
      )}
    </>
  );
}
