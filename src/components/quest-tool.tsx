import type { ComponentProps } from 'react';
import { Sigil } from './sigil';

type Props = Omit<ComponentProps<'button'>, 'children'> & {
  icon: string;
  label: string;
  caption?: string;
};

export function QuestTool({ icon, label, caption, ...props }: Props) {
  return (
    <button
      type="button"
      className="quest-tool"
      data-icon={icon}
      aria-label={label}
      title={label}
      {...props}
    >
      <Sigil name={icon} size={21} />
      {caption && <span>{caption}</span>}
    </button>
  );
}
