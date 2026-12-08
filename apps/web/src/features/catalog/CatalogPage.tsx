import { BODY_PARTS, EQUIPMENT, MUSCLES, type BodyPart, type Equipment, type Muscle } from '@app/shared';
import { Link, useNavigate } from '@tanstack/react-router';
import { Plus, Search, Star } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { Chip } from '../../components/ui/Chip.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { SelectField } from '../../components/ui/Select.tsx';
import { SkeletonList } from '../../components/ui/Skeleton.tsx';
import { t } from '../../i18n/index.ts';
import { PageTitle } from '../../app/PageTitle.tsx';
import { useSettings } from '../user-data/useSettings.ts';
import { BodyArt } from './BodyArt.tsx';
import { CustomExerciseSheet } from './CustomExerciseSheet.tsx';
import { type ExerciseFilters, NO_FILTERS, filterExercises, hasActiveFilters, sortForPicker } from './exercises.ts';
import { bodyPartLabel, equipmentLabel, muscleLabel } from './labels.ts';
import { MyGymSheet } from './MyGymSheet.tsx';
import { useExercises } from './useExercises.ts';

/** Catálogo (HU-04): búsqueda sin tildes y filtros por parte del cuerpo, músculo y equipamiento, todo local (CA-08, CA-09, CA-15). */
export function CatalogPage({ openGym = false }: { openGym?: boolean } = {}) {
  const navigate = useNavigate();
  const { views, lastUsed, loading, catalog } = useExercises();
  const { settings, update, locked } = useSettings();
  const [filters, setFilters] = useState<ExerciseFilters>(NO_FILTERS);
  const [creating, setCreating] = useState(false);
  const [gymOpen, setGymOpen] = useState(openGym);
  const searchId = useId();

  const results = useMemo(() => sortForPicker(filterExercises(views, filters, settings), lastUsed), [views, filters, settings, lastUsed]);
  const customCount = views.filter((v) => v.source === 'custom').length;
  const set = (patch: Partial<ExerciseFilters>) => setFilters((cur) => ({ ...cur, ...patch }));
  const clear = () => {
    setFilters(NO_FILTERS);
    if (settings.myGymEnabled) void update({ myGymEnabled: false });
  };
  const downloading = catalog.status === 'loading' && catalog.exercises?.length === 0;
  const noCatalog = !loading && !downloading && views.length === 0 && catalog.status === 'none';

  const openCreate = () => setCreating(true);

  return (
    <div>
      <div className="shell-top">
        <PageTitle className="h-l">{t('catalog.title')}</PageTitle>
        <button type="button" className="ib" aria-label={t('exercise.new.title')} onClick={openCreate}>
          <Plus aria-hidden="true" />
        </button>
      </div>

      <div className="field" style={{ marginTop: 0 }}>
        <label htmlFor={searchId} className="sr-only">
          {t('catalog.search.label')}
        </label>
        <div className="search">
          <Search size={20} aria-hidden="true" />
          <input id={searchId} className="in" type="search" value={filters.query} placeholder={t('catalog.search.placeholder')} onChange={(e) => set({ query: e.target.value })} />
        </div>
      </div>

      <div className="chips" role="group" aria-label={t('catalog.filter.bodyPart')}>
        <Chip pressed={settings.myGymEnabled} disabled={locked} onClick={() => void update({ myGymEnabled: !settings.myGymEnabled })}>
          {t('catalog.myGym')}
        </Chip>
        {BODY_PARTS.map((b) => (
          <Chip key={b.code} pressed={filters.bodyPart === b.code} onClick={() => set({ bodyPart: filters.bodyPart === b.code ? null : (b.code as BodyPart) })}>
            {b.label}
          </Chip>
        ))}
      </div>

      <div className="filters">
        <SelectField label={t('catalog.filter.muscle')} value={filters.muscle ?? ''} onChange={(e) => set({ muscle: e.target.value === '' ? null : (e.target.value as Muscle) })}>
          <option value="">{t('catalog.filter.all')}</option>
          {MUSCLES.map((m) => (
            <option key={m.code} value={m.code}>
              {m.label}
            </option>
          ))}
        </SelectField>
        <SelectField label={t('catalog.filter.equipment')} value={filters.equipment ?? ''} onChange={(e) => set({ equipment: e.target.value === '' ? null : (e.target.value as Equipment) })}>
          <option value="">{t('catalog.filter.all')}</option>
          {EQUIPMENT.map((e) => (
            <option key={e.code} value={e.code}>
              {e.label}
            </option>
          ))}
        </SelectField>
      </div>
      <div className="row" style={{ marginTop: 'var(--s2)' }}>
        <Button variant="text" size="s" onClick={() => setGymOpen(true)}>
          {t('catalog.myGym.edit')}
        </Button>
      </div>

      {catalog.status === 'failed' || catalog.status === 'offline' ? (
        <Notice tone={views.length > 0 ? 'warn' : 'danger'} title={t('catalog.error.title')}>
          <span>{t('catalog.error.body')}</span>
          {catalog.status === 'failed' ? (
            <Button variant="secondary" size="s" onClick={catalog.retry}>
              {t('catalog.error.retry')}
            </Button>
          ) : null}
        </Notice>
      ) : null}

      {loading || downloading ? (
        <SkeletonList rows={6} height={64} />
      ) : noCatalog ? (
        <EmptyState
          title={t('catalog.none.title')}
          actions={
            <Button size="m" onClick={openCreate}>
              {t('catalog.empty.create')}
            </Button>
          }
        >
          {t('catalog.none.body')}
        </EmptyState>
      ) : results.length === 0 ? (
        <EmptyState
          title={t('catalog.empty.title')}
          actions={
            <>
              {hasActiveFilters(filters) || settings.myGymEnabled ? (
                <Button variant="secondary" size="m" onClick={clear}>
                  {t('catalog.empty.clear')}
                </Button>
              ) : null}
              <Button size="m" onClick={openCreate}>
                {t('catalog.empty.create')}
              </Button>
            </>
          }
        >
          {t('catalog.empty.body')}
        </EmptyState>
      ) : (
        <>
          <p className="kicker" role="status" style={{ marginTop: 'var(--s3)' }}>
            {t('catalog.count', { n: results.length })}
          </p>
          <ul className="ex-list">
            {results.map((exercise) => (
              <li key={exercise.id}>
                <Link to="/ejercicios/$exerciseId" params={{ exerciseId: exercise.id }} className="ex-row">
                  <BodyArt bodyPart={exercise.bodyPart} />
                  <span>
                    <b>{exercise.name}</b>
                    <small>
                      {bodyPartLabel(exercise.bodyPart)} · {muscleLabel(exercise.primaryMuscle)} · {exercise.equipment.map(equipmentLabel).join(', ')}
                    </small>
                  </span>
                  <span className="row" style={{ gap: 'var(--s2)' }}>
                    {exercise.source === 'custom' ? <span className="tag">{t('exercise.personal')}</span> : null}
                    {exercise.favorite ? (
                      <>
                        <Star className="fav" fill="currentColor" size={20} aria-hidden="true" />
                        <span className="sr-only">{t('exercise.favorite')}</span>
                      </>
                    ) : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <CustomExerciseSheet open={creating} onOpenChange={setCreating} currentCount={customCount} onCreated={(id) => void navigate({ to: '/ejercicios/$exerciseId', params: { exerciseId: id } })} />
      <MyGymSheet open={gymOpen} onOpenChange={setGymOpen} />
    </div>
  );
}
