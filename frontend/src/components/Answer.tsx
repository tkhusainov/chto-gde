import React from "react";
import { X } from "react-feather";
import { AnswerType } from "../enums";
import { QuestionAnswer } from "../types";
import { Button } from "./ui";
import { ZoomableImage } from "./ZoomableImage";
import { useHotkeys } from "../hooks";
import { useTranslation } from 'react-i18next';
import { useMuted } from '../sound/soundSettings';

type Props = {
    answer: QuestionAnswer;
    onClose: () => void;
}

export const Answer: React.FC<Props> = ({answer, onClose}) => {
    const { t } = useTranslation();
    const [muted] = useMuted();
    useHotkeys({ Escape: onClose }, { priority: 4 });

    return (
        <div className="banner banner-answer flex-center">
            <audio autoPlay={true} muted={muted}>
                <source src="/chgk2_gong.mp3" type="audio/mp3"></source>
            </audio>
            <div>
                <div className="answer-text text-padding text-bg text-break">{answer.description}</div>
                {answer.type === AnswerType.Video && (answer.video || answer.image) &&
                    // The editor saves answer videos in `video`; older data kept them in `image`
                    <video controls className="question-image" src={answer.video || answer.image} />
                }
                {answer.type === AnswerType.Image && answer.image &&
                    <ZoomableImage src={answer.image} className="question-image" alt={t('game.answer')} hotkeyPriority={6} />
                }
                <Button variant="game" icon={X} onClick={onClose}>
                    {t('common.close')}
                    <kbd>Esc</kbd>
                </Button>
            </div>
        </div>
    );
}
