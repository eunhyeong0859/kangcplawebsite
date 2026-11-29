// 브라우저에서 동작하는 컴포넌트입니다(폼 상태 사용).
'use client';

// 서버 액션 결과 상태를 다루는 React 훅을 가져옵니다.
import { useActionState } from 'react';
// 페이지 이동 링크 컴포넌트를 가져옵니다.
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
// 로그인·가입 서버 액션과 상태 타입을 가져옵니다.
import { signIn, signUp, type AuthState } from './actions';

// 로그인 폼입니다. next 는 로그인 후 돌아갈 주소입니다.
export function LoginForm({ next }: { next: string }) {
  // 서버 액션 결과(오류)와 제출 중 여부를 관리합니다.
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, {});
  // 화면을 그립니다.
  return (
    <div className="authbox">
      <h1>로그인</h1>
      <p>회원사 담당자 계정으로 로그인해 주세요.</p>
      <form action={action}>
        <input type="hidden" name="next" value={next} />
        <Label>이메일</Label>
        <Input name="email" type="email" required autoComplete="username" />
        <Label>비밀번호</Label>
        <Input name="password" type="password" required autoComplete="current-password" />
        {state.error && <p className="err">{state.error}</p>}
        <Button type="submit" size="lg" className="w-full mt-8" disabled={pending}>{pending ? '로그인 중…' : '로그인'}</Button>
      </form>
      <p className="switchauth">처음이신가요? <Link href="/signup">회원가입</Link></p>
    </div>
  );
}

// 회원가입 폼입니다.
export function SignupForm() {
  // 서버 액션 결과(오류·안내)와 제출 중 여부를 관리합니다.
  const [state, action, pending] = useActionState<AuthState, FormData>(signUp, {});
  // 가입 확인 메일을 보냈으면 안내만 보여 줍니다.
  if (state.message) {
    // 안내 화면을 그립니다.
    return (
      <div className="authbox">
        <h1>회원가입 완료</h1>
        <div className="notice">{state.message}</div>
        <p className="switchauth"><Link href="/login">로그인 화면으로</Link></p>
      </div>
    );
  }
  // 가입 폼을 그립니다.
  return (
    <div className="authbox">
      <h1>회원가입</h1>
      <p>회원사 담당자 정보를 등록해 주세요.</p>
      <form action={action}>
        <Label>회사명</Label>
        <Input name="company" required />
        <Label>담당자 성명</Label>
        <Input name="name" required />
        <Label>업체 이메일</Label>
        <Input name="email" type="email" required autoComplete="username" />
        <Label>연락처</Label>
        <Input name="phone" type="tel" required placeholder="010-0000-0000" />
        <Label>비밀번호 (8자 이상)</Label>
        <Input name="password" type="password" required minLength={8} autoComplete="new-password" />
        <Label>비밀번호 확인</Label>
        <Input name="password2" type="password" required minLength={8} autoComplete="new-password" />
        <label className="agree"><input type="checkbox" name="agree" required /> 개인정보 수집·이용에 동의합니다.</label>
        {state.error && <p className="err">{state.error}</p>}
        <Button type="submit" size="lg" className="w-full mt-8" disabled={pending}>{pending ? '가입 중…' : '가입하기'}</Button>
      </form>
      <p className="switchauth">이미 계정이 있으신가요? <Link href="/login">로그인</Link></p>
    </div>
  );
}
