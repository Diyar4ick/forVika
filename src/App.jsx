import { useEffect, useRef, useState } from 'react'
import { createAudio } from './audio.js'

const INTRO = [
  'Этот кот обычно ни к кому не подходит первым…',
  'Кажется, он решил задержаться и присмотреться',
]
const FINAL = 'У котов отличный вкус на тех, с кем хочется находиться рядом'
const TRUST = [0, 50, 100]
const WARM = [0, 0.45, 1]
const HOLD_MS = 1300
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

/* плавный счётчик доверия */
function useTween(target) {
  const [v, setV] = useState(target)
  const cur = useRef(target)
  useEffect(() => {
    const from = cur.current, t0 = performance.now()
    let raf
    const f = (now) => {
      const t = clamp((now - t0) / 1000, 0, 1)
      cur.current = from + (target - from) * (1 - Math.pow(1 - t, 3))
      setV(cur.current)
      if (t < 1) raf = requestAnimationFrame(f)
    }
    raf = requestAnimationFrame(f)
    return () => cancelAnimationFrame(raf)
  }, [target])
  return Math.round(v)
}

/* ---------- Кот ---------- */
function Cat({ step, purring, onPet }) {
  return (
    <svg className={`cat s${step}${purring ? ' purring' : ''}`} viewBox="0 0 300 300" role="img" aria-label="Кот в тёплом свете лампы" onClick={onPet}>
      <defs>
        <linearGradient id="rim" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F6C177" />
          <stop offset="1" stopColor="#F6C177" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="150" cy="284" rx="110" ry="9" fill="#000" opacity=".35" />

      <g className="tail">
        <path d="M200 262 C262 262 284 222 266 186" stroke="url(#rim)" strokeWidth="20" strokeLinecap="round" fill="none" />
        <path d="M200 262 C262 262 284 222 266 186" stroke="#0b0c16" strokeWidth="16" strokeLinecap="round" fill="none" />
      </g>

      <g className="body">
        <path d="M62 282 C30 280 44 168 108 142 C156 124 214 146 224 214 C230 256 214 282 184 282Z" fill="url(#rim)" transform="translate(2 -2)" />
        <path d="M62 282 C30 280 44 168 108 142 C156 124 214 146 224 214 C230 256 214 282 184 282Z" fill="#0b0c16" />
      </g>

      <g className="head">
        <g className="ears">
          <path className="ear l" d="M96 92 L100 40 L134 72Z" fill="#0b0c16" stroke="#F6C177" strokeOpacity=".45" strokeWidth="1.5" />
          <path className="ear r" d="M170 72 L204 40 L194 94Z" fill="#0b0c16" stroke="#F6C177" strokeOpacity=".45" strokeWidth="1.5" />
        </g>
        <ellipse cx="148" cy="106" rx="50" ry="42" fill="#0b0c16" stroke="#F6C177" strokeOpacity=".45" strokeWidth="1.5" />
        <g className="eyes">
          {[128, 168].map((x) => (
            <g key={x} className="eye">
              <ellipse cx={x} cy="104" rx="8" ry="8" fill="#F6C177" />
              <ellipse className="pupil" cx={x} cy="104" rx="2" ry="6.5" fill="#1b1206" />
            </g>
          ))}
        </g>
        <g className="arcs" fill="none" stroke="#F6C177" strokeWidth="3.5" strokeLinecap="round">
          <path d="M119 107 Q128 97 137 107" />
          <path d="M159 107 Q168 97 177 107" />
        </g>
        <path d="M144 118 L152 118 L148 123Z" fill="#c98e8a" />
        <g stroke="#FAF4ED" strokeOpacity=".35" strokeWidth="1" fill="none" strokeLinecap="round">
          <path d="M120 122 L82 116 M120 127 L84 130" />
          <path d="M176 122 L214 116 M176 127 L212 130" />
        </g>
      </g>
    </svg>
  )
}

/* ---------- Приложение ---------- */
export default function App() {
  const [step, setStep] = useState(0)
  const [ripples, setRipples] = useState([])
  const [soundOn, setSoundOn] = useState(false)
  const [holding, setHolding] = useState(false)
  const [purring, setPurring] = useState(false)
  const [par, setPar] = useState({ x: 0, y: 0 })
  const audio = useRef(null)
  const hold = useRef(0)
  const rid = useRef(0)
  const trust = useTween(TRUST[step])

  if (!audio.current) audio.current = createAudio()

  /* параллакс: мышь и наклон телефона */
  useEffect(() => {
    const onTilt = (e) => {
      if (e.gamma == null) return
      setPar({ x: clamp(e.gamma / 30, -1, 1), y: clamp((e.beta - 45) / 30, -1, 1) })
    }
    addEventListener('deviceorientation', onTilt)
    return () => removeEventListener('deviceorientation', onTilt)
  }, [])

  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return
    setPar({ x: (e.clientX / innerWidth - 0.5) * 2, y: (e.clientY / innerHeight - 0.5) * 2 })
  }

  const ripple = (e) => {
    const id = ++rid.current
    setRipples((r) => [...r, { id, x: e.clientX, y: e.clientY }])
  }

  const feel = (ms = 1800) => {
    navigator.vibrate?.(20)
    setPurring(true)
    audio.current.purr(0.8)
    setTimeout(() => { setPurring(false); audio.current.purr(0) }, ms)
  }

  const pet = () => {
    if (step === 0) setStep(1)
    feel()
  }

  const startHold = () => {
    setHolding(true)
    audio.current.purr(0.5)
    hold.current = setTimeout(() => {
      setHolding(false)
      setStep(2)
      feel(2600)
    }, HOLD_MS)
  }
  const endHold = () => {
    clearTimeout(hold.current)
    setHolding(false)
    audio.current.purr(0)
  }

  const toggleSound = async () => {
    const next = !soundOn
    setSoundOn(next)
    await audio.current.setOn(next)
  }

  const words = FINAL.split(' ')

  return (
    <main
      className={`stage s${step}`}
      style={{ '--warm': WARM[step], '--px': par.x, '--py': par.y }}
      onPointerDown={ripple}
      onPointerMove={onMove}
    >
      <div className="bg bg-cold" />
      <div className="bg bg-warm" />
      <div className="lamp" />

      <header className="top">
        <div className="badge">
          <div className="badge-row">
            <i className="dot" />
            <span>{step === 0 ? 'ночной эфир • режим тишины' : `доверие кота: ${trust}%`}</span>
          </div>
          <div className="meter"><b style={{ width: trust + '%' }} /></div>
        </div>
        <button className="icon" onClick={toggleSound} aria-label={soundOn ? 'Выключить звук' : 'Включить звук'} aria-pressed={soundOn} onPointerDown={(e) => e.stopPropagation()}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 9v6h4l5 4V5L8 9H4Z" />
            {soundOn ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
          </svg>
        </button>
      </header>

      <section className="scene">
        <div className="window" aria-hidden="true">
          <div className="stars" />
          {[8, 24, 41, 58, 73, 88].map((l, i) => (
            <span key={l} className="drop" style={{ left: l + '%', animationDelay: i * 0.9 + 's', animationDuration: 3.4 + (i % 3) + 's' }} />
          ))}
          <div className="cross" />
        </div>
        <div className="cat-wrap">
          <Cat step={step} purring={purring} onPet={pet} />
        </div>
        {Array.from({ length: step === 0 ? 0 : step === 1 ? 2 : 5 }, (_, i) => (
          <span key={i} className="orb" style={{ '--i': i }} aria-hidden="true" />
        ))}
      </section>

      <section className={'card' + (step === 2 ? ' wide' : '')} onPointerDown={(e) => e.stopPropagation()}>
        <div key={step} className="fade">
          {step < 2 ? (
            <>
              <p className="lead">{INTRO[step]}</p>
              {step === 0 ? (
                <button className="btn" onClick={pet}>Погладить</button>
              ) : (
                <button
                  className={'btn hold' + (holding ? ' holding' : '')}
                  onPointerDown={startHold}
                  onPointerUp={endHold}
                  onPointerLeave={endHold}
                  onPointerCancel={endHold}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setStep(2); feel(2600) } }}
                >
                  <span>Почесать за ушком</span>
                  <small>удерживай</small>
                </button>
              )}
            </>
          ) : (
            <>
              <p className="final" aria-label={FINAL}>
                {words.map((w, i) => (
                  <span key={i} style={{ animationDelay: 0.5 + i * 0.22 + 's' }}>{w}{' '}</span>
                ))}
              </p>
              <p className="sub" style={{ animationDelay: 0.5 + words.length * 0.22 + 's' }}>Просто небольшой тёплый привет ✨</p>
              <button className="ghost" onClick={() => feel(2600)} style={{ animationDelay: 1 + words.length * 0.22 + 's' }}>Ещё раз погладить</button>
            </>
          )}
        </div>
      </section>

      {ripples.map((r) => (
        <span key={r.id} className="ripple" style={{ left: r.x, top: r.y }}
          onAnimationEnd={() => setRipples((a) => a.filter((x) => x.id !== r.id))} />
      ))}
    </main>
  )
}
