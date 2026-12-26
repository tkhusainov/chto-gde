import { useEffect, useRef, useState } from 'react';

type Props = {
  value: number;
  className: string;
  testId: string;
};

// A scoreboard number that jumps and flashes when the score changes, but not when the game is opened
export function ScoreValue({ value, className, testId }: Props) {
  const previous = useRef(value);
  const [bumps, setBumps] = useState(0);
  useEffect(() => {
    if (value !== previous.current) {
      previous.current = value;
      setBumps((n) => n + 1);
    }
  }, [value]);

  return (
    // A new key restarts the animation on each change
    <div key={bumps} className={`${className}${bumps > 0 ? ' score-bump' : ''}`} data-testid={testId}>
      {value}
    </div>
  );
}
