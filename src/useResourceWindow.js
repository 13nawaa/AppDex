import { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

const overscan = 4;
const desktop = { columns: 5, rowHeight: 140, gap: 13 };

export function resourceWindow(count, { columns, rowHeight, gap }, gridTop, viewportHeight) {
  const stride = rowHeight + gap;
  const rows = Math.ceil(count / columns);
  if (!rows) return { start: 0, end: 0, before: 0, after: 0 };

  const first = Math.min(rows - 1, Math.max(0, Math.floor(-gridTop / stride) - overscan));
  const last = Math.min(rows, Math.max(first + 1, Math.ceil((viewportHeight - gridTop) / stride) + overscan));
  return {
    start: first * columns,
    end: Math.min(last * columns, count),
    before: first * stride,
    after: (rows - last) * stride,
  };
}

export function useResourceWindow(gridRef, items, view) {
  const [range, setRange] = useState(() => resourceWindow(items.length, desktop, 0, window.innerHeight));
  const latestRange = useRef(range);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    let metrics = desktop;
    let frame = null;

    function updateWindow(fromScroll = false) {
      const next = resourceWindow(items.length, metrics, grid.getBoundingClientRect().top, window.innerHeight);
      const current = latestRange.current;
      if (current.start === next.start && current.end === next.end
        && current.before === next.before && current.after === next.after) return;

      latestRange.current = next;
      // Scrollbar jumps can move past the entire overscan buffer in one frame.
      // Commit that window before the browser paints the new scroll position.
      if (fromScroll && (current.end <= next.start || current.start >= next.end)) {
        flushSync(() => setRange(next));
      } else {
        setRange(next);
      }
    }

    function onScroll() {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        updateWindow(true);
      });
    }

    function onResize() {
      const style = window.getComputedStyle(grid);
      metrics = {
        columns: Number(style.getPropertyValue('--grid-columns')) || desktop.columns,
        rowHeight: parseFloat(style.getPropertyValue('--grid-row-height')) || desktop.rowHeight,
        gap: parseFloat(style.getPropertyValue('--grid-gap')) || desktop.gap,
      };
      updateWindow();
    }

    onResize();
    const observer = window.ResizeObserver ? new window.ResizeObserver(onResize) : null;
    observer?.observe(grid);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      observer?.disconnect();
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [gridRef, items, view]);

  return range;
}
