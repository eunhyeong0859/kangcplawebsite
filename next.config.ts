// Next.js 설정 타입을 가져옵니다.
import type { NextConfig } from 'next';

// Next.js 전체 설정 객체입니다.
const nextConfig: NextConfig = {
  // 서버 액션으로 보낼 수 있는 요청 본문 최대 크기를 2MB로 늘립니다(신고서 입력값 여유분).
  experimental: { serverActions: { bodySizeLimit: '2mb' } },
};

// 설정을 내보내 Next.js가 읽도록 합니다.
export default nextConfig;
