import { HttpStatus } from '@nestjs/common';
import { AppException, ErrorParams } from '../common/app-exception';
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

type MediaField = 'image' | 'video' | 'answerImage' | 'answerVideo' | 'authorPhoto';

function check(value: unknown, maxBytes: number, field: MediaField, context: ErrorParams = {}): void {
  if (typeof value === 'string' && mediaBytes(value) > maxBytes) {
    throw new AppException(HttpStatus.BAD_REQUEST, 'MEDIA_TOO_LARGE', { ...context, field, maxMb: maxBytes / 1024 / 1024 });
  }
}

function checkBlock(block: any, context: ErrorParams = {}): void {
  if (!block || typeof block !== 'object') {
    return;
  }
  check(block.image, IMAGE_MAX_BYTES, 'image', context);
  check(block.video, VIDEO_MAX_BYTES, 'video', context);
  check(block.answer?.image, IMAGE_MAX_BYTES, 'answerImage', context);
  check(block.answer?.video, VIDEO_MAX_BYTES, 'answerVideo', context);
}

export function validateQuestionMedia(data: Record<string, any>): void {
  checkBlock(data);
  check(data.author?.photo, IMAGE_MAX_BYTES, 'authorPhoto');
  if (Array.isArray(data.subQuestions)) {
    data.subQuestions.forEach((sub, i) => checkBlock(sub, { subQuestion: i + 1 }));
  }
}
