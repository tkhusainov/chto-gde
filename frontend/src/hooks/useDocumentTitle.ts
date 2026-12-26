import { useEffect } from 'react';

const APP_TITLE = 'Что? Где? Когда?';

// Sets the browser tab title; pass null while the page data is still loading
export function useDocumentTitle(title: string | null | undefined) {
  useEffect(() => {
    document.title = title ? `${title} — ${APP_TITLE}` : APP_TITLE;
  }, [title]);
}
