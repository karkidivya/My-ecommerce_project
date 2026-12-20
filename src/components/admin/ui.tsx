'use client';

import { useFormStatus } from 'react-dom';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function SubmitButton({
  children,
  className,
  variant = 'primary',
  confirm,
  name,
  value,
  formAction,
}: {
  children: React.ReactNode;
  className?: string;
  variant?: 'primary' | 'outline' | 'danger' | 'ghost';
  confirm?: string;
  name?: string;
  value?: string;
  formAction?: (formData: FormData) => void | Promise<void>;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      formAction={formAction}
      disabled={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={cn(
        'inline-flex h-10 items-center justify-center gap-2 px-5 text-sm font-medium disabled:opacity-60',
        variant === 'primary' && 'btn btn-dark',
        variant === 'outline' && 'btn btn-outline',
        variant === 'danger' && 'btn bg-card text-destructive shadow-[inset_0_0_0_1px_hsl(var(--destructive)/0.4)] hover:bg-destructive/5',
        variant === 'ghost' && 'text-muted-foreground hover:text-foreground',
        className
      )}
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
