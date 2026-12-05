import { afterEach, describe, expect, test, vi } from 'vitest';
import { watchScrolling } from './scrollbars';

describe('watchScrolling', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test('marks the page as scrolling, then clears it after scrolling stops', () => {
    vi.useFakeTimers();
    const stop = watchScrolling();
    const root = document.documentElement;

    expect(root.classList.contains('is-scrolling')).toBe(false);

    // A scroll inside an inner element is caught too
    const inner = document.createElement('div');
    document.body.appendChild(inner);
    inner.dispatchEvent(new Event('scroll'));
    expect(root.classList.contains('is-scrolling')).toBe(true);

    vi.advanceTimersByTime(1000);
    expect(root.classList.contains('is-scrolling')).toBe(false);

    stop();
    inner.remove();
  });
});
