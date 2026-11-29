// 로그인 폼 컴포넌트를 가져옵니다.
import { LoginForm } from '@/features/auth/AuthForms';

// 로그인 화면입니다. 주소의 ?next= 값을 로그인 후 이동할 곳으로 넘깁니다.
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  // 주소 쿼리값을 읽습니다.
  const { next } = await searchParams;
  // 로그인 폼을 그립니다.
  return <LoginForm next={next ?? '/'} />;
}
