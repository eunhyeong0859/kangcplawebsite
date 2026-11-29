// Supabase 환경변수가 없을 때 보여 주는 설정 안내 화면입니다.
import Link from 'next/link';

export default function SetupPage() {
  // 안내 내용을 그립니다.
  return (
    <>
      <header className="site">
        <Link href="/" className="brand"><strong>강앤파트너스</strong><span>Labor Management</span></Link>
      </header>
      <main style={{ margin: '0 auto' }}>
        <h1>Supabase 연결 설정이 필요합니다</h1>
        <section className="panel">
          <ol>
            <li>Supabase 대시보드 SQL Editor 에서 <code>supabase/schema.sql</code> 을 실행합니다.</li>
            <li><code>.env.example</code> 을 <code>.env.local</code> 로 복사하고 Project URL 과 anon 키를 채웁니다.</li>
            <li>Vercel 에 배포할 때는 같은 값을 Vercel 프로젝트의 Environment Variables 에 등록합니다.</li>
            <li>개발 서버를 다시 시작하거나 Vercel 에서 다시 배포합니다.</li>
          </ol>
        </section>
      </main>
    </>
  );
}
