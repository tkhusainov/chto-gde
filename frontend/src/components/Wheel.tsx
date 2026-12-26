import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Roulette, RouletteItem, useRoulette } from "react-hook-roulette";
import { RefreshCw, Square } from "react-feather";
import { useHotkeys } from "../hooks";
import { Button } from "./ui";
import { useTranslation } from 'react-i18next';
import { useMuted } from '../sound/soundSettings';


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
// The labels sit at 0.8 of the radius (style.label.offset); the hint arrows nearer the hub, at 0.56
const LABEL_OFFSET = 0.8;
const ARROW_OFFSET = 0.56;

// Full speed in degrees per frame. The library slows down by `deceleration` degrees per frame on each frame,
// so the slowdown takes a number of frames: its length in seconds depends on the screen's frame rate
const MAX_SPEED = 10;
const DEFAULT_FRAME_RATE = 60;
// The wheel coasts to a stop over the last part of the spin: 5 s of a 25 s spin, 2 s of a local 5 s one
const slowdownMs = (spinDuration: number) => Math.min(5000, spinDuration * 0.4);

export const Wheel: React.FC<Props> = ({questionLength, spinDuration, answeredQuestions = [], selectedQuestion = -1, hotkeysEnabled = true, onSpinEnded}) => {
    const { t } = useTranslation();
    const [muted] = useMuted();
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
    // Slowing down after a stop: a new spin can't start until the wheel has stopped
    const [settling, setSettling] = useState(false);

    const stopSpin = useCallback(() => {
        setSpinActive(false);
        setSettling(true);
    }, []);

    const onSpinEnd = useCallback((value: string) => {
        let actualIndex = +value - 1;

        while (answeredQuestions.includes(actualIndex)) {
            actualIndex = (actualIndex + 1) % questionLength;
        }

        setSettling(false);
        onSpinEnded(actualIndex);
    }, [answeredQuestions, questionLength, onSpinEnded]);

    const slowdown = slowdownMs(spinDuration);
    const frameRate = useFrameRate();

    const { roulette, onStart, onStop } = useRoulette({ items, onSpinEnd, options: {
        maxSpeed: MAX_SPEED,
        // From full speed to a stop in `slowdown` ms instead of the library's 10 frames
        deceleration: MAX_SPEED / (slowdown / 1000 * frameRate),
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
                offset: LABEL_OFFSET,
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
        if (spinActive) {
            stopSpin();
        } else if (!settling) {
            setSpinActive(true);
        }
    }, [spinActive, settling, stopSpin]);

    useHotkeys({ KeyS: !allPlayed && !settling && onClick }, { enabled: hotkeysEnabled });

    // The pointer flicks each time a sector border passes under it, faster or slower with the wheel
    const pointerRef = useRef<HTMLDivElement>(null);
    const movingRef = useRef(false);
    movingRef.current = spinActive || settling;
    const sectorRef = useRef<number | null>(null);
    const onLabelDrawnRef = useRef((_label: string, _angle: number) => {});
    onLabelDrawnRef.current = (label, angle) => {
        if (label !== '1' || questionLength === 0) {
            return;
        }
        const segment = (2 * Math.PI) / questionLength;
        // Question 1's centre, measured from the pointer at the top (-90° on the canvas)
        const sector = Math.floor((angle + Math.PI / 2 + segment / 2) / segment);
        if (sectorRef.current !== null && sector !== sectorRef.current && movingRef.current) {
            const pointer = pointerRef.current;
            if (pointer) {
                // Restart the animation: drop the class, force a layout, add it again
                pointer.classList.remove('flick');
                void pointer.offsetWidth;
                pointer.classList.add('flick');
            }
        }
        sectorRef.current = sector;
    };

    // The library writes the numbers along the radius. Stand them upright instead, bottom towards the centre,
    // like the numbers of a clock face. Its only fillText is the label one, drawn after rotating the context
    // so that x points outwards: a further quarter turn puts the top of the text outwards.
    // A layout effect, so it is in place before the library's first draw
    useLayoutEffect(() => {
        const context = roulette.canvasRef.current?.getContext('2d') as (CanvasRenderingContext2D & { uprightLabels?: boolean }) | null | undefined;
        if (!context || context.uprightLabels) {
            return;
        }
        context.uprightLabels = true;
        const fillText = context.fillText.bind(context);
        context.fillText = (text: string, x: number, y: number, maxWidth?: number) => {
            // The context is turned to the label's angle here: this is how the wheel's rotation is read
            const { a, b } = context.getTransform();
            onLabelDrawnRef.current(text, Math.atan2(b, a));
            context.save();
            context.rotate(Math.PI / 2);
            context.textAlign = 'center';
            fillText(text, x, y, maxWidth);
            context.restore();
            drawNextArrow(context);
        };
    }, [roulette.canvasRef]);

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
            // Randomize by up to ±20%, so the 25 s spin lasts 20–30 s and a 5 s one 4–6 s,
            // the slowdown at the end included
            const spinRandom = (Math.random() * 0.4 - 0.2) * spinDuration;
            startRef.current();

            const id = setTimeout(stopSpin, Math.max(0, spinDuration + spinRandom - slowdownMs(spinDuration)));
            // A manual stop must cancel it, or it would cut the next spin short
            return () => clearTimeout(id);
        }
    }, [spinDuration, spinActive, stopSpin]);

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
                <div className="wheel-pointer" ref={pointerRef} aria-hidden="true" />
            </div>
            <div>
                {/* The spinning sound plays on while the wheel slows down */}
                {(spinActive || settling) &&
                    <audio autoPlay={true} muted={muted}>
                        <source src="/volchok.mp3" type="audio/mp3"></source>
                    </audio>
                }
                <Button variant="game" icon={spinActive ? Square : RefreshCw} onClick={onClick} disabled={allPlayed || settling}>
                    {spinActive ? t('game.stop') : t('game.spin')}
                    <kbd>S</kbd>
                </Button>
            </div>
        </div>
    )
}

// Measures the screen's frame rate once: 60 on most screens, 120 on many laptops and phones
function useFrameRate() {
    const [frameRate, setFrameRate] = useState(DEFAULT_FRAME_RATE);
    useEffect(() => {
        const FRAMES = 30;
        let frames = 0;
        let start = 0;
        let id = requestAnimationFrame(function tick(now) {
            if (frames === 0) {
                start = now;
            }
            if (++frames <= FRAMES) {
                id = requestAnimationFrame(tick);
                return;
            }
            const measured = FRAMES / ((now - start) / 1000);
            if (Number.isFinite(measured)) {
                setFrameRate(Math.min(240, Math.max(30, Math.round(measured))));
            }
        });
        return () => cancelAnimationFrame(id);
    }, []);
    return frameRate;
}

// A small arrow in each sector, between its number and the hub, pointing clockwise: if the wheel stops on
// a question already played, the next one clockwise is taken (see onSpinEnd). Drawn in the label's frame,
// where x points out along the radius and y clockwise; it takes the label's colour, fainter
function drawNextArrow(context: CanvasRenderingContext2D) {
    const radius = CANVAS_SIZE / 2;
    const half = 20;
    const head = 11;
    context.save();
    context.translate(-radius * (LABEL_OFFSET - ARROW_OFFSET), 0);
    context.globalAlpha = 0.55;
    context.strokeStyle = context.fillStyle;
    context.lineWidth = 5;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(0, -half);
    context.lineTo(0, half);
    context.moveTo(-head, half - head);
    context.lineTo(0, half);
    context.lineTo(head, half - head);
    context.stroke();
    context.restore();
}
