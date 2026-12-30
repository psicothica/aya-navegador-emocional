import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Volume2, ShieldCheck, Heart, X } from 'lucide-react';

interface BreathingProps {
  onComplete?: () => void;
  onClose?: () => void;
  defaultMode?: 'sigh' | 'box';
}

type Mode = 'sigh' | 'box';
type Phase = 'inhale1' | 'inhale2' | 'exhale' | 'hold' | 'ready';

// Cada ciclo é uma sequência de trechos. "from" e "to" vão de 0 (pulmão vazio) a 1 (cheio).
// O movimento da esfera é calculado a cada quadro, com curva suave (sem pulos entre segundos).
interface Segment {
  phase: Exclude<Phase, 'ready'>;
  dur: number; // segundos
  from: number;
  to: number;
  tone?: [number, number]; // frequência (Hz), duração (ms)
}

const SEQUENCES: Record<Mode, Segment[]> = {
  // Suspiro fisiológico: 3 s inspirando, 1 s completando, 5 s soltando o ar.
  sigh: [
    { phase: 'inhale1', dur: 3, from: 0, to: 0.74, tone: [240, 600] },
    { phase: 'inhale2', dur: 1, from: 0.74, to: 1, tone: [280, 400] },
    { phase: 'exhale', dur: 5, from: 1, to: 0, tone: [180, 800] }
  ],
  // Quatro tempos: 4 s inspirando, 4 s segurando, 4 s soltando, 4 s segurando.
  box: [
    { phase: 'inhale1', dur: 4, from: 0, to: 1, tone: [260, 500] },
    { phase: 'hold', dur: 4, from: 1, to: 1 },
    { phase: 'exhale', dur: 4, from: 1, to: 0, tone: [190, 700] },
    { phase: 'hold', dur: 4, from: 0, to: 0 }
  ]
};

const IDLE_LEVEL = 0.32;
const RING_R = 124;
const RING_LEN = 2 * Math.PI * RING_R;

// Curva cosseno: começa e termina devagar, como o ar entrando e saindo.
const ease = (t: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, t)))) / 2;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const BreathingExercise: React.FC<BreathingProps> = ({ defaultMode = 'sigh', onClose }) => {
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [phase, setPhase] = useState<Phase>('ready');
  const [segmentKey, setSegmentKey] = useState(0);
  const [cyclesCompleted, setCyclesCompleted] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const orbRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);
  const tideRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);

  const activeRef = useRef(false);
  const modeRef = useRef<Mode>(defaultMode);
  const soundRef = useRef(false);
  const elapsedRef = useRef(0);
  const segRef = useRef(-1);
  const levelRef = useRef(IDLE_LEVEL);
  const progressRef = useRef(0);

  useEffect(() => { activeRef.current = isActive; }, [isActive]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { soundRef.current = soundEnabled; }, [soundEnabled]);

  const playTone = (frequency: number, durationMs: number) => {
    if (!soundRef.current) return;
    try {
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.02, audioCtx.currentTime + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + durationMs / 1000);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + durationMs / 1000);
      osc.onended = () => { audioCtx.close().catch(() => undefined); };
    } catch {
      // Audio context restricted
    }
  };

  // Um único laço de animação por quadro. Ele não depende de transições de CSS,
  // então continua fluido mesmo no modo calmo, que desliga as transições da página.
  // Com "reduzir movimento" ligado no aparelho, a esfera fica parada e só o texto muda.
  useEffect(() => {
    let raf = 0;
    let last: number | null = null;

    const apply = (level: number, progress: number, showRing: boolean) => {
      const orbScale = 0.8 + 0.3 * level;
      const haloScale = 0.86 + 0.36 * level;
      if (orbRef.current) orbRef.current.style.transform = `scale(${orbScale.toFixed(4)})`;
      if (haloRef.current) {
        haloRef.current.style.transform = `scale(${haloScale.toFixed(4)})`;
        haloRef.current.style.opacity = (0.22 + 0.5 * level).toFixed(3);
      }
      if (tideRef.current) tideRef.current.style.transform = `translateY(${((1 - level) * 62 + 14).toFixed(2)}%)`;
      if (ringRef.current) {
        ringRef.current.style.strokeDashoffset = (RING_LEN * (1 - progress)).toFixed(2);
        ringRef.current.style.opacity = showRing ? '1' : '0';
      }
    };

    const tick = (ts: number) => {
      const dt = last === null ? 0 : Math.min(ts - last, 100);
      last = ts;
      const reduce = prefersReducedMotion();
      const seq = SEQUENCES[modeRef.current];
      let target = IDLE_LEVEL;
      let progress = 0;

      if (activeRef.current) {
        elapsedRef.current += dt;
        const total = seq.reduce((acc, s) => acc + s.dur, 0) * 1000;
        const t = elapsedRef.current % total;
        let acc = 0;
        let idx = 0;
        for (let k = 0; k < seq.length; k++) {
          if (t < acc + seq[k].dur * 1000) { idx = k; break; }
          acc += seq[k].dur * 1000;
        }
        const seg = seq[idx];
        const local = (t - acc) / (seg.dur * 1000);
        target = seg.from + (seg.to - seg.from) * ease(local);
        progress = local;

        if (idx !== segRef.current) {
          segRef.current = idx;
          setPhase(seg.phase);
          setSegmentKey((k) => k + 1);
          if (seg.tone) playTone(seg.tone[0], seg.tone[1]);
          if (seg.phase === 'exhale') setCyclesCompleted((c) => c + 1);
        }
        levelRef.current = target; // acompanha a curva sem atraso
      } else {
        // Parado: volta devagar ao repouso, sem salto.
        const k = 1 - Math.exp(-dt / 700);
        levelRef.current += (target - levelRef.current) * k;
      }
      progressRef.current = progress;

      if (reduce) apply(0.5, 1, activeRef.current);
      else apply(levelRef.current, progressRef.current, activeRef.current);

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleToggle = () => {
    if (!isActive) {
      elapsedRef.current = 0;
      segRef.current = -1;
      setIsActive(true);
    } else {
      setIsActive(false);
      setPhase('ready');
      segRef.current = -1;
    }
  };

  const handleReset = () => {
    setIsActive(false);
    setPhase('ready');
    elapsedRef.current = 0;
    segRef.current = -1;
    setCyclesCompleted(0);
  };

  const getPhaseInfo = () => {
    if (!isActive) {
      return {
        instruction: 'Pronto para desacelerar o ritmo',
        detail: 'Clique com calma no botão abaixo para iniciar a regulação lenta e suave.'
      };
    }
    if (mode === 'sigh') {
      if (phase === 'inhale1') {
        return {
          instruction: 'Inspire devagar pelo nariz...',
          detail: 'Puxe o ar suavemente, sem pressa, enchendo o peito.'
        };
      }
      if (phase === 'inhale2') {
        return {
          instruction: 'Mais uma puxadinha suave de ar...',
          detail: 'Completando com calma o topo dos pulmões.'
        };
      }
      if (phase === 'exhale') {
        return {
          instruction: 'Solte o ar bem devagar pela boca...',
          detail: 'Soprando suavemente, soltando todo o peso dos ombros.'
        };
      }
    } else {
      if (phase === 'inhale1') {
        return {
          instruction: 'Inspire pelo nariz com calma...',
          detail: 'Expandindo suavemente.'
        };
      }
      if (phase === 'hold') {
        return {
          instruction: 'Mantenha o ar sem esforço...',
          detail: 'Soltando a tensão da boca e testa.'
        };
      }
      if (phase === 'exhale') {
        return {
          instruction: 'Solte devagar e suave...',
          detail: 'Esvaziando todo o fôlego.'
        };
      }
    }
    return {
      instruction: 'Respire naturalmente',
      detail: 'Mantenha o foco calmo no fluxo do ar.'
    };
  };

  const currentInfo = getPhaseInfo();

  return (
    <div className="glass-panel rounded-2xl p-6 sm:p-7 border border-[#82e5ff]/20 shadow-[0_16px_50px_rgba(0,0,0,0.5)] relative">
      {/* Dedicated close button top-right */}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar respiração guiada"
          className="absolute top-4 right-4 z-50 flex items-center justify-center w-8 h-8 rounded-full bg-[#130169] text-[#82e5ff] hover:text-white hover:bg-[#b104dc] border border-[#02bbff]/40 shadow-lg transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      {/* Explicit header with title & mode tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#82e5ff]/15 pr-12">
        <div>
          <div className="flex items-center gap-2 text-xs font-tech text-[#02bbff] mb-1">
            <span>REGULAÇÃO NEUROBIOLÓGICA</span>
            <span aria-hidden="true" className="text-slate-600">/</span>
            <span>RITMO SUAVE & TRANQUILIZADOR</span>
          </div>
          <h3 className="font-display text-lg sm:text-xl font-bold text-white">
            {mode === 'sigh' ? 'Suspiro Fisiológico' : 'Respiração em Quatro Tempos'}
          </h3>
        </div>

        {/* Mode Selector */}
        <div className="flex items-center gap-1 p-1 bg-[#0f142a] border border-[#82e5ff]/20 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => { setMode('sigh'); handleReset(); }}
            className={`px-3 py-1.5 text-xs font-tech font-bold rounded-lg transition-all whitespace-nowrap ${
              mode === 'sigh' ? 'bg-[#02bbff] text-[#0f142a]' : 'text-[#82e5ff] hover:text-white'
            }`}
          >
            Suspiro Fisiológico
          </button>
          <button
            type="button"
            onClick={() => { setMode('box'); handleReset(); }}
            className={`px-3 py-1.5 text-xs font-tech font-bold rounded-lg transition-all whitespace-nowrap ${
              mode === 'box' ? 'bg-[#b104dc] text-white' : 'text-[#ec9eff] hover:text-white'
            }`}
          >
            4 Tempos
          </button>
        </div>
      </div>

      {/* Esfera de respiração: o movimento é calculado a cada quadro, em curva suave */}
      <div className="flex flex-col items-center justify-center py-10 sm:py-12">
        <div className="breath-wrap">
        <div className="breath-stage" aria-hidden="true">
          <div ref={haloRef} className="breath-halo" />
          <svg className="breath-ring" viewBox="0 0 256 256">
            <circle cx="128" cy="128" r={RING_R} className="breath-ring__track" />
            <circle
              ref={ringRef}
              cx="128"
              cy="128"
              r={RING_R}
              className="breath-ring__progress"
              style={{ strokeDasharray: RING_LEN, strokeDashoffset: RING_LEN }}
            />
          </svg>
          <div ref={orbRef} className="breath-orb">
            <div ref={tideRef} className="breath-orb__tide" />
          </div>
        </div>

        <div className="breath-label" role="status" aria-live="polite">
          <Heart className={`w-7 h-7 mb-2 ${isActive ? 'opacity-100' : 'opacity-60'}`} style={{ color: '#f4d3ac' }} />
          <span key={segmentKey} className="breath-fade font-display text-sm sm:text-base font-bold tracking-wide">
            {currentInfo.instruction}
          </span>
          {isActive && (
            <span className="text-xs font-tech mt-1 tabular-nums" style={{ color: '#d4dfe6' }}>
              Ciclo #{cyclesCompleted + 1}
            </span>
          )}
        </div>
        </div>

        <p key={`d-${segmentKey}`} className="breath-fade text-xs text-[#b4c0d9] text-center max-w-md mt-4 leading-relaxed">
          {currentInfo.detail}
        </p>
      </div>

      {/* Gentle, Slow, Soothing Control Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#82e5ff]/15">
        <div className="flex items-center gap-2.5">
          {/* Slow, gentle pulsing primary button */}
          <button
            type="button"
            onClick={handleToggle}
            className={`flex items-center gap-2.5 px-6 py-2.5 rounded-xl text-xs font-tech font-bold transition-all duration-1000 ease-in-out whitespace-nowrap shadow-md cursor-pointer ${
              isActive 
                ? 'bg-[#422774] text-[#ec9eff] hover:bg-[#6b05b2] border border-[#ce57df]/50 shadow-[0_0_20px_rgba(206,87,223,0.3)] animate-pulse-slow'
                : 'bg-gradient-to-r from-[#01366d] via-[#130169] to-[#01366d] text-[#82e5ff] hover:from-[#02295b] hover:to-[#422774] border border-[#02bbff]/40 shadow-[0_0_20px_rgba(2,187,255,0.25)] animate-pulse-slow'
            }`}
          >
            {isActive ? (
              <>
                <Pause className="w-4 h-4 text-[#ec9eff]" />
                <span>Pausar Ritmo Serena</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 text-[#02bbff]" />
                <span>Iniciar Respiração Guiada</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Reiniciar contagem"
            className="p-2.5 text-[#82e5ff] hover:text-white hover:bg-[#130169]/50 rounded-xl transition-all border border-[#82e5ff]/15"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            title={soundEnabled ? 'Desativar som discreto' : 'Ativar som discreto'}
            className={`p-2.5 rounded-xl transition-all border border-[#82e5ff]/15 ${
              soundEnabled ? 'text-[#ec9eff] bg-[#b104dc]/20 border-[#ce57df]/40' : 'text-[#b4c0d9] hover:text-white'
            }`}
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs font-tech text-[#b4c0d9]">
          <div>
            <span>Ciclos: </span>
            <strong className="text-white font-mono tabular-nums">{cyclesCompleted}</strong>
          </div>
          <div className="flex items-center gap-1.5 text-[#02bbff]">
            <ShieldCheck className="w-4 h-4" />
            <span>Acalma a taquicardia em 2 minutos</span>
          </div>
        </div>
      </div>

      {/* Close button at the bottom if requested */}
      {onClose && (
        <div className="mt-4 pt-3 border-t border-[#82e5ff]/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-tech text-[#82e5ff] hover:text-white bg-[#0f142a] hover:bg-[#130169] border border-[#82e5ff]/25 rounded-xl transition-all"
          >
            Fechar Exercício
          </button>
        </div>
      )}
    </div>
  );
};
