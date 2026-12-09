import { useCallback, useEffect, useState } from "react";
import { Question } from "../types";
import { Wheel } from "./Wheel";
import { SelectedQuestion } from "./SelectedQuestion";
import { uniq, without, xor } from "lodash";
import { useGameProgress } from "../hooks";

const SPIN_DURATION = process.env.REACT_APP_DEV_MODE === 'true' ? 25 : 25000;

type Props = {
    questions: Question[];
    // Where to keep progress so a page reload doesn't reset the game; omit to disable
    storageKey?: string;
    onWin: () => void;
    onLose: () => void;
    onPause: () => void;
};

export const Game: React.FC<Props> = ({questions, storageKey, onWin, onLose, onPause}) => {

    const pointsToResult = Math.ceil(questions.length / 2);

    const [progress, setProgress, clearProgress] = useGameProgress(storageKey, questions.length);
    const {answeredIndexes, failedIndexes, selectedQuestionIndex, completedQuestions} = progress;

    const setAnsweredIndexes = useCallback((update: (prev: number[]) => number[]) => {
        setProgress((p) => ({...p, answeredIndexes: update(p.answeredIndexes)}));
    }, [setProgress]);
    const setFailedIndexes = useCallback((update: (prev: number[]) => number[]) => {
        setProgress((p) => ({...p, failedIndexes: update(p.failedIndexes)}));
    }, [setProgress]);
    const setSelectedQuestionIndex = useCallback((update: number | ((prev: number) => number)) => {
        setProgress((p) => ({
            ...p,
            selectedQuestionIndex: typeof update === 'function' ? update(p.selectedQuestionIndex) : update,
        }));
    }, [setProgress]);

    const [activeQuestion, setActiveQuestion] = useState<Question>();

    const openQuestion = useCallback(() => {
        setActiveQuestion(questions[selectedQuestionIndex]);
    }, [questions, selectedQuestionIndex]);

    const handleKeyUp = useCallback(({code}: {code: string}) => {
        if (code === 'ArrowUp') {
            setSelectedQuestionIndex((prev) => prev + 1);
        } else if (code === 'ArrowDown') {
            setSelectedQuestionIndex((prev) => prev - 1);
        }
    }, [setSelectedQuestionIndex]);

    const handleAnswer = useCallback((index: number, success: boolean) => {
        if (success) {
            setAnsweredIndexes((prev) => xor(prev, [index]));
            setFailedIndexes((prev) => without(prev, index));
        } else {
            setFailedIndexes((prev) => xor(prev, [index]));
            setAnsweredIndexes((prev) => without(prev, index));
        }
        setActiveQuestion(undefined);
        setSelectedQuestionIndex(-1);
    }, [setAnsweredIndexes, setFailedIndexes, setSelectedQuestionIndex]);

    useEffect(() => {
        if (selectedQuestionIndex >= 0) {
            // uniq: a restored selection must not be counted twice, Wheel compares the length
            setProgress((p) => ({...p, completedQuestions: uniq([...p.completedQuestions, selectedQuestionIndex])}));
        }
    }, [selectedQuestionIndex, setProgress]);

    useEffect(() => {
        if (answeredIndexes.length >= pointsToResult) {
            clearProgress();
            onWin();
        } 
        if (failedIndexes.length >= pointsToResult) {
            clearProgress();
            onLose();
        }
    }, [answeredIndexes, failedIndexes, pointsToResult, onLose, onWin, clearProgress]);

    useEffect(() => {
        window.addEventListener('keyup', handleKeyUp);
        return () => window.removeEventListener('keyup', handleKeyUp);
    }, [handleKeyUp]);

    
    return (
        <div>
            <div className="scoreboard">
                <div>{'ЗНАТОКИ'}</div>
                <div>{'ТЕЛЕЗРИТЕЛИ'}</div>
                <div className="score-board-item expert">{answeredIndexes.length}</div>
                <div className="score-board-item viewer">{failedIndexes.length}</div>
            </div>

            <div className="wheel-wrapper">
                {selectedQuestionIndex >= 0 &&
                <div className="flex-center">
                    {`Вопрос #${selectedQuestionIndex}`}
                    <button className="answer-btn" onClick={openQuestion}>Открыть конверт</button>
                </div>}
                <Wheel 
                    answeredQuestions={completedQuestions} 
                    questionLength={questions.length} 
                    spinDuration={SPIN_DURATION} 
                    onSpinEnded={setSelectedQuestionIndex} 
                />
            </div>

            {activeQuestion &&
                <SelectedQuestion question={activeQuestion} index={selectedQuestionIndex} onAnswer={handleAnswer} />
            }

            <div className="buttons-in-game">
                <button className="answer-btn" onClick={onPause}>{'Пауза'}</button>
            </div>
        </div>
    )
} 