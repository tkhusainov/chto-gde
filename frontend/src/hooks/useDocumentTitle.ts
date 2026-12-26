import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

// Sets the browser tab title; pass null while the page data is still loading
export function useDocumentTitle(title: string | null | undefined) {
  const { t } = useTranslation();
  const appTitle = t('app.title');
  useEffect(() => {
    document.title = title ? `${title} — ${appTitle}` : appTitle;
  }, [title, appTitle]);
}
