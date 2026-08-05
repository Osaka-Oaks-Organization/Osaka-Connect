// @ds-adherence-ignore -- omelette starter scaffold (raw elements/hex/px by design)

/* BEGIN USAGE */
// animations.jsx
// Reusable animation starter: Stage, Timeline, Sprite, easing helpers.
// Exports (to window): Stage, Sprite, PlaybackBar, TextSprite, ImageSprite, RectSprite,
//   useTime, useTimeline, useSprite, Easing, interpolate, animate, clamp.
//
// Usage (in an HTML file that loads React + Babel):
//
//   <Stage width={1280} height={720} duration={10} background="#f6f4ef">
//     <MyScene />
//   </Stage>
//
// <Stage> auto-scales to the viewport and provides the scrubber, play/pause,
// ←/→ seek, space, and 0-to-reset controls, and persists the playhead.
// Inside <Stage>, any child can call useTime() to read the current
// playhead (seconds). Or wrap content in <Sprite start={1} end={4}>...</Sprite>
// to only render during that window -- children receive a `localTime` and
// `progress` via the useSprite() hook. Use Easing + interpolate()/animate()
// for tweens; TextSprite / ImageSprite / RectSprite have built-in entry/exit.
// Build YOUR scenes by composing Sprites inside a Stage.
/* END USAGE */
// ─────────────────────────────────────────────────────────────────────────────

// ── Easing functions (hand-rolled, Popmotion-style) ─────────────────────────
// All easings take t ∈ [0,1] and return eased t ∈ [0,1] (may overshoot for back/elastic).
const Easing = {
  linear: (t) => t,

  // Quad
  easeInQuad:    (t) => t * t,
  easeOutQuad:   (t) => t * (2 - t),
  easeInOutQuad: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),

  // Cubic
  easeInCubic:    (t) => t * t * t,
  easeOutCubic:   (t) => (--t) * t * t + 1,
  easeInOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1),

  // Quart
  easeInQuart:    (t) => t * t * t * t,
  easeOutQuart:   (t) => 1 - (--t) * t * t * t,
  easeInOutQuart: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - 8 * (--t) * t * t * t),

  // Expo
  easeInExpo:  (t) => (t === 0 ? 0 : Math.pow(2, 10 * (t - 1))),
  easeOutExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  easeInOutExpo: (t) => {
    if (t === 0) return 0;
    if (t === 1) return 1;
    if (t < 0.5) return 0.5 * Math.pow(2, 20 * t - 10);
    return 1 - 0.5 * Math.pow(2, -20 * t + 10);
  },

  // Sine
  easeInSine:    (t) => 1 - Math.cos((t * Math.PI) / 2),
  easeOutSine:   (t) => Math.sin((t * Math.PI) / 2),
  easeInOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,

  // Back (overshoot)
  easeOutBack: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  easeInBack: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return c3 * t * t * t - c1 * t * t;
  },
  easeInOutBack: (t) => {
    const c1 = 1.70158, c2 = c1 * 1.525;
    return t < 0.5
      ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
      : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
  },

  // Elastic
  easeOutElastic: (t) => {
    const c4 = (2 * Math.PI) / 3;
    if (t === 0) return 0;
    if (t === 1) return 1;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  },
};

// ── Core interpolation helpers ──────────────────────────────────────────────

// Clamp a value to [min, max]
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// interpolate([0, 0.5, 1], [0, 100, 50], ease?) -> fn(t)
// Popmotion-style: linearly maps t across input keyframes to output values,
// with optional easing per segment (single fn or array of fns).
function interpolate(input, output, ease = Easing.linear) {
  return (t) => {
    if (t <= input[0]) return output[0];
    if (t >= input[input.length - 1]) return output[output.length - 1];
    for (let i = 0; i < input.length - 1; i++) {
      if (t >= input[i] && t <= input[i + 1]) {
        const span = input[i + 1] - input[i];
        const local = span === 0 ? 0 : (t - input[i]) / span;
        const easeFn = Array.isArray(ease) ? (ease[i] || Easing.linear) : ease;
        const eased = easeFn(local);
        return output[i] + (output[i + 1] - output[i]) * eased;
      }
    }
    return output[output.length - 1];
  };
}

// animate({from, to, start, end, ease})(t) — simpler single-segment tween.
// Returns `from` before `start`, `to` after `end`.
function animate({ from = 0, to = 1, start = 0, end = 1, ease = Easing.easeInOutCubic }) {
  return (t) => {
    if (t <= start) return from;
    if (t >= end) return to;
    const local = (t - start) / (end - start);
    return from + (to - from) * ease(local);
  };
}

// ── Timeline context ────────────────────────────────────────────────────────

const TimelineContext = React.createContext({ time: 0, duration: 10, playing: false });

const useTime = () => React.useContext(TimelineContext).time;
const useTimeline = () => React.useContext(TimelineContext);

// ── Sprite ──────────────────────────────────────────────────────────────────
// Renders children only when the playhead is inside [start, end]. Provides
// a sub-context with `localTime` (seconds since start) and `progress` (0..1).
//
//   <Sprite start={2} end={5}>
//     {({ localTime, progress }) => <Thing x={progress * 100} />}
//   </Sprite>
//
// Or as a plain wrapper — children can call useSprite() themselves.

const SpriteContext = React.createContext({ localTime: 0, progress: 0, duration: 0 });
const useSprite = () => React.useContext(SpriteContext);

function Sprite({ start = 0, end = Infinity, children, keepMounted = false }) {
  const { time } = useTimeline();
  const visible = time >= start && time <= end;
  if (!visible && !keepMounted) return null;

  const duration = end - start;
  const localTime = Math.max(0, time - start);
  const progress = duration > 0 && isFinite(duration)
    ? clamp(localTime / duration, 0, 1)
    : 0;

  const value = { localTime, progress, duration, visible };

  return (
    <SpriteContext.Provider value={value}>
      {typeof children === 'function' ? children(value) : children}
    </SpriteContext.Provider>
  );
}

// ── Sample sprite components ────────────────────────────────────────────────

// TextSprite: fades/slides text in on entry, holds, then fades out on exit.
// Props: text, x, y, size, color, font, entryDur, exitDur, align
function TextSprite({
  text,
  x = 0, y = 0,
  size = 48,
  color = '#111',
  font = 'Inter, system-ui, sans-serif',
  weight = 600,
  entryDur = 0.45,
  exitDur = 0.35,
  entryEase = Easing.easeOutBack,
  exitEase = Easing.easeInCubic,
  align = 'left',
  letterSpacing = '-0.01em',
}) {
  const { localTime, duration } = useSprite();
  const exitStart = Math.max(0, duration - exitDur);

  let opacity = 1;
  let ty = 0;

  if (localTime < entryDur) {
    const t = entryEase(clamp(localTime / entryDur, 0, 1));
    opacity = t;
    ty = (1 - t) * 16;
  } else if (localTime > exitStart) {
    const t = exitEase(clamp((localTime - exitStart) / exitDur, 0, 1));
    opacity = 1 - t;
    ty = -t * 8;
  }

  const translateX = align === 'center' ? '-50%' : align === 'right' ? '-100%' : '0';

  return (
    <div style={{
      position: 'absolute',
      left: x, top: y,
      transform: `translate(${translateX}, ${ty}px)`,
      opacity,
      fontFamily: font,
      fontSize: size,
      fontWeight: weight,
      color,
      letterSpacing,
      whiteSpace: 'pre',
      lineHeight: 1.1,
      willChange: 'transform, opacity',
    }}>
      {text}
    </div>
  );
}

// ImageSprite: scales + fades in; optional Ken Burns drift during hold.
function ImageSprite({
  src,
  x = 0, y = 0,
  width = 400, height = 300,
  entryDur = 0.6,
  exitDur = 0.4,
  kenBurns = false,
  kenBurnsScale = 1.08,
  radius = 12,
  fit = 'cover',
  placeholder = null, // {label: string} for striped placeholder
}) {
  const { localTime, duration } = useSprite();
  const exitStart = Math.max(0, duration - exitDur);

  let opacity = 1;
  let scale = 1;

  if (localTime < entryDur) {
    const t = Easing.easeOutCubic(clamp(localTime / entryDur, 0, 1));
    opacity = t;
    scale = 0.96 + 0.04 * t;
  } else if (localTime > exitStart) {
    const t = Easing.easeInCubic(clamp((localTime - exitStart) / exitDur, 0, 1));
    opacity = 1 - t;
    scale = (kenBurns ? kenBurnsScale : 1) + 0.02 * t;
  } else if (kenBurns) {
    const holdSpan = exitStart - entryDur;
    const holdT = holdSpan > 0 ? (localTime - entryDur) / holdSpan : 0;
    scale = 1 + (kenBurnsScale - 1) * holdT;
  }

  const content = placeholder ? (
    <div style={{
      width: '100%', height: '100%',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'repeating-linear-gradient(135deg, #e9e6df 0 10px, #dcd8cf 10px 20px)',
      color: '#6b6458',
      fontFamily: 'JetBrains Mono, ui-monospace, monospace',
      fontSize: 13,
      letterSpacing: '0.04em',
      textTransform: 'uppercase',
    }}>
      {placeholder.label || 'image'}
    </div>
  ) : (
    <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: fit, display: 'block' }} />
  );

  return (
    <div style={{
      position: 'absolute',
      left: x, top: y,
      width, height,
      opacity,
      transform: `scale(${scale})`,
      transformOrigin: 'center',
      borderRadius: radius,
      overflow: 'hidden',
      willChange: 'transform, opacity',
    }}>
      {content}
    </div>
  );
}

// RectSprite: simple rectangle that animates position/size/color via props.
// Useful demo primitive — takes a `render` fn for per-frame customization.
function RectSprite({
  x = 0, y = 0,
  width = 100, height = 100,
  color = '#111',
  radius = 8,
  entryDur = 0.4,
  exitDur = 0.3,
  render, // optional: (ctx) => style overrides
}) {
  const spriteCtx = useSprite();
  const { localTime, duration } = spriteCtx;
  const exitStart = Math.max(0, duration - exitDur);

  let opacity = 1;
  let scale = 1;

  if (localTime < entryDur) {
    const t = Easing.easeOutBack(clamp(localTime / entryDur, 0, 1));
    opacity = clamp(localTime / entryDur, 0, 1);
    scale = 0.4 + 0.6 * t;
  } else if (localTime > exitStart) {
    const t = Easing.easeInQuad(clamp((localTime - exitStart) / exitDur, 0, 1));
    opacity = 1 - t;
    scale = 1 - 0.15 * t;
  }

  const overrides = render ? render(spriteCtx) : {};

  return (
    <div style={{
      position: 'absolute',
      left: x, top: y,
      width, height,
      background: color,
      borderRadius: radius,
      opacity,
      transform: `scale(${scale})`,
      transformOrigin: 'center',
      willChange: 'transform, opacity',
      ...overrides,
    }} />
  );
}


function Stage({
  width = 1280,
  height = 720,
  duration = 10,
  background = '#f6f4ef',
  fps = 60,
  loop = true,
  autoplay = true,
  persistKey = 'animstage',
  children,
}) {
  const [time, setTime] = React.useState(() => {
    try {
      const v = parseFloat(localStorage.getItem(persistKey + ':t') || '0');
      return isFinite(v) ? clamp(v, 0, duration) : 0;
    } catch { return 0; }
  });
  const [playing, setPlaying] = React.useState(autoplay);
  const [hoverTime, setHoverTime] = React.useState(null);
  const [scale, setScale] = React.useState(1);

  const stageRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const rafRef = React.useRef(null);
  const lastTsRef = React.useRef(null);

  // Persist playhead
  React.useEffect(() => {
    try { localStorage.setItem(persistKey + ':t', String(time)); } catch {}
  }, [time, persistKey]);

  // Auto-scale to fit viewport
  React.useEffect(() => {
    if (!stageRef.current) return;
    const el = stageRef.current;
    const measure = () => {
      const barH = 44; // playback bar height
      const s = Math.min(
        el.clientWidth / width,
        (el.clientHeight - barH) / height
      );
      setScale(Math.max(0.05, s));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [width, height]);

  // Animation loop
  React.useEffect(() => {
    if (!playing) {
      lastTsRef.current = null;
      return;
    }
    const step = (ts) => {
      if (lastTsRef.current == null) lastTsRef.current = ts;
      const dt = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;
      setTime((t) => {
        let next = t + dt;
        if (next >= duration) {
          if (loop) next = next % duration;
          else { next = duration; setPlaying(false); }
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
    };
  }, [playing, duration, loop]);

  // Keyboard: space = play/pause, ← → = seek
  React.useEffect(() => {
    const onKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying(p => !p);
      } else if (e.code === 'ArrowLeft') {
        setTime(t => clamp(t - (e.shiftKey ? 1 : 0.1), 0, duration));
      } else if (e.code === 'ArrowRight') {
        setTime(t => clamp(t + (e.shiftKey ? 1 : 0.1), 0, duration));
      } else if (e.key === '0' || e.code === 'Home') {
        setTime(0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [duration]);

  const displayTime = hoverTime != null ? hoverTime : time;

  const ctxValue = React.useMemo(
    () => ({ time: displayTime, duration, playing, setTime, setPlaying }),
    [displayTime, duration, playing]
  );

  return (
    <div
      ref={stageRef}
      style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center',
        background: '#0a0a0a',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      {/* Canvas area — vertically centered in remaining space */}
      <div style={{
        flex: 1,
        width: '100%',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
        minHeight: 0,
      }}>
        <div
          ref={canvasRef}
          style={{
            width, height,
            background,
            position: 'relative',
            transform: `scale(${scale})`,
            transformOrigin: 'center',
            flexShrink: 0,
            boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
            overflow: 'hidden',
          }}
        >
          <TimelineContext.Provider value={ctxValue}>
            {children}
          </TimelineContext.Provider>
        </div>
      </div>

      {/* Playback bar — stacked below canvas, never overlapping */}
      <PlaybackBar
        time={displayTime}
        actualTime={time}
        duration={duration}
        playing={playing}
        onPlayPause={() => setPlaying(p => !p)}
        onReset={() => { setTime(0); }}
        onSeek={(t) => setTime(t)}
        onHover={(t) => setHoverTime(t)}
      />
    </div>
  );
}

// ── Playback bar ────────────────────────────────────────────────────────────
// Play/pause, return-to-begin, scrub track, time display.
// Uses fixed-width time fields so layout doesn't thrash.

function PlaybackBar({ time, duration, playing, onPlayPause, onReset, onSeek, onHover }) {
  const trackRef = React.useRef(null);
  const [dragging, setDragging] = React.useState(false);

  const timeFromEvent = React.useCallback((e) => {
    const rect = trackRef.current.getBoundingClientRect();
    const x = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    return x * duration;
  }, [duration]);

  const onTrackMove = (e) => {
    if (!trackRef.current) return;
    const t = timeFromEvent(e);
    if (dragging) {
      onSeek(t);
    } else {
      onHover(t);
    }
  };

  const onTrackLeave = () => {
    if (!dragging) onHover(null);
  };

  const onTrackDown = (e) => {
    setDragging(true);
    const t = timeFromEvent(e);
    onSeek(t);
    onHover(null);
  };

  React.useEffect(() => {
    if (!dragging) return;
    const onUp = () => setDragging(false);
    const onMove = (e) => {
      if (!trackRef.current) return;
      const t = timeFromEvent(e);
      onSeek(t);
    };
    window.addEventListener('mouseup', onUp);
    window.addEventListener('mousemove', onMove);
    return () => {
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('mousemove', onMove);
    };
  }, [dragging, timeFromEvent, onSeek]);

  const pct = duration > 0 ? (time / duration) * 100 : 0;
  const fmt = (t) => {
    const total = Math.max(0, t);
    const m = Math.floor(total / 60);
    const s = Math.floor(total % 60);
    const cs = Math.floor((total * 100) % 100);
    return `${String(m).padStart(1, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  };

  const mono = 'JetBrains Mono, ui-monospace, SFMono-Regular, monospace';

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '8px 16px',
      background: 'rgba(20,20,20,0.92)',
      borderTop: '1px solid rgba(255,255,255,0.08)',
      width: '100%',
      maxWidth: 680,
      alignSelf: 'center',

      borderRadius: 8,
      color: '#f6f4ef',
      fontFamily: 'Inter, system-ui, sans-serif',
      userSelect: 'none',
      flexShrink: 0,
    }}>
      <IconButton onClick={onReset} title="Return to start (0)">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M3 2v10M12 2L5 7l7 5V2z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"/>
        </svg>
      </IconButton>
      <IconButton onClick={onPlayPause} title="Play/pause (space)">
        {playing ? (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <rect x="3" y="2" width="3" height="10" fill="currentColor"/>
            <rect x="8" y="2" width="3" height="10" fill="currentColor"/>
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M3 2l9 5-9 5V2z" fill="currentColor"/>
          </svg>
        )}
      </IconButton>

      {/* Current time: fixed width so it doesn't thrash */}
      <div style={{
        fontFamily: mono,
        fontSize: 12,
        fontVariantNumeric: 'tabular-nums',
        width: 64, textAlign: 'right',
        color: '#f6f4ef',
      }}>
        {fmt(time)}
      </div>

      {/* Scrub track */}
      <div
        ref={trackRef}
        onMouseMove={onTrackMove}
        onMouseLeave={onTrackLeave}
        onMouseDown={onTrackDown}
        style={{
          flex: 1,
          height: 22,
          position: 'relative',
          cursor: 'pointer',
          display: 'flex', alignItems: 'center',
        }}
      >
        <div style={{
          position: 'absolute',
          left: 0, right: 0, height: 4,
          background: 'rgba(255,255,255,0.12)',
          borderRadius: 2,
        }}/>
        <div style={{
          position: 'absolute',
          left: 0, width: `${pct}%`, height: 4,
          background: 'oklch(72% 0.12 250)',
          borderRadius: 2,
        }}/>
        <div style={{
          position: 'absolute',
          left: `${pct}%`, top: '50%',
          width: 12, height: 12,
          marginLeft: -6, marginTop: -6,
          background: '#fff',
          borderRadius: 6,
          boxShadow: '0 2px 4px rgba(0,0,0,0.4)',
        }}/>
      </div>

      {/* Duration: fixed width */}
      <div style={{
        fontFamily: mono,
        fontSize: 12,
        fontVariantNumeric: 'tabular-nums',
        width: 64, textAlign: 'left',
        color: 'rgba(246,244,239,0.55)',
      }}>
        {fmt(duration)}
      </div>
    </div>
  );
}

function IconButton({ children, onClick, title }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button
      onClick={onClick}
      title={title}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: 28, height: 28,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: hover ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 6,
        color: '#f6f4ef',
        cursor: 'pointer',
        padding: 0,
        transition: 'background 120ms',
      }}
    >
      {children}
    </button>
  );
}


Object.assign(window, {
  Easing, interpolate, animate, clamp,
  TimelineContext, useTime, useTimeline,
  Sprite, SpriteContext, useSprite,
  TextSprite, ImageSprite, RectSprite,
  Stage, PlaybackBar,
});



/* ===== SCENES ===== */

// scenes.jsx — Osaka Oaks LLC promotional video scenes
// Mounts as a single root component <OsakaOaksVideo/> inside a DC via x-import.
// Relies on globals from animations.jsx: Stage, Sprite, useTime, useSprite,
//   Easing, interpolate, animate, clamp.
// (These names are in-scope: video.jsx = animations.jsx + this file concatenated.)

// ── Brand tokens ─────────────────────────────────────────────────────────────
const C = {
  navy:    '#0a1830',   // deep base
  navy2:   '#0d2140',   // mid panel
  navy3:   '#102a52',   // lighter accent fill
  ink:     '#060f1f',   // near-black vignette
  gold:    '#c8a24a',   // federal gold
  goldHi:  '#e6c878',   // gold highlight
  goldDim: '#8f7434',
  paper:   '#f4f1e9',   // warm white
  mute:    'rgba(244,241,233,0.62)',
  faint:   'rgba(244,241,233,0.34)',
  line:    'rgba(200,162,74,0.30)',
};
const SERIF = "'Source Serif 4', Georgia, serif";
const SANS  = "'Libre Franklin', system-ui, sans-serif";
const JP    = "'Noto Sans JP', sans-serif";
const MONO  = "'JetBrains Mono', ui-monospace, monospace";

// ── Particle data-network field (deterministic, driven by timeline) ──────────
function ParticleField({ density = 0.9, opacity = 1, hue = 'gold' }) {
  const time = useTime();
  const ref = React.useRef(null);
  const W = 1920, H = 1080;
  // stable particle seed
  const pts = React.useMemo(() => {
    const n = Math.round(74 * density);
    const arr = [];
    let s = 91;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return (s % 10000) / 10000; };
    for (let i = 0; i < n; i++) {
      arr.push({
        x: rnd() * W, y: rnd() * H,
        vx: (rnd() - 0.5) * 10, vy: (rnd() - 0.5) * 10,
        r: 1 + rnd() * 1.8,
      });
    }
    return arr;
  }, [density]);

  React.useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    const lineCol = hue === 'gold' ? '200,162,74' : '120,160,220';
    const dotCol  = hue === 'gold' ? '230,200,120' : '170,200,240';
    const live = pts.map(p => {
      let x = (p.x + p.vx * time) % W; if (x < 0) x += W;
      let y = (p.y + p.vy * time) % H; if (y < 0) y += H;
      return { x, y, r: p.r };
    });
    // connections
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const dx = live[i].x - live[j].x, dy = live[i].y - live[j].y;
        const d = Math.hypot(dx, dy);
        if (d < 190) {
          const a = (1 - d / 190) * 0.4 * opacity;
          ctx.strokeStyle = `rgba(${lineCol},${a})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(live[i].x, live[i].y); ctx.lineTo(live[j].x, live[j].y); ctx.stroke();
        }
      }
    }
    // dots
    for (const p of live) {
      ctx.fillStyle = `rgba(${dotCol},${0.7 * opacity})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
  });

  return <canvas ref={ref} width={W} height={H}
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />;
}

// ── Vignette overlay ─────────────────────────────────────────────────────────
function Vignette({ strength = 0.85 }) {
  return <div style={{
    position: 'absolute', inset: 0, pointerEvents: 'none',
    background: `radial-gradient(120% 100% at 50% 42%, transparent 38%, rgba(6,15,31,${strength}) 100%)`,
  }} />;
}

// ── Oak tree silhouette (organic canopy, atmospheric) ────────────────────────
// Stroke-drawn so it can "grow" via stroke-dashoffset; filled canopy clusters.
function OakTree({ color = C.gold, width = 520, grow = 1, opacity = 1, style = {} }) {
  // canopy blobs (cx, cy, r) forming a broad oak crown
  const blobs = [
    [200,150,86],[120,185,70],[280,185,70],[160,118,58],[240,118,58],
    [200,205,78],[95,235,52],[305,235,52],[200,96,46],[150,205,56],[250,205,56],
  ];
  const canopyOp = clamp((grow - 0.15) / 0.85, 0, 1);
  return (
    <svg viewBox="0 0 400 470" width={width} style={{ overflow: 'visible', opacity, ...style }}>
      <defs>
        <radialGradient id="oakcan" cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor={color} stopOpacity="0.9"/>
          <stop offset="100%" stopColor={color} stopOpacity="0.55"/>
        </radialGradient>
      </defs>
      {/* trunk + roots + branches */}
      <path d="M200 470 L200 250 M200 300 C200 270 168 255 150 235 M200 285 C200 258 232 246 252 226 M200 320 C200 300 176 292 162 280 M200 470 C200 470 170 455 150 458 M200 470 C200 470 232 455 252 458"
        fill="none" stroke={color} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round"
        strokeDasharray="700" strokeDashoffset={700 * (1 - clamp(grow / 0.55, 0, 1))} opacity="0.92"/>
      {/* canopy */}
      <g style={{ opacity: canopyOp, transform: `scale(${0.84 + 0.16 * canopyOp})`, transformOrigin: '200px 165px' }}>
        {blobs.map((b, i) => (
          <circle key={i} cx={b[0]} cy={b[1]} r={b[2]} fill="url(#oakcan)" />
        ))}
      </g>
    </svg>
  );
}

// ── Shield mark with oak motif (the Osaka Oaks logo) ─────────────────────────
function ShieldMark({ size = 240, color = C.gold, fill = 'none', draw = 1, style = {} }) {
  const len = 760;
  return (
    <svg viewBox="0 0 200 230" width={size} style={{ overflow: 'visible', ...style }}>
      {/* shield outline */}
      <path d="M100 8 L186 36 L186 110 C186 168 146 206 100 222 C54 206 14 168 14 110 L14 36 Z"
        fill={fill} stroke={color} strokeWidth="5"
        strokeDasharray={len} strokeDashoffset={len * (1 - clamp(draw / 0.6, 0, 1))}
        strokeLinejoin="round"/>
      {/* inner rule */}
      <path d="M100 22 L173 46 L173 108 C173 158 139 191 100 205 C61 191 27 158 27 108 L27 46 Z"
        fill="none" stroke={color} strokeWidth="1.6" opacity={clamp((draw - 0.55) / 0.45, 0, 1) * 0.6}/>
      {/* oak tree inside */}
      <g style={{ opacity: clamp((draw - 0.5) / 0.5, 0, 1), transform: `translate(60px,52px) scale(0.2)`, transformOrigin: '0 0' }}>
        <path d="M200 410 L200 250 M200 300 C200 272 168 258 152 240 M200 288 C200 262 232 250 250 230"
          fill="none" stroke={color} strokeWidth="16" strokeLinecap="round"/>
        <circle cx="200" cy="160" r="92" fill={color} opacity="0.92"/>
        <circle cx="128" cy="195" r="60" fill={color} opacity="0.9"/>
        <circle cx="272" cy="195" r="60" fill={color} opacity="0.9"/>
        <circle cx="200" cy="110" r="52" fill={color} opacity="0.9"/>
      </g>
    </svg>
  );
}

// ── Bilingual subtitle bar (film-style, English primary / Japanese below) ────
function Caption({ en, jp, y = 936 }) {
  const { localTime, duration } = useSprite();
  const fadeIn = clamp(localTime / 0.5, 0, 1);
  const fadeOut = clamp((duration - localTime) / 0.45, 0, 1);
  const op = Math.min(fadeIn, fadeOut);
  return (
    <div style={{
      position: 'absolute', left: '50%', top: y, transform: 'translateX(-50%)',
      width: 1500, textAlign: 'center', opacity: op,
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 9,
    }}>
      <div style={{
        fontFamily: SANS, fontSize: 33, fontWeight: 500, color: C.paper,
        letterSpacing: '0.01em', lineHeight: 1.25, textShadow: '0 2px 18px rgba(0,0,0,0.7)',
        textWrap: 'pretty', maxWidth: 1320,
      }}>{en}</div>
      <div style={{
        fontFamily: JP, fontSize: 23, fontWeight: 400, color: 'rgba(244,241,233,0.78)',
        letterSpacing: '0.02em', lineHeight: 1.4, textShadow: '0 2px 14px rgba(0,0,0,0.7)',
        textWrap: 'pretty', maxWidth: 1280,
      }}>{jp}</div>
    </div>
  );
}

// ── Eyebrow / kicker label with rule lines ───────────────────────────────────
function Kicker({ children, color = C.gold, delay = 0, x = '50%', y = 0, center = true }) {
  const { localTime } = useSprite();
  const op = clamp((localTime - delay) / 0.5, 0, 1);
  const w = 46 * op;
  return (
    <div style={{
      position: 'absolute', left: x, top: y,
      transform: center ? 'translateX(-50%)' : 'none',
      display: 'flex', alignItems: 'center', gap: 16, opacity: op,
    }}>
      <span style={{ width: w, height: 1, background: color, display: 'inline-block' }} />
      <span style={{
        fontFamily: SANS, fontSize: 18, fontWeight: 600, color,
        letterSpacing: '0.42em', textTransform: 'uppercase', whiteSpace: 'nowrap',
      }}>{children}</span>
      <span style={{ width: w, height: 1, background: color, display: 'inline-block' }} />
    </div>
  );
}

// ── Perspective digital grid (floor) ────────────────────────────────────────
function Grid({ progress = 1, color = '200,162,74', y = 560 }) {
  const op = clamp(progress, 0, 1);
  const lines = [];
  for (let i = 0; i <= 22; i++) {
    const x = (i / 22) * 1920;
    lines.push(<line key={'v' + i} x1={x} y1={y} x2={960 + (x - 960) * 6} y2={1080}
      stroke={`rgba(${color},${0.16 * op})`} strokeWidth="1" />);
  }
  for (let j = 0; j <= 9; j++) {
    const t = j / 9;
    const yy = y + (1080 - y) * t * t;
    lines.push(<line key={'h' + j} x1={0} y1={yy} x2={1920} y2={yy}
      stroke={`rgba(${color},${0.16 * op * (1 - t * 0.5)})`} strokeWidth="1" />);
  }
  return <svg viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>{lines}</svg>;
}

// ── SCENE 1 — Hook / Hero ────────────────────────────────────────────────────
function Scene1() {
  const t = useSprite().localTime;
  const words = ['Veteran-Led.', 'Security-Cleared.', 'Globally Connected.'];
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <ParticleField density={0.95} opacity={clamp(t / 1.6, 0, 1)} />
      <Grid progress={clamp((t - 0.4) / 2, 0, 1)} y={620} />
      {/* drifting oak silhouette, atmospheric right */}
      <div style={{
        position: 'absolute', right: -40, bottom: -30, opacity: 0.16,
        transform: `translateX(${interpolate([0, 9], [40, -20])(t)}px)`,
      }}>
        <OakTree color={C.gold} width={760} grow={clamp(t / 3, 0, 1)} />
      </div>
      <Vignette strength={0.9} />

      <Sprite start={0.6} end={9.5}><Kicker delay={0} y={250}>Service-Disabled Veteran-Owned Small Business</Kicker></Sprite>

      {/* hero tagline */}
      <div style={{ position: 'absolute', left: '50%', top: 330, transform: 'translateX(-50%)', textAlign: 'center', width: 1500 }}>
        {words.map((w, i) => {
          const d = 1.7 + i * 0.85;
          const op = clamp((t - d) / 0.7, 0, 1);
          const ty = (1 - Easing.easeOutCubic(op)) * 26;
          return (
            <div key={i} style={{
              fontFamily: SERIF, fontWeight: 600, fontSize: 92, lineHeight: 1.12,
              color: C.gold, opacity: op, transform: `translateY(${ty}px)`,
              letterSpacing: '-0.01em', textShadow: '0 4px 40px rgba(200,162,74,0.18)',
            }}>{w}</div>
          );
        })}
      </div>

      <Sprite start={6.0} end={9.5}>
        <div style={{
          position: 'absolute', left: '50%', top: 690, transform: 'translateX(-50%)',
          fontFamily: JP, fontSize: 30, fontWeight: 400, color: C.goldHi,
          letterSpacing: '0.3em', opacity: clamp((t - 6) / 0.8, 0, 1),
        }}>地方を、守る。</div>
      </Sprite>

      <Sprite start={0.5} end={9.5}><Caption en="Across regional Japan, governments, schools, and businesses face a new kind of risk." jp="日本の地方では、自治体・学校・企業が新たなリスクに直面しています。" /></Sprite>
    </div>
  );
}

// ── Line icons (simple, institutional) ───────────────────────────────────────
const ALERT = 'oklch(62% 0.17 28)';
function Icon({ name, size = 64, color = C.gold, stroke = 4 }) {
  const common = { fill: 'none', stroke: color, strokeWidth: stroke, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const paths = {
    lock: <g {...common}><rect x="14" y="30" width="36" height="28" rx="3"/><path d="M22 30v-8a10 10 0 0120 0v8"/><circle cx="32" cy="44" r="3" fill={color}/></g>,
    shield: <g {...common}><path d="M32 8l20 7v15c0 14-9 22-20 27-11-5-20-13-20-27V15z"/><path d="M24 32l6 6 12-13"/></g>,
    globe: <g {...common}><circle cx="32" cy="32" r="22"/><path d="M10 32h44M32 10c7 8 7 36 0 44M32 10c-7 8-7 36 0 44"/></g>,
    bridge: <g {...common}><path d="M6 24c10 0 14-8 26-8s16 8 26 8"/><path d="M6 24v22M58 24v22M19 28v18M45 28v18M32 22v24"/><path d="M6 46h52"/></g>,
    chat: <g {...common}><path d="M10 16h44v26H30l-12 9v-9h-8z"/></g>,
  };
  return <svg viewBox="0 0 64 64" width={size} height={size} style={{ overflow: 'visible' }}>{paths[name]}</svg>;
}

// ── SCENE 2 — Problem ─────────────────────────────────────────────────────────
function Scene2() {
  const t = useSprite().localTime;
  // alert pulse rings
  const pulse = (t * 0.9) % 1;
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <ParticleField density={0.7} opacity={0.5} />
      <Grid progress={0.5} y={640} />
      <Vignette strength={0.92} />

      <Sprite start={0.2} end={10}><Kicker delay={0} y={150} color={ALERT}>The Threat Landscape</Kicker></Sprite>

      {/* threat node with pulsing rings + lock */}
      <div style={{ position: 'absolute', left: 360, top: 360, transform: 'translate(-50%,-50%)' }}>
        {[0, 0.5].map((off, i) => {
          const p = (pulse + off) % 1;
          return <div key={i} style={{
            position: 'absolute', left: '50%', top: '50%', transform: `translate(-50%,-50%) scale(${0.4 + p * 2.6})`,
            width: 150, height: 150, borderRadius: '50%', border: `2px solid ${ALERT}`,
            opacity: (1 - p) * 0.5 * clamp((t - 0.6) / 0.6, 0, 1),
          }} />;
        })}
        <div style={{
          width: 132, height: 132, borderRadius: '50%', background: 'rgba(0,0,0,0.35)',
          border: `2px solid rgba(255,120,90,0.5)`, display: 'flex', alignItems: 'center', justifyContent: 'center',
          opacity: clamp((t - 0.5) / 0.6, 0, 1), boxShadow: `0 0 60px rgba(220,90,60,0.3)`,
        }}><Icon name="lock" size={64} color={ALERT} /></div>
      </div>

      {/* two speech bubbles that can't connect */}
      <div style={{ position: 'absolute', right: 240, top: 300, opacity: clamp((t - 3) / 0.8, 0, 1) }}>
        <Bubble label="日本語" sub="Japanese" align="right" />
      </div>
      <div style={{ position: 'absolute', right: 520, top: 470, opacity: clamp((t - 4) / 0.8, 0, 1) }}>
        <Bubble label="English" sub="ビジネス英語" align="left" />
      </div>
      {/* broken link between */}
      <svg viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: clamp((t - 4.6) / 0.8, 0, 1) }}>
        <path d="M1310 380 L1430 470" stroke={C.faint} strokeWidth="2.5" strokeDasharray="10 12" fill="none" />
        <text x="1370" y="415" fill={ALERT} fontFamily={MONO} fontSize="34" textAnchor="middle">✕</text>
      </svg>

      <Sprite start={0.3} end={10}><Caption en="Cyber threats are rising — and the language of global business can feel just out of reach." jp="サイバー脅威が増大する一方、グローバルビジネスの言語は遠い存在のままです。" /></Sprite>
    </div>
  );
}

function Bubble({ label, sub, align }) {
  return (
    <div style={{
      background: 'rgba(13,33,64,0.85)', border: `1.5px solid ${C.line}`, borderRadius: 14,
      padding: '20px 30px', minWidth: 220, textAlign: align === 'right' ? 'right' : 'left',
      backdropFilter: 'blur(4px)',
    }}>
      <div style={{ fontFamily: JP, fontSize: 38, fontWeight: 500, color: C.paper }}>{label}</div>
      <div style={{ fontFamily: SANS, fontSize: 17, color: C.mute, letterSpacing: '0.08em', marginTop: 4 }}>{sub}</div>
    </div>
  );
}

// ── Gold light rays (radial shimmer) ─────────────────────────────────────────
function Rays({ progress = 1, cx = 960, cy = 430 }) {
  const op = clamp(progress, 0, 1);
  const rays = [];
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + 0.2;
    const len = 760;
    rays.push(<line key={i} x1={cx} y1={cy} x2={cx + Math.cos(ang) * len} y2={cy + Math.sin(ang) * len}
      stroke="rgba(230,200,120,0.10)" strokeWidth={i % 2 ? 1 : 2.5} />);
  }
  return <svg viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: op, transform: `rotate(${progress * 6}deg)`, transformOrigin: `${cx}px ${cy}px` }}>{rays}</svg>;
}

// ── SCENE 3 — Brand Reveal ───────────────────────────────────────────────────
function Scene3() {
  const t = useSprite().localTime;
  const draw = clamp((t - 0.6) / 2.4, 0, 1);
  const glow = clamp((t - 2.4) / 1.2, 0, 1);
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <ParticleField density={0.6} opacity={interpolate([0, 1.4, 3], [0.7, 0.3, 0.18])(t)} />
      <Rays progress={glow * 0.9 + Math.sin(t * 1.4) * 0.05} cy={420} />
      <Vignette strength={0.92} />

      {/* shield */}
      <div style={{
        position: 'absolute', left: '50%', top: 200, transform: `translateX(-50%) scale(${0.9 + glow * 0.06})`,
        filter: `drop-shadow(0 0 ${28 * glow}px rgba(200,162,74,0.4))`,
      }}>
        <ShieldMark size={250} color={C.gold} draw={draw} />
      </div>

      {/* wordmark */}
      <div style={{ position: 'absolute', left: '50%', top: 500, transform: 'translateX(-50%)', textAlign: 'center', width: 1500 }}>
        <div style={{
          fontFamily: SERIF, fontWeight: 600, fontSize: 96, letterSpacing: '0.06em', color: C.paper,
          opacity: clamp((t - 2.6) / 0.8, 0, 1), transform: `translateY(${(1 - clamp((t - 2.6) / 0.8, 0, 1)) * 20}px)`,
        }}>OSAKA OAKS</div>
        <div style={{
          fontFamily: SANS, fontWeight: 600, fontSize: 26, letterSpacing: '0.62em', color: C.gold, marginTop: 10,
          opacity: clamp((t - 3.1) / 0.8, 0, 1), paddingLeft: '0.62em',
        }}>L L C</div>
        <div style={{
          width: clamp((t - 3.6) / 0.8, 0, 1) * 420, height: 1, background: C.line, margin: '26px auto 0',
        }} />
        <div style={{
          fontFamily: SANS, fontWeight: 500, fontSize: 27, color: C.mute, marginTop: 24, letterSpacing: '0.04em',
          opacity: clamp((t - 4.2) / 0.8, 0, 1),
        }}>Cybersecurity &amp; Business English Consulting</div>
        <div style={{
          fontFamily: JP, fontWeight: 400, fontSize: 22, color: C.faint, marginTop: 12, letterSpacing: '0.1em',
          opacity: clamp((t - 4.6) / 0.8, 0, 1),
        }}>サイバーセキュリティ＆ビジネス英語コンサルティング</div>
      </div>

      <Sprite start={0.4} end={12}><Caption en="Osaka Oaks brings both together — cybersecurity expertise and practical Business English, in one trusted partner." jp="オオサカオークスは、サイバーセキュリティと実践的ビジネス英語を、一つの信頼できるパートナーに。" /></Sprite>
    </div>
  );
}

// ── SCENE 4 — Three Pillars ──────────────────────────────────────────────────
function Scene4() {
  const t = useSprite().localTime;
  const pillars = [
    { icon: 'shield', en: 'Cybersecurity Solutions', jp: 'サイバーセキュリティ', desc: 'Tailored protection for governments, schools, and SMEs.' },
    { icon: 'globe',  en: 'Business English Training', jp: 'ビジネス英語研修', desc: 'Real-world English for confident global communication.' },
    { icon: 'bridge', en: 'Regional Empowerment', jp: '地域の成長支援', desc: 'Growth that reaches U.S. and global markets.' },
  ];
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <ParticleField density={0.55} opacity={0.28} />
      <Grid progress={0.6} y={720} />
      <Vignette strength={0.92} />

      <Sprite start={0.2} end={15}><Kicker delay={0} y={150}>Our Practice</Kicker></Sprite>
      <div style={{
        position: 'absolute', left: '50%', top: 200, transform: 'translateX(-50%)',
        fontFamily: SERIF, fontWeight: 600, fontSize: 58, color: C.paper, textAlign: 'center',
        opacity: clamp((t - 0.4) / 0.7, 0, 1),
      }}>Three disciplines. One partner.</div>

      <div style={{ position: 'absolute', left: '50%', top: 360, transform: 'translateX(-50%)', display: 'flex', gap: 44 }}>
        {pillars.map((p, i) => {
          const d = 1.0 + i * 1.1;
          const op = clamp((t - d) / 0.7, 0, 1);
          const ty = (1 - Easing.easeOutCubic(op)) * 44;
          return (
            <div key={i} style={{
              width: 420, height: 470, background: 'linear-gradient(180deg, rgba(16,42,82,0.7), rgba(10,24,48,0.7))',
              border: `1.5px solid ${C.line}`, borderRadius: 8, padding: '52px 44px',
              opacity: op, transform: `translateY(${ty}px)`,
              boxShadow: '0 24px 70px rgba(0,0,0,0.4)', backdropFilter: 'blur(3px)',
              display: 'flex', flexDirection: 'column',
            }}>
              <div style={{ fontFamily: MONO, fontSize: 18, color: C.goldDim, letterSpacing: '0.2em' }}>0{i + 1}</div>
              <div style={{ marginTop: 36, marginBottom: 40 }}><Icon name={p.icon} size={76} color={C.gold} stroke={3.4} /></div>
              <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 34, color: C.paper, lineHeight: 1.15 }}>{p.en}</div>
              <div style={{ fontFamily: JP, fontSize: 21, color: C.gold, marginTop: 10, letterSpacing: '0.06em' }}>{p.jp}</div>
              <div style={{ width: 54, height: 1, background: C.line, margin: '24px 0' }} />
              <div style={{ fontFamily: SANS, fontSize: 19, color: C.mute, lineHeight: 1.5, textWrap: 'pretty' }}>{p.desc}</div>
            </div>
          );
        })}
      </div>

      <Sprite start={0.3} end={15}><Caption en="Tailored protection. Confident communication. Growth that reaches global markets." jp="最適な防御。自信ある対話。世界市場へ届く成長。" /></Sprite>
    </div>
  );
}

// ── SDVOSB circular seal ─────────────────────────────────────────────────────
function Seal({ size = 200, stamp = 1 }) {
  const sc = 0.85 + 0.15 * Easing.easeOutBack(clamp(stamp, 0, 1));
  return (
    <svg viewBox="0 0 200 200" width={size} style={{ transform: `scale(${sc})`, opacity: clamp(stamp / 0.4, 0, 1) }}>
      <defs>
        <path id="ring" d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0" />
      </defs>
      <circle cx="100" cy="100" r="92" fill="none" stroke={C.gold} strokeWidth="2" />
      <circle cx="100" cy="100" r="84" fill="none" stroke={C.gold} strokeWidth="1" opacity="0.5" />
      <circle cx="100" cy="100" r="58" fill="rgba(200,162,74,0.06)" stroke={C.gold} strokeWidth="1.5" />
      <text fill={C.gold} fontFamily={SANS} fontSize="11.5" fontWeight="700" letterSpacing="2.4">
        <textPath href="#ring" startOffset="3%">SERVICE-DISABLED · VETERAN-OWNED · SMALL BUSINESS ·</textPath>
      </text>
      {/* star */}
      <path d="M100 64 l8.5 26.2 27.5 0 -22.3 16.2 8.5 26.2 -22.3-16.2 -22.3 16.2 8.5-26.2 -22.3-16.2 27.5 0z" fill={C.gold} />
      <text x="100" y="138" fill={C.goldHi} fontFamily={SANS} fontSize="17" fontWeight="800" textAnchor="middle" letterSpacing="3">SDVOSB</text>
    </svg>
  );
}

// ── SCENE 5 — Credibility & Credentials ──────────────────────────────────────
function Scene5() {
  const t = useSprite().localTime;
  const creds = [
    ['SAM.gov', 'Active Registration'],
    ['UEI', 'MUGPMK51DFB4'],
    ['CAGE', '11WZ2'],
  ];
  const naics = ['541512', '541519', '541611', '541690', '561621'];
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <ParticleField density={0.5} opacity={0.24} />
      <Vignette strength={0.94} />

      <Sprite start={0.2} end={10}><Kicker delay={0} y={130}>Credentials &amp; Trust</Kicker></Sprite>

      <div style={{ position: 'absolute', left: 250, top: 290, opacity: clamp((t - 0.6) / 0.6, 0, 1) }}>
        <Seal size={300} stamp={clamp((t - 0.6) / 0.9, 0, 1)} />
        <div style={{
          marginTop: 40, fontFamily: SERIF, fontSize: 30, color: C.paper, fontWeight: 600,
          opacity: clamp((t - 1.6) / 0.7, 0, 1), textAlign: 'center', width: 300,
        }}>Jarrel Spiller</div>
        <div style={{
          fontFamily: SANS, fontSize: 18, color: C.gold, letterSpacing: '0.3em', textAlign: 'center', width: 300, marginTop: 6,
          opacity: clamp((t - 1.8) / 0.7, 0, 1),
        }}>CHIEF EXECUTIVE OFFICER</div>
      </div>

      {/* credentials ledger */}
      <div style={{ position: 'absolute', left: 760, top: 300, width: 920 }}>
        <div style={{ fontFamily: SANS, fontSize: 19, letterSpacing: '0.3em', color: C.mute, marginBottom: 24, opacity: clamp((t - 1) / 0.6, 0, 1) }}>FEDERAL REGISTRATION</div>
        {creds.map((c, i) => {
          const d = 1.4 + i * 0.5;
          const op = clamp((t - d) / 0.5, 0, 1);
          return (
            <div key={i} style={{
              display: 'flex', alignItems: 'baseline', gap: 24, padding: '18px 0',
              borderBottom: `1px solid ${C.line}`, opacity: op, transform: `translateX(${(1 - op) * 24}px)`,
            }}>
              <div style={{ fontFamily: SANS, fontSize: 22, fontWeight: 600, color: C.gold, width: 200, letterSpacing: '0.05em' }}>{c[0]}</div>
              <div style={{ fontFamily: MONO, fontSize: 32, color: C.paper, letterSpacing: '0.06em' }}>{c[1]}</div>
            </div>
          );
        })}
        <div style={{ fontFamily: SANS, fontSize: 19, letterSpacing: '0.3em', color: C.mute, margin: '34px 0 18px', opacity: clamp((t - 3.4) / 0.6, 0, 1) }}>NAICS CODES</div>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          {naics.map((n, i) => {
            const op = clamp((t - (3.6 + i * 0.18)) / 0.4, 0, 1);
            return <div key={i} style={{
              fontFamily: MONO, fontSize: 24, color: C.goldHi, padding: '10px 20px',
              border: `1px solid ${C.line}`, borderRadius: 4, background: 'rgba(200,162,74,0.05)',
              opacity: op, transform: `scale(${0.9 + op * 0.1})`,
            }}>{n}</div>;
          })}
        </div>
      </div>

      <Sprite start={0.3} end={10}><Caption en="Veteran-led and built on discipline — bridging Japan and the United States, with services you can trust." jp="退役軍人が率い、規律に基づく。日本と米国を結ぶ、信頼できるサービス。" /></Sprite>
    </div>
  );
}

window.OOSeal = Seal;
window.OOScene5 = Scene5;
// ── SCENE 6 — CTA / End Card ─────────────────────────────────────────────────
function Scene6() {
  const t = useSprite().localTime;
  const grow = clamp((t - 0.3) / 2.6, 0, 1);
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <ParticleField density={0.5} opacity={0.22} />
      <Rays progress={clamp((t - 1) / 1.4, 0, 1) * 0.7} cy={420} />
      {/* oak grows behind */}
      <div style={{ position: 'absolute', left: '50%', top: 90, transform: 'translateX(-50%)', opacity: 0.2 }}>
        <OakTree color={C.gold} width={620} grow={grow} />
      </div>
      <Vignette strength={0.92} />

      <div style={{
        position: 'absolute', left: '50%', top: 250, transform: 'translateX(-50%)',
        opacity: clamp((t - 1.4) / 0.8, 0, 1),
      }}><ShieldMark size={130} color={C.gold} draw={1} /></div>

      <div style={{ position: 'absolute', left: '50%', top: 400, transform: 'translateX(-50%)', textAlign: 'center', width: 1600 }}>
        <div style={{
          fontFamily: SERIF, fontWeight: 600, fontSize: 84, letterSpacing: '0.05em', color: C.paper,
          opacity: clamp((t - 1.7) / 0.8, 0, 1),
        }}>OSAKA OAKS LLC</div>
        <div style={{
          fontFamily: SANS, fontWeight: 600, fontSize: 22, letterSpacing: '0.34em', color: C.gold, marginTop: 16,
          opacity: clamp((t - 2.1) / 0.8, 0, 1),
        }}>VETERAN-LED · SECURITY-CLEARED · GLOBALLY CONNECTED</div>

        {/* CTA */}
        <div style={{
          marginTop: 52, display: 'inline-block', padding: '20px 56px', borderRadius: 6,
          background: `linear-gradient(180deg, ${C.goldHi}, ${C.gold})`,
          opacity: clamp((t - 2.8) / 0.7, 0, 1), transform: `translateY(${(1 - clamp((t - 2.8) / 0.7, 0, 1)) * 16}px)`,
          boxShadow: '0 12px 40px rgba(200,162,74,0.3)',
        }}>
          <span style={{ fontFamily: SANS, fontSize: 28, fontWeight: 700, color: C.ink, letterSpacing: '0.06em' }}>Request a Consultation</span>
        </div>

        {/* contact row */}
        <div style={{
          marginTop: 54, display: 'flex', justifyContent: 'center', gap: 40, flexWrap: 'wrap',
          opacity: clamp((t - 3.4) / 0.8, 0, 1), fontFamily: SANS, fontSize: 22, color: C.paper,
        }}>
          <span>osakaoaks.org</span>
          <span style={{ color: C.line }}>|</span>
          <span>jarrel.spiller@osakaoaks.org</span>
          <span style={{ color: C.line }}>|</span>
          <span>(832) 847-5186</span>
          <span style={{ color: C.line }}>|</span>
          <span>Austin, Texas</span>
        </div>
        <div style={{
          marginTop: 26, fontFamily: MONO, fontSize: 17, color: C.faint, letterSpacing: '0.1em',
          opacity: clamp((t - 4) / 0.8, 0, 1),
        }}>SDVOSB · SAM.gov ACTIVE · UEI MUGPMK51DFB4 · CAGE 11WZ2</div>
      </div>
    </div>
  );
}

// ── Scene scheduling with crossfades ─────────────────────────────────────────
function SceneWrap({ start, end, fade = 0.55, children }) {
  const time = useTime();
  if (time < start - 0.01 || time > end + 0.01) return null;
  const local = time - start;
  const dur = end - start;
  const op = Math.min(clamp(local / fade, 0, 1), clamp((dur - local) / fade, 0, 1));
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: op }}>
      <Sprite start={start} end={end}>{children}</Sprite>
    </div>
  );
}

const SCENES = [
  [Scene1, 0,    9.5],
  [Scene2, 9.5,  19.5],
  [Scene3, 19.5, 31.5],
  [Scene4, 31.5, 46.5],
  [Scene5, 46.5, 56.5],
  [Scene6, 56.5, 65],
];

function TimeLabel() {
  const tl = useTimeline();
  const t = tl.time;
  React.useEffect(() => {
    window.__seek = (v) => { tl.setPlaying(false); tl.setTime(v); };
    const root = document.querySelector('[data-oo-root]');
    if (root) root.setAttribute('data-screen-label', `t=${t.toFixed(0)}s`);
  });
  return null;
}

function OsakaOaksVideo() {
  return (
    <div data-oo-root style={{ position: 'absolute', inset: 0 }}>
      <Stage width={1920} height={1080} duration={65} background={C.navy} persistKey="osakaoaks">
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(140% 120% at 50% 0%, ${C.navy3} 0%, ${C.navy} 46%, ${C.ink} 100%)` }} />
        <TimeLabel />
        {SCENES.map(([Comp, s, e], i) => (
          <SceneWrap key={i} start={s} end={e}><Comp /></SceneWrap>
        ))}
        {/* cinematic letterbox */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 44, background: C.ink, opacity: 0.9 }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 44, background: C.ink, opacity: 0.9 }} />
      </Stage>
    </div>
  );
}

window.OOScene6 = Scene6;
window.OsakaOaksVideo = OsakaOaksVideo;
window.OORays = Rays;
window.OOScene3 = Scene3;
window.OOIcon = Icon;
window.OOScene2 = Scene2;
window.OOGrid = Grid;
window.OOScene1 = Scene1;
window.OOCaption = Caption;
window.OOKicker = Kicker;
window.OOOakTree = OakTree;
window.OOShieldMark = ShieldMark;
window.OOParticleField = ParticleField;
window.OOVignette = Vignette;
window.OO_C = C;
window.OO_FONTS = { SERIF, SANS, JP, MONO };
