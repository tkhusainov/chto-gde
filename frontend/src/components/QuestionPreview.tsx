import { createPortal } from 'react-dom';
import { X } from 'react-feather';
import { Question } from '../types';
import { SelectedQuestion } from './SelectedQuestion';
import { Button } from './ui';
import { useHotkeys } from '../hooks';

type Props = {
  question: Question;
  index: number;
  onClose: () => void;
};

// Shows a question the way the game does, with all its buttons and hotkeys working
export function QuestionPreview({ question, index, onClose }: Props) {
  // Priority 0: an open answer (priority 4) takes Esc first
  useHotkeys({ Escape: onClose });

  return createPortal(
    <div className="question-preview">
      <SelectedQuestion question={question} index={index} onAnswer={onClose} />
      <Button variant="ghost" size="md" icon={X} className="question-preview-close" onClick={onClose}>
        Закрыть предпросмотр
      </Button>
    </div>,
    document.body,
  );
}
