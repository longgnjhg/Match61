import React from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { useFullscreen } from '../hooks/useFullscreen';
import { soundEngine } from '../game/sound';

interface FullscreenButtonProps {
  className: string;
  iconClassName: string;
  testId: string;
  /** Shows the words beside the icon. */
  labelled?: boolean;
  tabIndex?: number;
}

/** Renders nothing where the browser can't go full screen. */
export const FullscreenButton: React.FC<FullscreenButtonProps> = ({
  className,
  iconClassName,
  testId,
  labelled = false,
  tabIndex,
}) => {
  const { supported, active, toggle } = useFullscreen();
  if (!supported) return null;
  const Icon = active ? Minimize : Maximize;
  const label = active ? 'Exit full screen' : 'Full screen';
  return (
    <button
      type="button"
      data-testid={testId}
      tabIndex={tabIndex}
      aria-label={label}
      title={label}
      onClick={(e) => {
        // Keeps Space and Enter for the board
        e.currentTarget.blur();
        soundEngine.playClick();
        void toggle();
      }}
      className={className}
    >
      <Icon aria-hidden="true" strokeWidth={2.6} className={iconClassName} />
      {labelled && <span>{label}</span>}
    </button>
  );
};
