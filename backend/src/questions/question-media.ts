import { BadRequestException } from '@nestjs/common';
import { IMAGE_MAX_BYTES, VIDEO_MAX_BYTES } from '../config/constants';

// Media is stored as data URLs; measure the decoded payload, not the base64 text
function mediaBytes(value: string): number {
  const comma = value.startsWith('data:') ? value.indexOf(',') : -1;
  if (comma === -1) {
    return Buffer.byteLength(value);
  }
  const b64 = value.slice(comma + 1);
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - padding;
}

function check(value: unknown, maxBytes: number, label: string): void {
  if (typeof value === 'string' && mediaBytes(value) > maxBytes) {
    throw new BadRequestException(`${label} не должно превышать ${maxBytes / 1024 / 1024} МБ`);
  }
}

function checkBlock(block: any, prefix: string): void {
  if (!block || typeof block !== 'object') {
    return;
  }
  check(block.image, IMAGE_MAX_BYTES, `${prefix}Изображение`);
  check(block.video, VIDEO_MAX_BYTES, `${prefix}Видео`);
  check(block.answer?.image, IMAGE_MAX_BYTES, `${prefix}Изображение ответа`);
  check(block.answer?.video, VIDEO_MAX_BYTES, `${prefix}Видео ответа`);
}

export function validateQuestionMedia(data: Record<string, any>): void {
  checkBlock(data, '');
  check(data.author?.photo, IMAGE_MAX_BYTES, 'Фото автора');
  if (Array.isArray(data.subQuestions)) {
    data.subQuestions.forEach((sub, i) => checkBlock(sub, `Подвопрос ${i + 1}: `));
  }
}
