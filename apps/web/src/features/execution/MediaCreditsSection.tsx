import { t } from '../../i18n/index.ts';
import { creditLinks, creditText } from './credit.ts';
import { useMediaManifest } from './manifest.ts';

/** Créditos › Demostraciones (CA-110, D7): sale del manifiesto del bundle, así que se ve sin conexión. */
export function MediaCreditsSection() {
  const loaded = useMediaManifest();
  if (!loaded) return null;
  const { manifest } = loaded;
  const items = manifest.items.filter((it) => it.status === 'active');
  if (items.length === 0) return <p className="muted">{t('credits.media.none')}</p>;

  const creditOf = (id: string) => manifest.credits.find((c) => c.id === id);
  const withClip = items.flatMap((it) => {
    const clip = it.files.find((f) => f.role === 'clip');
    const credit = creditOf(it.creditId);
    return clip && credit ? [{ nameEn: it.nameEn, clip, credit }] : [];
  });
  const hasPoses = items.some((it) => !it.files.some((f) => f.role === 'clip'));
  const hasCdc = withClip.some((c) => c.credit.licenseName === 'Public domain');

  return (
    <section className="card credits-media" aria-labelledby="credits-media-title">
      <h2 className="h-s" id="credits-media-title">
        {t('credits.media.title')}
      </h2>
      <p>{t('credits.media.intro')}</p>
      <p>{t('credits.media.notApache')}</p>
      {hasPoses ? <p>{t('credits.media.poses')}</p> : null}
      {withClip.length > 0 ? (
        <>
          <p>{t('credits.media.clips')}</p>
          <ul className="stack">
            {withClip.map(({ nameEn, clip, credit }) => (
              <li key={clip.file}>
                <p className="sm">
                  {creditText({ nameEn, clip, credit })}{' '}
                  <span style={{ whiteSpace: 'nowrap' }}>
                    {creditLinks(credit).map((link) => (
                      <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" style={{ marginRight: 'var(--s2)' }}>
                        {link.label}
                      </a>
                    ))}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {hasCdc ? <p>{t('credits.media.cdc')}</p> : null}
      <p className="muted">{t('credits.media.endorse')}</p>
    </section>
  );
}
