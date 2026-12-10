// 효과음 — 음원 파일 없이 Web Audio 로 짧은 음을 합성합니다.
import { useSyncExternalStore } from 'react';
import { read, write } from '../api/storage';

let ctx = null;
let muted = read('sfx-muted', false);
const listeners = new Set();

function audioContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

function tone(midi, { at = 0, dur = 0.2, type = 'sine', gain = 0.08, slideTo } = {}) {
  const c = audioContext();
  if (!c) return;
  const t = c.currentTime + at;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(hz(midi), t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(hz(slideTo), t + dur);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

const SOUNDS = {
  // 보기 선택 등 가벼운 클릭
  tap: () => tone(88, { dur: 0.05, type: 'triangle', gain: 0.03 }),
  // 정답: 위로 올라가는 두 음
  correct: () => {
    tone(76, { dur: 0.22, type: 'triangle' });
    tone(83, { at: 0.09, dur: 0.34, type: 'triangle' });
  },
  // 오답: 낮게 미끄러지는 음
  wrong: () => {
    tone(55, { dur: 0.3, gain: 0.12, slideTo: 50 });
    tone(58, { at: 0.02, dur: 0.22, type: 'triangle', gain: 0.03 });
  },
  // 콤보: 연속 횟수만큼 아르페지오가 길어지고 높아짐
  combo: (n) => {
    const root = 72 + Math.min(n - 2, 5);
    [0, 4, 7, 12].slice(0, Math.min(n, 4)).forEach((step, i) => {
      tone(root + step, { at: 0.2 + i * 0.06, dur: 0.18, gain: 0.06 });
    });
  },
  // 힌트: 반짝이는 높은 음
  hint: () => [91, 95, 98].forEach((m, i) => tone(m, { at: i * 0.05, dur: 0.16, gain: 0.035 })),
  // 결과: 잘했으면 밝게, 아니면 차분하게
  finish: (good) => {
    const seq = good ? [72, 76, 79, 84] : [72, 67, 64];
    seq.forEach((m, i) => tone(m, { at: i * 0.12, dur: 0.38, type: 'triangle', gain: 0.07 }));
  },
};

export const sfx = Object.fromEntries(
  Object.entries(SOUNDS).map(([name, fn]) => [
    name,
    (...args) => {
      if (muted) return;
      try {
        fn(...args);
      } catch {
        // 효과음 실패는 게임 진행에 영향을 주지 않음
      }
    },
  ])
);

export function setMuted(value) {
  muted = value;
  write('sfx-muted', value);
  listeners.forEach((l) => l());
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** 효과음 켜짐/꺼짐 상태 */
export function useMuted() {
  return useSyncExternalStore(subscribe, () => muted);
}
