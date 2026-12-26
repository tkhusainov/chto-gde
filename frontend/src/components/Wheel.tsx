import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Roulette, RouletteItem, useRoulette } from "react-hook-roulette";
import { RefreshCw, Square } from "react-feather";
import { useHotkeys } from "../hooks";
import { Button } from "./ui";
import { useTranslation } from 'react-i18next';


type Props = {
    questionLength: number;
    spinDuration: number;
    answeredQuestions?: number[];
    // The question the arrow landed on (or picked by hand), not opened yet
    selectedQuestion?: number;
    hotkeysEnabled?: boolean;
    onSpinEnded: (index: number) => void;
};

// Unplayed sectors alternate two deep tones, like the cloth of a game table
const UNUSED_COLORS = ['#2b3045', '#222638'];
const UNUSED_LABEL_COLOR = '#f5d77a';
// Played ones fade out
const USED_COLOR = '#3a3c44';
const USED_LABEL_COLOR = '#6c6f7a';
// Amber, like the accent buttons: the selected question stands out from both
const SELECTED_COLOR = '#d4891a';
const SELECTED_LABEL_COLOR = '#ffffff';

// Drawn at twice the size it is shown at, so it stays sharp on high-density screens
const DISPLAY_SIZE = 380;
const CANVAS_SIZE = DISPLAY_SIZE * 2;

export const Wheel: React.FC<Props> = ({questionLength, spinDuration, answeredQuestions = [], selectedQuestion = -1, hotkeysEnabled = true, onSpinEnded}) => {
    const { t } = useTranslation();
    const items: RouletteItem[] = useMemo(() => {
        const result = [];
        for (let i = 0; i < questionLength; i ++) {
            const selected = i === selectedQuestion;
            const played = answeredQuestions.includes(i);
            const item: RouletteItem = {
                // Hosts and players count questions from 1
                name: (i + 1).toString(),
                bg: selected ? SELECTED_COLOR : played ? USED_COLOR : UNUSED_COLORS[i % 2],
                color: selected ? SELECTED_LABEL_COLOR : played ? USED_LABEL_COLOR : UNUSED_LABEL_COLOR,
            };
            result.push(item);
        }
        return result;
    }, [questionLength, answeredQuestions, selectedQuestion]);

    const [spinActive, setSpinActive] = useState(false);

    const onSpinEnd = useCallback((value: string) => {
        let actualIndex = +value - 1;

        while (answeredQuestions.includes(actualIndex)) {
            actualIndex = (actualIndex + 1) % questionLength;
        }

        onSpinEnded(actualIndex);
    }, [answeredQuestions, questionLength, onSpinEnded]);

    const { roulette, onStart, onStop } = useRoulette({ items, onSpinEnd, options: {
        maxSpeed: 10,
        rotationDirection: 'counterclockwise',
        size: CANVAS_SIZE,
        // The question under the pointer at the top wins (0° is the right, angles go counterclockwise)
        determineAngle: 90,
        // The pointer is drawn in CSS over the rim (.wheel-pointer)
        showArrow: false,
        style: {
            canvas: {
                // The corners are cut off by the round frame (.wheel-dial canvas)
                bg: "#1e2128",
            },
            label: {
                font: "bold 60px system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
                offset: 0.8,
            },
            pie: {
                border: true,
                borderColor: 'rgba(245, 215, 122, 0.55)',
                borderWidth: 3,
            }
        }
    } });


    
    const allPlayed = answeredQuestions.length === questionLength;

    const onClick = useCallback(() => {
        setSpinActive((prev) => !prev);
    }, []);

    useHotkeys({ KeyS: !allPlayed && onClick }, { enabled: hotkeysEnabled });

    // Read through refs, so that only a start or a stop of the spin re-runs the timer effect below
    const startRef = useRef(onStart);
    startRef.current = onStart;
    const allPlayedRef = useRef(allPlayed);
    allPlayedRef.current = allPlayed;

    useEffect(() => {
        if (allPlayedRef.current) {
            return;
        }

        if (spinActive) {
            // Randomize by up to ±20%, so the 25 s spin lasts 20–30 s and a 5 s one 4–6 s
            const spinRandom = (Math.random() * 0.4 - 0.2) * spinDuration;
            startRef.current();

            const id = setTimeout(() => {
                setSpinActive(false);
            }, spinDuration + spinRandom);
            // A manual stop must cancel it, or it would cut the next spin short
            return () => clearTimeout(id);
        }
    }, [spinDuration, spinActive]);

    useEffect(() => {
        if (!spinActive) {
            onStop();
        }
    }, [spinActive, onStop]);

    return (
        <div>
            <div className={`wheel-dial${spinActive ? ' spinning' : ''}`} style={{ '--wheel-size': `${DISPLAY_SIZE}px` } as React.CSSProperties}>
                <Roulette roulette={roulette} />
                <div className="wheel-hub" aria-hidden="true" />
                <div className="wheel-pointer" aria-hidden="true" />
            </div>
            <div>
                {spinActive &&
                    <audio autoPlay={true}>
                        <source src="/volchok.mp3" type="audio/mp3"></source>
                    </audio>
                }
                <Button variant="game" icon={spinActive ? Square : RefreshCw} onClick={onClick} disabled={allPlayed}>
                    {spinActive ? t('game.stop') : t('game.spin')}
                    <kbd>S</kbd>
                </Button>
            </div>
        </div>
    )
}