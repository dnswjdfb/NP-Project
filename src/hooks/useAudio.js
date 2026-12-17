import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * 미리듣기 오디오 제어: 재생/일시정지, 진행률, 자동재생 차단 대응.
 * limit(초)을 주면 그 지점에서 멈춥니다 (난이도별 짧게 듣기). null 이면 끝까지.
 */
export function useAudio(src, limit = null) {
  const ref = useRef(null);
  const limitRef = useRef(limit);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0~1
  const [blocked, setBlocked] = useState(false);
  const [clipEnded, setClipEnded] = useState(false);

  useEffect(() => {
    limitRef.current = limit;
  }, [limit]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    ref.current = audio;
    let raf = 0;

    // timeupdate 는 초당 4번 정도라 3초 제한이 늦게 걸림 → 재생 중에는 매 프레임 확인
    const tick = () => {
      const lim = limitRef.current;
      const total = lim ? Math.min(lim, audio.duration || lim) : audio.duration;
      if (lim && audio.currentTime >= lim) {
        audio.pause();
        setProgress(1);
        setClipEnded(true);
        return;
      }
      setProgress(total ? Math.min(1, audio.currentTime / total) : 0);
      raf = requestAnimationFrame(tick);
    };
    const onPlay = () => {
      setPlaying(true);
      setBlocked(false);
      setClipEnded(false);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    };
    const onPause = () => {
      setPlaying(false);
      cancelAnimationFrame(raf);
    };
    const onEnded = () => {
      onPause();
      setProgress(1);
      setClipEnded(true);
    };
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    return () => {
      cancelAnimationFrame(raf);
      audio.pause();
      audio.src = '';
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  const play = useCallback(async () => {
    const audio = ref.current;
    const lim = limitRef.current;
    // 제한 구간을 다 들었으면 처음부터 다시
    if ((lim && audio.currentTime >= lim - 0.05) || audio.ended) audio.currentTime = 0;
    try {
      await audio.play();
      setBlocked(false);
    } catch (e) {
      // 브라우저 자동재생 정책으로 막힌 경우만 안내 (곡 전환 중 취소된 AbortError 는 무시)
      if (e?.name === 'NotAllowedError') setBlocked(true);
    }
  }, []);

  useEffect(() => {
    const audio = ref.current;
    if (!audio || !src) return;
    audio.src = src;
    audio.currentTime = 0;
    setProgress(0);
    setClipEnded(false);
    play();
  }, [src, play]);

  const toggle = useCallback(() => {
    if (ref.current.paused) play();
    else ref.current.pause();
  }, [play]);

  const stop = useCallback(() => ref.current?.pause(), []);

  return { playing, progress, blocked, clipEnded, toggle, play, stop };
}
