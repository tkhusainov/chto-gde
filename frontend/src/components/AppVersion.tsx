import { useTranslation } from 'react-i18next';
import { APP_VERSION, BUILD_TIME, COMMIT_SHA } from '../buildInfo';

// Version, commit and deploy date in the corner of the home page
export function AppVersion() {
  const { t, i18n } = useTranslation();
  if (!APP_VERSION) {
    return null;
  }
  const date = BUILD_TIME
    ? BUILD_TIME.toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' })
    : null;
  const parts = [t('appVersion.version', { version: APP_VERSION }), COMMIT_SHA, date ?? t('appVersion.devServer')].filter(Boolean);
  const title = [
    t('appVersion.titleVersion', { version: APP_VERSION }),
    COMMIT_SHA && t('appVersion.titleCommit', { commit: COMMIT_SHA }),
    date ? t('appVersion.titleDeployed', { date }) : t('appVersion.titleDevServer'),
  ].filter(Boolean).join('\n');
  return (
    <div className="app-version" title={title}>
      {parts.join(' · ')}
    </div>
  );
}
