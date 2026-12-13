import type { MediaCredit } from '@app/shared';
import { t } from '../../i18n/index.ts';
import { creditLinks, creditText, POSES_SOURCE_ID } from './credit.ts';
import { useMediaManifest } from './manifest.ts';

/** Créditos › Demostraciones (CA-110, D7): sale del manifiesto del bundle, así que se ve sin conexión. */
export function MediaCreditsSection() {
  const loaded = useMediaManifest();
  if (!loaded) return null;
  const { manifest } = loaded;
  const items = manifest.items.filter((it) => it.status === 'active');
  if (items.length === 0) return <p className="muted">{t('credits.media.none')}</p>;

  const creditOf = (id: string) => manifest.credits.find((c) => c.id === id);
  const poses = items.filter((it) => it.sourceId === POSES_SOURCE_ID);
  const posesCredit = poses[0] ? creditOf(poses[0].creditId) : undefined;
  const others = items.flatMap((it) => {
    const credit = creditOf(it.creditId);
    return it.sourceId !== POSES_SOURCE_ID && credit ? [{ key: `${it.sourceId}-${it.nameEn}`, nameEn: it.nameEn, sourceId: it.sourceId, credit, clip: it.files.some((f) => f.role === 'clip') }] : [];
  });
  const hasCdc = others.some((c) => c.credit.licenseName === 'Public domain');

  return (
    <section className="card credits-media" aria-labelledby="credits-media-title">
      <h2 className="h-s" id="credits-media-title">
        {t('credits.media.title')}
      </h2>
      <p>{t('credits.media.intro')}</p>
      <p>{t('credits.media.notApache')}</p>
      {poses.length > 0 ? (
        <p>
          {t('credits.media.poses')} {poses.length === 1 ? t('credits.media.count.one') : t('credits.media.count.many', { n: String(poses.length) })}{' '}
          {posesCredit ? <CreditLinks credit={posesCredit} /> : null}
        </p>
      ) : null}
      {others.length > 0 ? (
        <>
          <p>{t('credits.media.clips')}</p>
          <ul className="stack">
            {others.map(({ key, nameEn, sourceId, credit, clip }) => (
              <li key={key}>
                <p className="sm">
                  {creditText({ nameEn, sourceId, credit, clip })}{' '}
                  <CreditLinks credit={credit} />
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

function CreditLinks({ credit }: { credit: MediaCredit }) {
  return (
    <span style={{ whiteSpace: 'nowrap' }}>
      {creditLinks(credit).map((link) => (
        <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" style={{ marginRight: 'var(--s2)' }}>
          {link.label}
        </a>
      ))}
    </span>
  );
}
