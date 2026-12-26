import { QuestionType } from "../enums";
import { Question } from "../types";
import { BlitzView } from "./BlitzView";
import { ZoomableImage } from "./ZoomableImage";
import { useTranslation } from 'react-i18next';
import { useMuted } from '../sound/soundSettings';

type Props = {
    question: Question;
    onAnswer?: (success: boolean) => void;
}

export const QuestionView: React.FC<Props> = ({question, onAnswer}) => {
    const { t } = useTranslation();
    const [muted] = useMuted();

    if (question.type === QuestionType.Image) {
        return (
            <div className="flex-center flex-column my-2">
                <div className="text-padding text-break my-2">{question.description}</div>
                {question.image &&
                    <ZoomableImage src={question.image} className="question-view-image" alt={t('game.questionImage')} />}
            </div>
        )
    }

    if (question.type === QuestionType.Video) {
        return (
            <div className="flex-center flex-column my-2">
                <div className="text-padding text-break my-2">{question.description}</div>
                {/* The editor saves question videos in `video`; older data kept them in `image` */}
                <video controls className="question-view-video" src={question.video || question.image} />
            </div>
        )
    }

    if (question.type === QuestionType.BlackBox) {
        return (
            <div>
                <p className="text-padding text-break">{question.description}</p>
                <audio controls muted={muted}>
                    <source src="/yashik.mp3" type="audio/mp3"></source>
                </audio>
            </div>
        )
    }

    if (question.type === QuestionType.Blitz) {
        return (
            <BlitzView question={question} onAnswer={onAnswer} />
        )
    }

    if (question.type === QuestionType.Text) {
        return (
            <div className="flex-center flex-column my-2">
                <div className="text-padding text-break my-2">{question.description}</div>
            </div>
        )
    }

    return (
        <div>
            <h1>{t('game.unknownQuestionType')}</h1>
        </div>
    )
}