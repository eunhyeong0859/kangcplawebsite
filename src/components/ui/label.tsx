// shadcn/ui Label — 작은 대문자 느낌의 라벨입니다.
import * as React from 'react';
import { cn } from '@/lib/utils';

// 라벨 컴포넌트입니다.
function Label({ className, ...props }: React.ComponentProps<'label'>) {
  return <label className={cn('mb-2 mt-5 block text-xs font-medium tracking-wide text-primary/70', className)} {...props} />;
}

export { Label };
