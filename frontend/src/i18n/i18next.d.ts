import 'i18next';
import ru from './locales/ru.json';

// Type-checks translation keys against the default locale
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof ru };
  }
}
