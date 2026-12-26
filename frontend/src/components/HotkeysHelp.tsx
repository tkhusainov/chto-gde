import { Modal } from './ui';

const KEYS: [string, string][] = [
  ['S', 'Вращать / остановить волчок'],
  ['Enter', 'Открыть конверт / продолжить'],
  ['Пробел', 'Старт / пауза таймера'],
  ['R', 'Сбросить таймер'],
  ['A', 'Показать / скрыть ответ'],
  ['1', 'Ответили правильно'],
  ['2', 'Ошибка'],
  ['Z', 'Увеличить картинку'],
  ['U', 'Отменить последний ответ'],
  ['P', 'Музыкальная пауза'],
  ['F', 'Полноэкранный режим'],
  ['↑ / ↓', 'Выбрать вопрос вручную'],
  ['?', 'Эта подсказка'],
  ['Esc', 'Закрыть окно'],
];

export function HotkeysHelp({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Горячие клавиши" onClose={onClose}>
      <table className="hotkeys-table">
        <tbody>
          {KEYS.map(([key, action]) => (
            <tr key={key}>
              <td><kbd>{key}</kbd></td>
              <td>{action}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Modal>
  );
}
