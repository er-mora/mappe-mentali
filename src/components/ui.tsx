import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="kbd">{children}</kbd>;
}

interface ToolButtonProps {
  icon: ReactNode;
  label?: string;
  tip?: string;
  onClick?: () => void;
  disabled?: boolean;
  active?: boolean;
  danger?: boolean;
  className?: string;
}

export function ToolButton({
  icon,
  label,
  tip,
  onClick,
  disabled,
  active,
  danger,
  className = '',
}: ToolButtonProps) {
  return (
    <button
      type="button"
      className={`tool-btn ${label ? 'has-label' : ''} ${active ? 'is-active' : ''} ${
        danger ? 'is-danger' : ''
      } ${className}`}
      onClick={onClick}
      disabled={disabled}
      data-tip={tip}
      aria-label={tip ?? label}
    >
      <span className="tool-icon">{icon}</span>
      {label && <span className="tool-label">{label}</span>}
    </button>
  );
}

interface IconButtonProps {
  icon: ReactNode;
  tip?: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  className?: string;
}

export function IconButton({ icon, tip, onClick, active, disabled, className = '' }: IconButtonProps) {
  return (
    <button
      type="button"
      className={`icon-btn ${active ? 'is-active' : ''} ${className}`}
      onClick={onClick}
      disabled={disabled}
      data-tip={tip}
      aria-label={tip}
    >
      {icon}
    </button>
  );
}

export interface MenuOption {
  id: string;
  label: string;
  hint?: string;
  icon?: ReactNode;
  active?: boolean;
  swatch?: string;
  divider?: boolean;
  onSelect: () => void;
}

interface MenuProps {
  label: string;
  icon: ReactNode;
  options: MenuOption[];
  tip?: string;
  align?: 'left' | 'right';
  className?: string;
  iconOnly?: boolean;
}

export function Menu({
  label,
  icon,
  options,
  tip,
  align = 'left',
  className = '',
  iconOnly = false,
}: MenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={`menu ${className}`} ref={rootRef}>
      <button
        type="button"
        className={
          iconOnly
            ? `icon-btn menu-trigger ${open ? 'is-open' : ''}`
            : `tool-btn has-label menu-trigger ${open ? 'is-open' : ''}`
        }
        onClick={() => setOpen((v) => !v)}
        data-tip={tip}
        aria-label={tip ?? label}
        aria-expanded={open}
      >
        {iconOnly ? (
          icon
        ) : (
          <>
            <span className="tool-icon">{icon}</span>
            <span className="tool-label">{label}</span>
            <ChevronDown size={13} className="menu-chevron" />
          </>
        )}
      </button>
      {open && (
        <div className={`menu-pop ${align === 'right' ? 'align-right' : ''}`}>
          {options.map((option) => (
            <div key={option.id}>
              {option.divider && <span className="menu-divider" />}
              <button
                type="button"
                className={`menu-item ${option.active ? 'is-active' : ''}`}
                onClick={() => {
                  option.onSelect();
                  setOpen(false);
                }}
              >
                <span className="menu-item-icon">
                  {option.swatch ? (
                    <span className="menu-swatch" style={{ background: option.swatch }} />
                  ) : (
                    option.icon
                  )}
                </span>
                <span className="menu-item-text">
                  <span className="menu-item-label">{option.label}</span>
                  {option.hint && <span className="menu-item-hint">{option.hint}</span>}
                </span>
                {option.active && <span className="menu-check" />}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
