import { Link } from '@tanstack/react-router';
import { ArrowLeft, Share } from 'lucide-react';
import { useState } from 'react';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { useToast } from '../../components/ui/Toast.tsx';
import { readEnv } from '../../device/detect.ts';
import { installTarget, isIos } from '../../device/install.ts';
import { t } from '../../i18n/index.ts';
import { useOnline } from '../../pwa/online.ts';
import { dismissInstallGuide } from '../../pwa/install-dismiss.ts';
import { promptInstall, useInstallPromptAvailable } from '../../pwa/install-prompt.ts';

/** Guía de instalación diferenciada por dispositivo (CA-67 a CA-69): Android, iPhone/iPad y computador. */
export function InstallGuidePage() {
  const online = useOnline();
  const toast = useToast();
  const target = installTarget(readEnv());
  const promptReady = useInstallPromptAvailable();
  const [failed, setFailed] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  async function install() {
    setFailed(false);
    if ((await promptInstall()) === 'failed') setFailed(true);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast(t('common.copied'));
    } catch {
      toast(t('common.copyFailed'));
    }
  }

  const installButton = (
    <>
      <Button disabled={!online || !promptReady} onClick={() => void install()} aria-describedby={online ? undefined : 'install-offline'}>
        {t('install.android.cta')}
      </Button>
    </>
  );

  return (
    <div>
      <div className="top">
        <Link to="/" className="ib" aria-label={t('common.back')}>
          <ArrowLeft aria-hidden="true" />
        </Link>
        <PageTitle className="h-s">{t('install.title')}</PageTitle>
        <span />
      </div>

      {target === 'installed' ? (
        <section className="card stack" aria-labelledby="install-done">
          <h2 className="h-m" id="install-done">
            {t('install.done.title')}
          </h2>
          <p className="muted">{t('install.done.body')}</p>
          <Link to="/" className="btn m">
            {t('install.done.cta')}
          </Link>
        </section>
      ) : (
        <div className="stack">
          {online ? null : (
            <Notice tone="warn">
              <span id="install-offline">{t('install.offline')}</span>
            </Notice>
          )}

          {target === 'android' ? (
            <>
              <p>{t('install.android.lead')}</p>
              {promptReady ? installButton : null}
              {failed ? (
                <Notice tone="danger" title={t('install.android.fail.title')}>
                  <span>{t('install.android.fail.body')}</span>
                </Notice>
              ) : null}
              {promptReady ? <p className="muted sm">{t('install.android.alt')}</p> : null}
              {promptReady ? null : (
                <ol className="steps">
                  <li>{t('install.android.s1')}</li>
                  <li>{t('install.android.s2')}</li>
                  <li>{t('install.android.s3')}</li>
                </ol>
              )}
            </>
          ) : null}

          {target === 'ios-safari' ? (
            <>
              <p>{t('install.ios.lead')}</p>
              <ol className="steps">
                <li>
                  {t('install.ios.s1')} <Share size={18} aria-label="Compartir" className="inline-icon" /> {t('install.ios.s1b')}
                </li>
                <li>{t('install.ios.s2')}</li>
                <li>{t('install.ios.s3')}</li>
              </ol>
            </>
          ) : null}

          {target === 'ios-browser' ? (
            <Notice tone="warn" title={t('install.ios.browser.title')}>
              <span>{t('install.ios.browser.body')}</span>
              <Button variant="secondary" size="m" onClick={() => void copyLink()}>
                {t('install.copyLink')}
              </Button>
            </Notice>
          ) : null}

          {target === 'desktop' ? (
            <>
              <p>{t('install.desktop.lead')}</p>
              {promptReady ? installButton : null}
              <p className="muted">{t('install.desktop.body')}</p>
            </>
          ) : null}

          {isIos(target) ? (
            <Notice tone="info" title={t('install.ios.limits.title')}>
              <span>{t('install.ios.limits.body')}</span>
            </Notice>
          ) : null}

          <Link to="/ejercicios" search={{ gym: 1 }} className="btn sec m">
            {t('install.next')}
          </Link>
          <Button
            variant="text"
            size="m"
            onClick={() => {
              dismissInstallGuide(localStorage);
              setDismissed(true);
            }}
          >
            {t('install.dismiss')}
          </Button>
          <p className="hint" role="status">{dismissed ? t('install.dismissed') : null}</p>
        </div>
      )}
    </div>
  );
}
