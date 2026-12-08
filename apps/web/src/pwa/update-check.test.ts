import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UPDATE_CHECK_MS, watchForUpdates } from './update-check.ts';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('búsqueda periódica de versiones nuevas (B5)', () => {
  it('pregunta al service worker cada hora mientras la app está visible', () => {
    const update = vi.fn().mockResolvedValue(undefined);
    const stop = watchForUpdates({ update }, { isVisible: () => true, isOnline: () => true });
    expect(update).not.toHaveBeenCalled();
    vi.advanceTimersByTime(UPDATE_CHECK_MS);
    expect(update).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(UPDATE_CHECK_MS * 2);
    expect(update).toHaveBeenCalledTimes(3);
    stop();
    vi.advanceTimersByTime(UPDATE_CHECK_MS);
    expect(update).toHaveBeenCalledTimes(3);
  });

  it('sin conexión o con la app oculta no pregunta', () => {
    const update = vi.fn().mockResolvedValue(undefined);
    let online = false;
    let visible = true;
    watchForUpdates({ update }, { isVisible: () => visible, isOnline: () => online });
    vi.advanceTimersByTime(UPDATE_CHECK_MS);
    expect(update).not.toHaveBeenCalled();
    online = true;
    visible = false;
    vi.advanceTimersByTime(UPDATE_CHECK_MS);
    expect(update).not.toHaveBeenCalled();
  });

  it('al volver a ver la app pregunta si pasó más de una hora desde la última vez', () => {
    const update = vi.fn().mockResolvedValue(undefined);
    let now = 0;
    watchForUpdates({ update }, { isVisible: () => true, isOnline: () => true, now: () => now });
    now = UPDATE_CHECK_MS - 1;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(update).not.toHaveBeenCalled();
    now = UPDATE_CHECK_MS + 1;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('un fallo de red al preguntar no rompe nada', async () => {
    const update = vi.fn().mockRejectedValue(new TypeError('offline'));
    watchForUpdates({ update }, { isVisible: () => true, isOnline: () => true });
    vi.advanceTimersByTime(UPDATE_CHECK_MS);
    await vi.advanceTimersByTimeAsync(0);
    expect(update).toHaveBeenCalledTimes(1);
  });
});
