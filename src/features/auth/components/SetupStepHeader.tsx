import { AuthTopBar } from './AuthTopBar';

export interface SetupStepHeaderProps {
  step: number;
  totalSteps?: number;
  onBack?: () => void;
}

/**
 * Exact Figma top bar for F005-F012: clean borderless row with `<` on left and `Thiết lập · X / 5` on right.
 */
export function SetupStepHeader({ step, totalSteps = 5, onBack }: SetupStepHeaderProps) {
  return <AuthTopBar rightLabel={`Thiết lập · ${step} / ${totalSteps}`} onBack={onBack} />;
}
