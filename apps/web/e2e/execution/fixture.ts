import { test as base } from '@playwright/test';
import { type DemoOptions, type DemoServer, startDemoServer } from './demo-server';

/** Demostraciones por defecto: poses (con y sin consejos), clip, un ejercicio de cardio con medio y uno retirado. */
export const DEFAULT_ITEMS: DemoOptions['items'] = [
  { nameEn: 'Barbell Bench Press' }, // con consejos en la semilla
  { nameEn: 'Push-up' }, // sin consejos
  { nameEn: 'Barbell Squat', clip: true },
  { nameEn: 'Pull-up', clip: true },
  { nameEn: 'Treadmill Run' }, // cardio: no elegible aunque el manifiesto lo traiga
  { nameEn: 'Lat Pulldown', status: 'retired' },
];

interface Fixtures {
  demoOptions: DemoOptions;
  demo: DemoServer;
}

export const test = base.extend<Fixtures>({
  demoOptions: [{ items: DEFAULT_ITEMS }, { option: true }],
  demo: async ({ demoOptions }, use, testInfo) => {
    const upstream = String(testInfo.project.use.baseURL);
    const server = await startDemoServer(upstream, demoOptions);
    await use(server);
    await server.close();
  },
  baseURL: async ({ demo }, use) => {
    await use(demo.url);
  },
});

export { expect } from '@playwright/test';
