import { forwardRef, ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface VoiceButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: LucideIcon;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  voiceCommand?: string;
  isActive?: boolean;
}

export const VoiceButton = forwardRef<HTMLButtonElement, VoiceButtonProps>(
  ({ 
    children, 
    icon: Icon, 
    variant = 'primary', 
    size = 'md',
    voiceCommand,
    isActive,
    className, 
    ...props 
  }, ref) => {
    const baseClasses = 'inline-flex items-center justify-center gap-3 font-semibold rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:opacity-50 disabled:pointer-events-none';
    
    const variantClasses = {
      primary: 'bg-gradient-primary text-primary-foreground hover:brightness-110 shadow-button',
      secondary: 'bg-white/70 text-secondary-foreground hover:bg-white border-2 border-white hover:border-primary',
      outline: 'border-2 border-primary text-primary bg-white/40 hover:bg-primary hover:text-primary-foreground',
      ghost: 'text-foreground hover:bg-white/60 hover:text-foreground',
    };

    const sizeClasses = {
      sm: 'px-4 py-3 text-accessible-sm',
      md: 'px-6 py-4 text-accessible-base',
      lg: 'px-8 py-5 text-accessible-lg',
    };

    const iconSizes = {
      sm: 18,
      md: 22,
      lg: 26,
    };

    return (
      <button
        ref={ref}
        className={cn(
          baseClasses,
          variantClasses[variant],
          sizeClasses[size],
          isActive && 'ring-4 ring-accent ring-offset-2 ring-offset-white',
          className
        )}
        aria-pressed={isActive}
        {...props}
      >
        {Icon && <Icon size={iconSizes[size]} aria-hidden="true" />}
        <span>{children}</span>
        {voiceCommand && (
          <span className="sr-only">. Voice command: say {voiceCommand}</span>
        )}
      </button>
    );
  }
);

VoiceButton.displayName = 'VoiceButton';
