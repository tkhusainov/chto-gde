import React, { useCallback, useEffect, useState } from "react";
import Sound from 'react-sound';
import { Check, ChevronRight, Eye, EyeOff, X } from "react-feather";
import { Question } from "../types";
import { Answer } from "./Answer";
import { QuestionView } from "./QuestionView";
import { Timer } from "./Timer";
import { Button } from "./ui";
import { useCountdown, useHotkeys } from "../hooks";
import { hasAnswer } from "../utils/hasAnswer";
import { useTranslation } from 'react-i18next';
import { useMuted } from '../sound/soundSettings';

type Props = {
    index: number;
    question: Question;
    onAnswer: (index: number, success: boolean) => void;
}

const MAX_TIMER = 60;
const DEFAULT_AUTHOR_PHOTO = '/author-placeholder.svg';

type PlayStatus = "STOPPED" | "PLAYING" | "PAUSED";

export const SelectedQuestion: React.FC<Props> = ({index, question, onAnswer}) => {
    const { t } = useTranslation();
    const [muted] = useMuted();
    const [authorOpen, setAuthorOpen] = useState(true);
    const [answerVisible, setAnswerVisible] = useState<boolean>(false);
    const [sigStatus, setSigStatus] = useState<PlayStatus>("STOPPED");
    const [gongStatus, setGongStatus] = useState<PlayStatus>("STOPPED");

    const timer = useCountdown(MAX_TIMER, {
        onStart: () => setSigStatus("PLAYING"),
        onExpire: () => setSigStatus("PLAYING"),
    });

    const showAuthor = authorOpen && !!question.author;
    const answerAvailable = hasAnswer(question.answer);

    const handleShowQuestion = useCallback(() => {
        setAuthorOpen(false);
        setGongStatus("PLAYING");
    }, [])

    useEffect(() => {
        setAuthorOpen(true);
    }, [question])

    useHotkeys(showAuthor ? {
        Enter: handleShowQuestion,
        Space: handleShowQuestion,
    } : {
        Space: timer.toggle,
        KeyR: timer.reset,
        KeyA: answerAvailable && (() => setAnswerVisible((v) => !v)),
        Digit1: () => onAnswer(index, true),
        Digit2: () => onAnswer(index, false),
    }, { priority: 1 });

    return (
        <div className="banner author-banner pattern-bg">
            {/* The title goes next to the number for every question type, not only text questions */}
            <h1 className="question-title">
                <span className="question-title-number">{`#${index + 1}`}</span>
                {question.header && <span className="text-break">{question.header}</span>}
            </h1>

            <Timer
                seconds={timer.seconds}
                totalSeconds={timer.totalSeconds}
                isRunning={timer.isRunning}
                onToggle={timer.toggle}
                onReset={timer.reset}
            />

            {showAuthor && question.author &&
                <div className="banner author-banner author-intro pattern-bg flex-center">
                    <img
                        className="question-image author-photo"
                        src={question.author.photo || DEFAULT_AUTHOR_PHOTO}
                        alt="Author_photo"
                        onError={e => {
                            // Guard against a loop if the placeholder itself fails to load
                            if (!e.currentTarget.src.endsWith(DEFAULT_AUTHOR_PHOTO)) {
                                e.currentTarget.src = DEFAULT_AUTHOR_PHOTO;
                            }
                        }}
                    />
                    <div className="question-author-name">
                        <div>{question.author.name}</div>
                        <Button variant="game" icon={ChevronRight} onClick={handleShowQuestion}>
                            {t('common.continue')}
                            <kbd>Enter</kbd>
                        </Button>
                    </div>
                </div>}

            <Sound
                volume={muted ? 0 : 100}
                url="/chgk2_sig1.mp3"
                onFinishedPlaying={() => setSigStatus('STOPPED')}
                playStatus={sigStatus}
            />

            <Sound
                volume={muted ? 0 : 100}
                url="/chgk2_gong.mp3"
                onFinishedPlaying={() => setGongStatus('STOPPED')}
                playStatus={gongStatus}
            />

            <QuestionView question={question} onAnswer={(success) => onAnswer(index, success)} />

            {answerVisible && answerAvailable && question.answer &&
                <Answer answer={question.answer} onClose={() => setAnswerVisible(false)} />
            }

            {answerAvailable &&
                <Button variant="game" icon={answerVisible ? EyeOff : Eye} onClick={() => setAnswerVisible((v) => !v)}>
                    {answerVisible ? t('game.hideAnswer') : t('game.showAnswer')}
                    <kbd>A</kbd>
                </Button>}
            <div>
                <Button variant="game-correct" icon={Check} onClick={() => onAnswer(index, true)}>
                    {t('game.correct')}
                    <kbd>1</kbd>
                </Button>
                <Button variant="game-failed" icon={X} onClick={() => onAnswer(index, false)}>
                    {t('game.wrong')}
                    <kbd>2</kbd>
                </Button>
            </div>
        </div>
    )

}
