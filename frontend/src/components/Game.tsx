import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Mail, Pause, RotateCcw } from "react-feather";
import { Question } from "../types";
import { Wheel } from "./Wheel";
import { SelectedQuestion } from "./SelectedQuestion";
import { uniq, without } from "lodash";
import { useGameProgress, useHotkeys } from "../hooks";
import { GameProgress } from "../hooks/useGameProgress";
import { Button } from "./ui";
import { useTranslation } from 'react-i18next';
import { ScoreValue } from "./ScoreValue";
import { EnvelopeReveal } from "./EnvelopeReveal";
import { playCorrect, playWrong } from "../sound/effects";

// REACT_APP_SPIN_DURATION_MS shortens the spin for local runs (see .env.development)
const SPIN_DURATION = process.env.REACT_APP_DEV_MODE === 'true' ? 25 : Number(process.env.REACT_APP_SPIN_DURATION_MS) || 25000;

type Props = {
    questions: Question[];
    // Where to keep progress so a page reload doesn't reset the game; omit to disable
    storageKey?: string;
    // Hotkeys are off while a banner (start, pause, result) covers the game
    hotkeysEnabled?: boolean;
    onWin: () => void;
    onLose: () => void;
    onPause: () => void;
};

export type GameHandle = {
    canUndo: boolean;
    undo: () => void;
    // Something to lose: a question was selected or played (also after a page reload restored it)
    hasProgress: boolean;
    // Forgets the saved progress, so the next visit starts a new game
    resetProgress: () => void;
};

export const Game = forwardRef<GameHandle, Props>(({questions, storageKey, hotkeysEnabled = true, onWin, onLose, onPause}, ref) => {
    const { t } = useTranslation();

    const pointsToResult = Math.ceil(questions.length / 2);

    const [progress, setProgress, clearProgress] = useGameProgress(storageKey, questions.length);
    const {answeredIndexes, failedIndexes, selectedQuestionIndex, completedQuestions} = progress;

    // Snapshots taken before each answer, so a misclick on the correct/wrong buttons can be taken back
    const [history, setHistory] = useState<GameProgress[]>([]);

    const setSelectedQuestionIndex = useCallback((update: number | ((prev: number) => number)) => {
        setProgress((p) => ({
            ...p,
            selectedQuestionIndex: typeof update === 'function' ? update(p.selectedQuestionIndex) : update,
        }));
    }, [setProgress]);

    const [activeQuestion, setActiveQuestion] = useState<Question>();

    // A question counts as played once its envelope is opened: until then the wheel can land on it again
    // Counts the opened envelopes: each one plays the opening animation once
    const [envelopes, setEnvelopes] = useState(0);

    const openQuestion = useCallback(() => {
        if (selectedQuestionIndex >= 0) {
            setActiveQuestion(questions[selectedQuestionIndex]);
            setEnvelopes((n) => n + 1);
            // uniq: after an undo the question is opened again and must not be counted twice, Wheel compares the length
            setProgress((p) => ({...p, completedQuestions: uniq([...p.completedQuestions, selectedQuestionIndex])}));
        }
    }, [questions, selectedQuestionIndex, setProgress]);

    // Steps to the next question in that direction that hasn't been played; stays put if there is none
    const moveSelection = useCallback((delta: 1 | -1) => {
        setProgress((p) => {
            const from = p.selectedQuestionIndex >= 0 ? p.selectedQuestionIndex : (delta > 0 ? -1 : questions.length);
            for (let i = from + delta; i >= 0 && i < questions.length; i += delta) {
                if (!p.completedQuestions.includes(i)) {
                    return {...p, selectedQuestionIndex: i};
                }
            }
            return p;
        });
    }, [setProgress, questions.length]);

    const handleAnswer = useCallback((index: number, success: boolean) => {
        if (success) {
            playCorrect();
        } else {
            playWrong();
        }
        setHistory((h) => [...h, progress]);
        setProgress((p) => ({
            ...p,
            // Sets the result rather than toggling it: answering an answered question again must not take its point away.
            // A misclick is taken back with undo
            answeredIndexes: success ? uniq([...p.answeredIndexes, index]) : without(p.answeredIndexes, index),
            failedIndexes: success ? without(p.failedIndexes, index) : uniq([...p.failedIndexes, index]),
            selectedQuestionIndex: -1,
        }));
        setActiveQuestion(undefined);
    }, [progress, setProgress]);

    const undo = useCallback(() => {
        const previous = history[history.length - 1];
        if (!previous) {
            return;
        }
        setHistory((h) => h.slice(0, -1));
        // The question comes back as selected, so the host can open it again
        setProgress(previous);
        setActiveQuestion(undefined);
    }, [history, setProgress]);

    const hasProgress = completedQuestions.length > 0 || selectedQuestionIndex >= 0;
    useImperativeHandle(ref, () => ({ canUndo: history.length > 0, undo, hasProgress, resetProgress: clearProgress }),
        [history.length, undo, hasProgress, clearProgress]);

    // Report the result once per crossing of the threshold, not again after an undo re-renders
    const reported = useRef(false);
    useEffect(() => {
        const finished = answeredIndexes.length >= pointsToResult || failedIndexes.length >= pointsToResult;
        if (!finished) {
            reported.current = false;
            return;
        }
        if (reported.current) {
            return;
        }
        reported.current = true;
        clearProgress();
        if (answeredIndexes.length >= pointsToResult) {
            onWin();
        } else {
            onLose();
        }
    }, [answeredIndexes, failedIndexes, pointsToResult, onLose, onWin, clearProgress]);

    useHotkeys({
        ArrowUp: () => moveSelection(1),
        ArrowDown: () => moveSelection(-1),
        Enter: !activeQuestion && selectedQuestionIndex >= 0 && openQuestion,
        KeyU: history.length > 0 && undo,
        KeyP: onPause,
    }, { enabled: hotkeysEnabled && !activeQuestion });

    return (
        <div>
            <div className="scoreboard">
                <div>{t('game.experts')}</div>
                <div>{t('game.viewers')}</div>
                <ScoreValue className="score-board-item expert" testId="score-experts" value={answeredIndexes.length} />
                <ScoreValue className="score-board-item viewer" testId="score-viewers" value={failedIndexes.length} />
            </div>

            <div className="wheel-wrapper">
                {selectedQuestionIndex >= 0 &&
                <div className="flex-center wheel-question">
                    {t('game.questionNumber', { number: selectedQuestionIndex + 1 })}
                    <Button variant="game" icon={Mail} onClick={openQuestion}>
                        {t('game.openEnvelope')}
                        <kbd>Enter</kbd>
                    </Button>
                </div>}
                <Wheel
                    answeredQuestions={completedQuestions}
                    selectedQuestion={selectedQuestionIndex}
                    questionLength={questions.length}
                    spinDuration={SPIN_DURATION}
                    hotkeysEnabled={hotkeysEnabled && !activeQuestion}
                    onSpinEnded={setSelectedQuestionIndex}
                />
            </div>

            {activeQuestion &&
                <SelectedQuestion question={activeQuestion} index={selectedQuestionIndex} onAnswer={handleAnswer} />
            }
            {activeQuestion && envelopes > 0 && <EnvelopeReveal key={envelopes} />}

            <div className="buttons-in-game">
                {history.length > 0 &&
                    <Button variant="game" icon={RotateCcw} onClick={undo} title={t('game.undoLast')}>
                        {t('game.undo')}
                        <kbd>U</kbd>
                    </Button>}
                <Button variant="game" icon={Pause} onClick={onPause}>
                    {t('game.pause')}
                    <kbd>P</kbd>
                </Button>
            </div>
        </div>
    )
});
