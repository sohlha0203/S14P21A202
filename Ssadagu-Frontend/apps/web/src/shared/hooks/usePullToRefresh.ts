import { useRef, useState, useEffect } from 'react';

const THRESHOLD = 70;

export function usePullToRefresh(onRefresh: () => Promise<void>) {
  const startYRef = useRef(0);
  const pullYRef = useRef(0);
  const isPullingRef = useRef(false);
  const [pullY, setPullY] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const scrollRef = useRef<HTMLElement | null>(null);
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const onTouchStart = (e: TouchEvent) => {
      if (el.scrollTop !== 0) return;
      isPullingRef.current = true;
      startYRef.current = e.touches[0].clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isPullingRef.current) return;
      if (el.scrollTop !== 0) {
        isPullingRef.current = false;
        pullYRef.current = 0;
        setPullY(0);
        return;
      }
      const delta = e.touches[0].clientY - startYRef.current;
      if (delta > 0) {
        e.preventDefault(); // passive: false 이므로 네이티브 스크롤 차단
        const clamped = Math.min(delta, THRESHOLD * 1.5);
        pullYRef.current = clamped;
        setPullY(clamped);
      } else {
        isPullingRef.current = false;
        pullYRef.current = 0;
        setPullY(0);
      }
    };

    const onTouchEnd = async () => {
      if (!isPullingRef.current) return;
      isPullingRef.current = false;
      const captured = pullYRef.current;
      pullYRef.current = 0;
      setPullY(0);
      if (captured >= THRESHOLD) {
        setRefreshing(true);
        try {
          await onRefreshRef.current();
        } finally {
          setRefreshing(false);
        }
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false }); // 핵심: non-passive
    el.addEventListener('touchend', onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
    };
  }, []); // refs 사용으로 의존성 없음

  const progress = Math.min(pullY / THRESHOLD, 1);

  return { scrollRef, pullY, progress, refreshing };
}
