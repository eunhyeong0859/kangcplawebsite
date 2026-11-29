// shadcn/ui Input — 아래 선만 강조되는 절제된 입력창입니다.
import * as React from 'react';
import { cn } from '@/lib/utils';

// 입력창 컴포넌트입니다.
function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      className={cn('h-11 w-full border border-primary/20 bg-white px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary', className)}
      {...props}
    />
  );
}

export { Input };
