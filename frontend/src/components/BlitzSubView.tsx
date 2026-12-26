import { useState } from "react";
import Sound from 'react-sound';
import { Check, Eye, EyeOff, X } from "react-feather";
import { SubQuestion } from "../types";
import { Answer } from "./Answer";
import { Timer } from "./Timer";
import { ZoomableImage } from "./ZoomableImage";
import { Button } from "./ui";
import { useCountdown, useHotkeys } from "../hooks";
import { hasAnswer } from "../utils/hasAnswer";
import { useTranslation } from 'react-i18next';
import { useMuted } from '../sound/soundSettings';

type Props = {
    question: SubQuestion;
    index: number;
    maxIndex: number;
    onAnswer?: (success: boolean) => void;
}
// Each blitz sub-question gets its own, shorter timer
const MAX_TIMER = 20;

export const BlitzSubView: React.FC<Props> = ({question, index, maxIndex, onAnswer}) => {
    const { t } = useTranslation();
    const [muted] = useMuted();
    const [answerVisible, setAnswerVisible] = useState(false);
    const [sigStatus, setSigStatus] = useState<"STOPPED" | "PLAYING" | "PAUSED">("STOPPED");

    const timer = useCountdown(MAX_TIMER, {
        onStart: () => setSigStatus("PLAYING"),
        onExpire: () => setSigStatus("PLAYING"),
    });

    const answerAvailable = hasAnswer(question.answer);

    useHotkeys({
        Space: timer.toggle,
        KeyR: timer.reset,
        KeyA: answerAvailable && (() => setAnswerVisible((v) => !v)),
        Digit1: () => onAnswer?.(true),
        Digit2: () => onAnswer?.(false),
    }, { priority: 3 });

    return (
        <div className="banner author-banner pattern-bg">
            <div>
                <h1>{index + 1}/{maxIndex}</h1>
                <h1>{question.header}</h1>
                <p>{question.description}</p>
                {question.image &&
                    <ZoomableImage src={question.image} className="question-view-image" alt={t('game.subQuestionImage')} hotkeyPriority={5} />}
                {question.video &&
                    <video controls className="question-view-video" src={question.video} />}

                <Timer
                    seconds={timer.seconds}
                    totalSeconds={timer.totalSeconds}
                    isRunning={timer.isRunning}
                    onToggle={timer.toggle}
                    onReset={timer.reset}
                />
            </div>

            <Sound
                volume={muted ? 0 : 100}
                url="/chgk2_sig1.mp3"
                onFinishedPlaying={() => setSigStatus('STOPPED')}
                playStatus={sigStatus}
            />

            {answerAvailable &&
                <div>
                    <Button variant="game" icon={answerVisible ? EyeOff : Eye} onClick={() => setAnswerVisible((v) => !v)}>
                        {answerVisible ? t('game.hideAnswer') : t('game.showAnswer')}
                        <kbd>A</kbd>
                    </Button>
                </div>}

            <div>
                <Button variant="game-correct" icon={Check} onClick={() => onAnswer?.(true)}>
                    {t('game.correct')}
                    <kbd>1</kbd>
                </Button>
                <Button variant="game-failed" icon={X} onClick={() => onAnswer?.(false)}>
                    {t('game.wrong')}
                    <kbd>2</kbd>
                </Button>
            </div>

            {answerVisible && answerAvailable && question.answer &&
                <Answer answer={question.answer} onClose={() => setAnswerVisible(false)} />
            }
        </div>
    )
}
