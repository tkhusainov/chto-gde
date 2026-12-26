import { useCallback, useEffect, useMemo, useState } from "react";
import { Roulette, RouletteItem, useRoulette } from "react-hook-roulette";
import { RefreshCw, Square } from "react-feather";
import { useHotkeys } from "../hooks";
import { Button } from "./ui";
import { useTranslation } from 'react-i18next';


type Props = {
    questionLength: number;
    spinDuration: number;
    answeredQuestions?: number[];
    hotkeysEnabled?: boolean;
    onSpinEnded: (index: number) => void;
};

const UNUSED_COLOR = '#323131';
const USED_COLOR = '#5A5A5A';

export const Wheel: React.FC<Props> = ({questionLength, spinDuration, answeredQuestions = [], hotkeysEnabled = true, onSpinEnded}) => {
    const { t } = useTranslation();
    const items: RouletteItem[] = useMemo(() => {
        const result = [];
        for (let i = 0; i < questionLength; i ++) {
            const bg = answeredQuestions.includes(i) ? USED_COLOR : UNUSED_COLOR;
            const item: RouletteItem = {
                // Hosts and players count questions from 1
                name: (i + 1).toString(),
                bg,
                color: '#fad9b8'
            };
            result.push(item);
        }
        return result;
    }, [questionLength, answeredQuestions]);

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
        style: {
            canvas: {
                bg: "#282c34",
            },
            label: {
                font: "32px Arial",
            },
            arrow: {
                bg: "white",
                size: 20,
            },
            pie: {
                border: true,
                borderColor: '#fad9b8',
                borderWidth: 2,
            }
        }
    } });


    
    const allPlayed = answeredQuestions.length === questionLength;

    const onClick = useCallback(() => {
        setSpinActive((prev) => !prev);
    }, []);

    useHotkeys({ KeyS: !allPlayed && onClick }, { enabled: hotkeysEnabled });

    useEffect(() => {
        if (answeredQuestions.length === questionLength) {
            return;
        }

        if (spinActive) {
            // Randomize by up to ±20%, so the 25 s spin lasts 20–30 s and a 5 s one 4–6 s
            const spinRandom = (Math.random() * 0.4 - 0.2) * spinDuration;
            onStart();

            setTimeout(() => {
                setSpinActive(false);
            }, spinDuration + spinRandom);
        }
    }, [spinDuration, spinActive, onStart, answeredQuestions, questionLength]);

    useEffect(() => {
        if (!spinActive) {
            onStop();
        }
    }, [spinActive, onStop]);

    return (
        <div>
            <Roulette roulette={roulette} />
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