import { ButtonHTMLAttributes, forwardRef } from 'react';
import { Icon } from 'react-feather';

export type ButtonVariant =
  | 'primary' // green: save, create
  | 'secondary' // outline: edit, import, neutral actions
  | 'danger' // red outline: delete
  | 'danger-solid' // filled red: confirm a destructive action
  | 'accent' // orange: launch a game
  | 'ghost' // faint outline: cancel, back
  | 'game' // large in-game button for the projector
  | 'game-correct'
  | 'game-failed'
  | 'game-start';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  icon?: Icon;
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'secondary', size = 'sm', icon: IconComponent, className, children, type = 'button', ...rest },
  ref,
) {
  const isGame = variant.startsWith('game');
  const iconSize = isGame ? 22 : size === 'md' ? 16 : 14;
  const iconOnly = children === undefined || children === null || children === false;
  const classes = ['btn', `btn-${variant}`, isGame ? null : `btn-${size}`, iconOnly ? 'btn-icon-only' : null, className]
    .filter(Boolean)
    .join(' ');
  return (
    <button ref={ref} type={type} className={classes} {...rest}>
      {IconComponent && <IconComponent size={iconSize} aria-hidden="true" />}
      {children}
    </button>
  );
});
