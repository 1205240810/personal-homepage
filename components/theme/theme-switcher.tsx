import { Moon, Sun } from 'lucide-react';
import { THEME_LABELS } from '@/lib/theme';

/** The boot script selects one label through CSS before hydration. Both the
 * visible text and the accessible action follow that same source of truth. */
export function ThemeSwitcher({ className = '' }: { className?: string }) {
  return (
    <button
      type="button"
      className={`theme-switcher ${className}`}
      data-theme-toggle=""
    >
      {(['default', 'tech'] as const).map((id) => {
        const tech = id === 'tech';
        const Icon = tech ? Moon : Sun;
        const action = `切换到${THEME_LABELS[tech ? 'default' : 'tech']}主题`;
        return (
          <span key={id} className={`theme-choice theme-${id}`} title={action}>
            <Icon size={16} strokeWidth={1.7} aria-hidden="true" />
            <span className="theme-current sr-only">当前</span>
            <strong>{THEME_LABELS[id]}</strong>
            <span className="sr-only">主题，{action}</span>
          </span>
        );
      })}
    </button>
  );
}
