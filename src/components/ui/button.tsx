// shadcn/ui Button — 각진 모서리와 절제된 색을 쓰도록 조정했습니다.
import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// 버튼 모양 변형 정의입니다.
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium tracking-tight transition-colors duration-200 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        outline: 'border border-primary/25 bg-transparent text-primary hover:border-primary hover:bg-primary/5',
        ghost: 'text-primary hover:bg-primary/5',
        link: 'text-primary underline underline-offset-4 hover:text-accent-dark',
      },
      size: { default: 'h-11 px-6', sm: 'h-9 px-4', lg: 'h-12 px-8' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

// 버튼 컴포넌트입니다. asChild 로 링크 등에 같은 모양을 입힐 수 있습니다.
function Button({ className, variant, size, asChild = false, ...props }: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button';
  return <Comp className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
