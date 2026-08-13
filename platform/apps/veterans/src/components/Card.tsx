import { type ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  variant?: 'default' | 'bordered' | 'elevated' | 'ghost';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  className?: string;
}

export function Card({ children, variant = 'default', padding = 'md', className = '' }: CardProps) {
  const variants = {
    default: 'bg-[var(--color-bg-subtle)] border border-[var(--color-border)]',
    bordered: 'bg-[var(--color-bg)] border-2 border-[var(--color-border-strong)]',
    elevated: 'bg-[var(--color-bg)] shadow-lg shadow-black/5',
    ghost: 'bg-transparent',
  };

  const paddings = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  return (
    <div className={`rounded-lg ${variants[variant]} ${paddings[padding]} ${className}`}>
      {children}
    </div>
  );
}

interface CardHeaderProps {
  children: ReactNode;
  className?: string;
}

export function CardHeader({ children, className = '' }: CardHeaderProps) {
  return <div className={`mb-4 ${className}`}>{children}</div>;
}

export function CardTitle({ children, className = '' }: CardHeaderProps) {
  return (
    <h3 className={`text-xl font-semibold text-[var(--color-fg)] ${className}`}>{children}</h3>
  );
}

export function CardDescription({ children, className = '' }: CardHeaderProps) {
  return <p className={`mt-1 text-sm text-[var(--color-fg-muted)] ${className}`}>{children}</p>;
}

export function CardContent({ children, className = '' }: CardHeaderProps) {
  return <div className={`text-[var(--color-fg-muted)] ${className}`}>{children}</div>;
}

export function CardFooter({ children, className = '' }: CardHeaderProps) {
  return <div className={`mt-6 flex items-center gap-3 ${className}`}>{children}</div>;
}
