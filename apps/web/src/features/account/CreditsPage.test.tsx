import 'fake-indexeddb/auto';
import { cleanup, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MOCK_CATALOG } from '../../api/mock/catalog-fixture.ts';
import { openCatalogDb, replaceCatalog } from '../../local-db/catalog-db.ts';
import { clearMeta } from '../../local-db/meta.ts';
import { renderApp } from '../../test/render.tsx';
import { resetCatalogDb, seedOwner, withoutSync } from '../../test/seed.ts';

beforeEach(async () => {
  await clearMeta();
  await resetCatalogDb();
  await replaceCatalog(openCatalogDb(), MOCK_CATALOG);
});
afterEach(cleanup);

describe('Créditos de la ficha visual (CA-110)', () => {
  it('declara que el mapa y los consejos son propios y que no hay imágenes de terceros', async () => {
    const { mock } = await seedOwner();
    await renderApp('/cuenta/creditos', withoutSync(mock.fetch));
    expect(await screen.findByText('El mapa de músculos es un dibujo propio de Buffalo Gym.')).toBeTruthy();
    expect(screen.getByText('Los consejos de técnica son textos propios de Buffalo Gym.')).toBeTruthy();
    expect(screen.getByText('Por ahora la ficha no usa imágenes de terceros.')).toBeTruthy();
  });
});
