// shadcn/ui 공통 클래스 병합 도구입니다.
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// 조건부 클래스를 합치고 Tailwind 충돌을 정리합니다.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
