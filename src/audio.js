// Тихий дождь + мурчание на WebAudio. Контекст создаётся только после клика по значку звука.
export function createAudio() {
  let ctx, master, purrG

  const init = () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)()
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)

    const len = ctx.sampleRate * 2
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    const noise = () => {
      const s = ctx.createBufferSource()
      s.buffer = buf
      s.loop = true
      s.start()
      return s
    }

    // дождь за окном
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000
    const rain = ctx.createGain(); rain.gain.value = 0.05
    noise().connect(hp); hp.connect(lp); lp.connect(rain); rain.connect(master)

    // мурчание: низкий шум, модулированный частотой ~25 Гц
    const pl = ctx.createBiquadFilter(); pl.type = 'lowpass'; pl.frequency.value = 160
    const am = ctx.createGain(); am.gain.value = 0.5
    const lfo = ctx.createOscillator(); lfo.frequency.value = 25
    const depth = ctx.createGain(); depth.gain.value = 0.5
    lfo.connect(depth); depth.connect(am.gain); lfo.start()
    purrG = ctx.createGain(); purrG.gain.value = 0
    noise().connect(pl); pl.connect(am); am.connect(purrG); purrG.connect(master)
  }

  return {
    async setOn(on) {
      if (!ctx) { if (!on) return; init() }
      if (ctx.state === 'suspended') await ctx.resume()
      master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.3)
    },
    purr(level) {
      if (ctx) purrG.gain.setTargetAtTime(level * 3, ctx.currentTime, 0.15)
    },
  }
}
