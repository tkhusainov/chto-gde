import { fireEvent, render, screen } from '@testing-library/react';
import { Game } from './Game';
import { Question } from '../types';
import { QuestionType } from '../enums';

// The real wheel draws on a canvas, which jsdom lacks: this one lands where the test tells it to
jest.mock('./Wheel', () => {
  const { createElement } = require('react');
  return {
    Wheel: ({ onSpinEnded, answeredQuestions, selectedQuestion }: any) =>
      createElement('div', { 'data-testid': 'wheel', 'data-played': answeredQuestions.join(','), 'data-selected': selectedQuestion },
        [1, 2, 3, 4, 5].map((n) => createElement('button', { key: n, onClick: () => onSpinEnded(n - 1) }, `land on ${n}`))),
  };
});

// The question screen with only its answer buttons
jest.mock('./SelectedQuestion', () => {
  const { createElement } = require('react');
  return {
    SelectedQuestion: ({ index, onAnswer }: any) =>
      createElement('div', { 'data-testid': 'question' },
        createElement('button', { onClick: () => onAnswer(index, true) }, 'correct'),
        createElement('button', { onClick: () => onAnswer(index, false) }, 'wrong')),
  };
});

jest.mock('../sound/effects', () => ({ playCorrect: jest.fn(), playWrong: jest.fn() }));
const effects = jest.requireMock('../sound/effects');

const questions: Question[] = [1, 2, 3, 4, 5].map((n) => ({ id: String(n), type: QuestionType.Text, header: `Q${n}` }));

function setup() {
  const onWin = jest.fn();
  const onLose = jest.fn();
  render(<Game questions={questions} onWin={onWin} onLose={onLose} onPause={jest.fn()} />);
  return { onWin, onLose };
}

const wheel = () => screen.getByTestId('wheel');
const played = () => wheel().dataset.played;
const selected = () => Number(wheel().dataset.selected);
const experts = () => screen.getByTestId('score-experts').textContent;
const viewers = () => screen.getByTestId('score-viewers').textContent;
const press = (code: string) => fireEvent.keyDown(window, { code });
const openEnvelope = () => fireEvent.click(screen.getByRole('button', { name: /Открыть конверт/ }));

function play(n: number, answer: 'correct' | 'wrong') {
  fireEvent.click(screen.getByText(`land on ${n}`));
  openEnvelope();
  fireEvent.click(screen.getByText(answer));
}

describe('Game', () => {
  beforeEach(() => {
    sessionStorage.clear();
    jest.clearAllMocks();
  });

  it('plays a different sound for a right and a wrong answer', () => {
    setup();
    play(1, 'correct');
    expect(effects.playCorrect).toHaveBeenCalledTimes(1);
    expect(effects.playWrong).not.toHaveBeenCalled();
    play(2, 'wrong');
    expect(effects.playWrong).toHaveBeenCalledTimes(1);
  });

  it('animates a score only when it changes', () => {
    setup();
    expect(screen.getByTestId('score-experts')).not.toHaveClass('score-bump');
    play(1, 'correct');
    expect(screen.getByTestId('score-experts')).toHaveClass('score-bump');
    expect(screen.getByTestId('score-viewers')).not.toHaveClass('score-bump');
  });

  it('counts a question as played only once its envelope is opened', () => {
    setup();
    fireEvent.click(screen.getByText('land on 3'));
    expect(selected()).toBe(2);
    expect(screen.getByText('Вопрос #3')).toBeInTheDocument();
    expect(played()).toBe('');

    openEnvelope();
    expect(played()).toBe('2');
    expect(screen.getByTestId('question')).toBeInTheDocument();
  });

  it('scores the answers and clears the selection', () => {
    setup();
    play(1, 'correct');
    play(2, 'wrong');
    expect(experts()).toBe('1');
    expect(viewers()).toBe('1');
    expect(selected()).toBe(-1);
    expect(screen.queryByTestId('question')).not.toBeInTheDocument();
  });

  it('does not take a point away when an answered question is answered correctly again', () => {
    setup();
    play(1, 'correct');
    play(1, 'correct');
    expect(experts()).toBe('1');
  });

  it('moves a point to the other side when the answer changes', () => {
    setup();
    play(1, 'correct');
    play(1, 'wrong');
    expect(experts()).toBe('0');
    expect(viewers()).toBe('1');
  });

  it('skips played questions with the arrow keys', () => {
    setup();
    play(1, 'correct');
    play(2, 'wrong');
    play(5, 'correct');

    press('ArrowUp');
    expect(selected()).toBe(2);
    press('ArrowUp');
    expect(selected()).toBe(3);
    // No unplayed question further up: the selection stays
    press('ArrowUp');
    expect(selected()).toBe(3);
    press('ArrowDown');
    expect(selected()).toBe(2);
  });

  it('starts the arrow selection from either end', () => {
    setup();
    press('ArrowDown');
    expect(selected()).toBe(4);
  });

  it('opens the selected question with Enter', () => {
    setup();
    press('ArrowUp');
    press('Enter');
    expect(screen.getByTestId('question')).toBeInTheDocument();
    expect(played()).toBe('0');
  });

  it('takes back the last answer with undo, and the question can be opened again', () => {
    setup();
    play(2, 'correct');
    expect(experts()).toBe('1');

    fireEvent.click(screen.getByRole('button', { name: /Отменить/ }));
    expect(experts()).toBe('0');
    expect(selected()).toBe(1);

    press('Enter');
    fireEvent.click(screen.getByText('wrong'));
    expect(viewers()).toBe('1');
  });

  it('ends the game when one side has the majority', () => {
    const { onWin, onLose } = setup();
    play(1, 'correct');
    play(2, 'correct');
    expect(onWin).not.toHaveBeenCalled();
    play(3, 'correct');
    expect(onWin).toHaveBeenCalledTimes(1);
    expect(onLose).not.toHaveBeenCalled();
  });

  it('lets the viewers win too', () => {
    const { onWin, onLose } = setup();
    play(1, 'wrong');
    play(2, 'wrong');
    play(3, 'wrong');
    expect(onLose).toHaveBeenCalledTimes(1);
    expect(onWin).not.toHaveBeenCalled();
  });
});
