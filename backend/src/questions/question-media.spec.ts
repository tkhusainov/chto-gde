import { validateQuestionMedia } from './question-media';
import { AppException } from '../common/app-exception';
import { IMAGE_MAX_BYTES, VIDEO_MAX_BYTES } from '../config/constants';

// A data URL whose decoded payload is exactly `bytes` long
function dataUrl(bytes: number, mime = 'image/png'): string {
  return `data:${mime};base64,${Buffer.alloc(bytes).toString('base64')}`;
}

function errorOf(fn: () => void): any {
  try {
    fn();
  } catch (e) {
    return e;
  }
  return undefined;
}

describe('validateQuestionMedia', () => {
  it('accepts media up to the limit, measured by the decoded size', () => {
    expect(() => validateQuestionMedia({ image: dataUrl(IMAGE_MAX_BYTES) })).not.toThrow();
    expect(() => validateQuestionMedia({ video: dataUrl(VIDEO_MAX_BYTES, 'video/mp4') })).not.toThrow();
  });

  it('rejects an image over the limit and names the field', () => {
    const e = errorOf(() => validateQuestionMedia({ image: dataUrl(IMAGE_MAX_BYTES + 1) }));
    expect(e).toBeInstanceOf(AppException);
    expect(e.getResponse()).toMatchObject({ code: 'MEDIA_TOO_LARGE', params: { field: 'image', maxMb: 5 } });
  });

  it('checks the answer media and the author photo', () => {
    expect(errorOf(() => validateQuestionMedia({ answer: { video: dataUrl(VIDEO_MAX_BYTES + 1) } })).getResponse())
      .toMatchObject({ params: { field: 'answerVideo', maxMb: 7 } });
    expect(errorOf(() => validateQuestionMedia({ author: { photo: dataUrl(IMAGE_MAX_BYTES + 1) } })).getResponse())
      .toMatchObject({ params: { field: 'authorPhoto' } });
  });

  it('says which blitz sub-question is too large, counting from 1', () => {
    const e = errorOf(() => validateQuestionMedia({ subQuestions: [{}, { answer: { image: dataUrl(IMAGE_MAX_BYTES + 1) } }] }));
    expect(e.getResponse()).toMatchObject({ params: { field: 'answerImage', subQuestion: 2 } });
  });

  it('ignores fields that are not strings', () => {
    expect(() => validateQuestionMedia({ image: null, answer: null, subQuestions: [null] })).not.toThrow();
  });
});
