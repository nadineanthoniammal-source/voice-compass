import { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface AccessibleCardProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  voiceCommand?: string;
  isSelected?: boolean;
  as?: 'button' | 'div';
  className?: string;
  onClick?: () => void;
  onFocus?: () => void;
}

export const AccessibleCard = forwardRef<HTMLButtonElement | HTMLDivElement, AccessibleCardProps>(
  ({ icon: Icon, title, description, voiceCommand, isSelected, as = 'div', className, onClick, onFocus }, ref) => {
    const baseClasses = cn(
      'voice-card group cursor-pointer text-left w-full h-full',
      'flex flex-col items-start gap-3',
      isSelected && 'border-primary bg-white/90 ring-4 ring-primary/30',
      className
    );

    const content = (
      <>
        {Icon && (
          <div
            className={cn(
              'flex-shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center',
              'bg-primary/15 text-primary transition-all duration-200',
              'group-hover:bg-primary group-hover:text-primary-foreground',
              'group-focus:bg-primary group-focus:text-primary-foreground',
              isSelected && 'bg-primary text-primary-foreground'
            )}
            aria-hidden="true"
          >
            <Icon size={28} />
          </div>
        )}

        <div className="flex-1 min-w-0">
          <h3 className="text-accessible-lg font-extrabold text-foreground mb-1">{title}</h3>
          <p className="text-accessible-sm text-muted-foreground leading-snug">{description}</p>
        </div>

        {voiceCommand && (
          <>
            <p className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary" aria-hidden="true">
              Say: “{voiceCommand}”
            </p>
            <span className="sr-only">Voice command: {voiceCommand}</span>
          </>
        )}
      </>
    );

    if (as === 'button') {
      return (
        <button ref={ref as React.Ref<HTMLButtonElement>} className={baseClasses} aria-pressed={isSelected} onClick={onClick} onFocus={onFocus}>
          {content}
        </button>
      );
    }

    return (
      <div
        ref={ref as React.Ref<HTMLDivElement>}
        className={baseClasses}
        tabIndex={0}
        role="button"
        aria-pressed={isSelected}
        onClick={onClick}
        onFocus={onFocus}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick?.();
          }
        }}
      >
        {content}
      </div>
    );
  }
);

AccessibleCard.displayName = 'AccessibleCard';
