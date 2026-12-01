import React from 'react';

export type CardMotionVariant = 'surface' | 'spring' | 'slide-right' | 'slide-left' | 'pop' | 'none';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  hoverable?: boolean;
  motionVariant?: CardMotionVariant;
}

const MOTION_CLASS_MAP: Record<CardMotionVariant, string> = {
  surface: 'motion-surface',
  spring: 'motion-spring-card',
  'slide-right': 'motion-slide-right',
  'slide-left': 'motion-slide-left',
  pop: 'motion-pop-in',
  none: '',
};

export function Card({
  children,
  className = '',
  hoverable = false,
  motionVariant = 'surface',
  ...props
}: CardProps) {
  const motionClass = MOTION_CLASS_MAP[motionVariant] ?? '';
  return (
    <div
      className={`bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-md)] shadow-2xs ${motionClass} ${hoverable ? 'motion-lift motion-press hover:border-[var(--color-primary)]/35' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
