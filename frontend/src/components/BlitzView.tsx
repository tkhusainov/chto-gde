import React, { useCallback, useState } from "react";
import { Play } from "react-feather";
import { Question, SubQuestion } from "../types";
import { BlitzSubView } from "./BlitzSubView";
import { Button } from "./ui";
import { useHotkeys } from "../hooks";
import { useTranslation } from 'react-i18next';

type Props = {
    question: Question;
    onAnswer?: (success: boolean) => void;
}

export const BlitzView: React.FC<Props> = ({question, onAnswer}) => {
    const { t } = useTranslation();
    const [selectedSubQuestionIndex, setSelectedSubQuestionIndex] = useState(-1);

    const selectedSubQuestion: SubQuestion | undefined = question.subQuestions?.[selectedSubQuestionIndex];

    const handleAnswer = useCallback((success: boolean) => {
        if (success) {
            if (selectedSubQuestionIndex + 1 === question.subQuestions?.length) {
                onAnswer?.(true);
            } else {
                setSelectedSubQuestionIndex((prev) => prev + 1);
            }
        } else {
            onAnswer?.(false);
        }
    }, [onAnswer, selectedSubQuestionIndex, question.subQuestions]);

    const start = useCallback(() => setSelectedSubQuestionIndex(0), []);

    useHotkeys({ Enter: start }, { priority: 2, enabled: !selectedSubQuestion });

    return (
        <div>
            <h1>{question.header}</h1>
            <p>{question.description}</p>

            <Button variant="game" icon={Play} onClick={start}>
                {t('common.start')}
                <kbd>Enter</kbd>
            </Button>

            {selectedSubQuestion &&
                <BlitzSubView 
                    // A new sub-question starts with a fresh timer and a hidden answer
                    key={selectedSubQuestionIndex}
                    question={selectedSubQuestion} 
                    index={selectedSubQuestionIndex} 
                    maxIndex={question.subQuestions?.length || 0} 
                    onAnswer={handleAnswer}
                />
            }
        </div>
    )
}
