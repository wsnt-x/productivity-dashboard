type AudioContextConstructor = typeof AudioContext

export const POMODORO_SOUNDS = ['classic', 'bell', 'drop', 'wood'] as const
export type PomodoroSound = (typeof POMODORO_SOUNDS)[number]
export const DEFAULT_POMODORO_SOUND: PomodoroSound = 'classic'

export const POMODORO_SOUND_OPTIONS: {
  id: PomodoroSound
  label: string
  description: string
}[] = [
  {
    id: 'classic',
    label: 'Классика',
    description: 'Два мягких тона',
  },
  {
    id: 'bell',
    label: 'Колокол',
    description: 'Протяжный звон с обертонами',
  },
  {
    id: 'drop',
    label: 'Капли',
    description: 'Лёгкие водяные ноты',
  },
  {
    id: 'wood',
    label: 'Дерево',
    description: 'Короткие щелчки',
  },
]

export function isPomodoroSound(value: unknown): value is PomodoroSound {
  return POMODORO_SOUNDS.includes(value as PomodoroSound)
}

let audioContext: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null

  const AudioContextClass =
    window.AudioContext ??
    (window as typeof window & { webkitAudioContext?: AudioContextConstructor })
      .webkitAudioContext

  if (!AudioContextClass) return null
  audioContext ??= new AudioContextClass()
  return audioContext
}

/** Resumes the audio context from a user gesture so later completion chimes can play. */
export function primePomodoroSound(): void {
  const context = getAudioContext()
  if (!context || context.state !== 'suspended') return
  void context.resume().catch(() => {
    // Browsers can reject resume without a gesture; the chime is best-effort.
  })
}

type ChimeNote = {
  frequency: number
  offset?: number
  duration: number
  peak: number
  type?: OscillatorType
  attack?: number
  endFrequency?: number
}

function playNote(
  context: AudioContext,
  startTime: number,
  note: ChimeNote,
  volumeScale: number,
): void {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  const start = startTime + (note.offset ?? 0)
  const attack = note.attack ?? 0.02
  const peak = Math.max(0.0002, note.peak * volumeScale)

  oscillator.type = note.type ?? 'sine'
  oscillator.frequency.setValueAtTime(note.frequency, start)
  if (note.endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(
      note.endFrequency,
      start + Math.max(0.02, note.duration * 0.5),
    )
  }

  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(peak, start + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + note.duration)

  oscillator.connect(gain)
  gain.connect(context.destination)
  oscillator.start(start)
  oscillator.stop(start + note.duration + 0.02)
}

function buildNotes(sound: PomodoroSound, kind: 'focus' | 'break' | 'test'): ChimeNote[] {
  const high = kind !== 'break'

  if (sound === 'bell') {
    const fundamental = high ? 880 : 659.25
    return [
      { frequency: fundamental, duration: 1.3, peak: 0.15, attack: 0.008 },
      { frequency: fundamental * 2, duration: 0.8, peak: 0.055, attack: 0.008 },
      { frequency: fundamental * 3.01, duration: 0.5, peak: 0.028, attack: 0.008 },
    ]
  }

  if (sound === 'drop') {
    return high
      ? [
          {
            frequency: 1318.5,
            endFrequency: 880,
            offset: 0,
            duration: 0.22,
            peak: 0.11,
            attack: 0.006,
          },
          {
            frequency: 1760,
            endFrequency: 1174.66,
            offset: 0.16,
            duration: 0.24,
            peak: 0.1,
            attack: 0.006,
          },
        ]
      : [
          {
            frequency: 987.77,
            endFrequency: 659.25,
            offset: 0,
            duration: 0.22,
            peak: 0.1,
            attack: 0.006,
          },
          {
            frequency: 783.99,
            endFrequency: 523.25,
            offset: 0.16,
            duration: 0.24,
            peak: 0.09,
            attack: 0.006,
          },
        ]
  }

  if (sound === 'wood') {
    return high
      ? [
          { frequency: 1320, duration: 0.1, peak: 0.13, type: 'triangle', attack: 0.003 },
          {
            frequency: 990,
            offset: 0.14,
            duration: 0.1,
            peak: 0.11,
            type: 'triangle',
            attack: 0.003,
          },
        ]
      : [
          { frequency: 880, duration: 0.1, peak: 0.12, type: 'triangle', attack: 0.003 },
          {
            frequency: 660,
            offset: 0.14,
            duration: 0.1,
            peak: 0.1,
            type: 'triangle',
            attack: 0.003,
          },
        ]
  }

  return high
    ? [
        { frequency: 880, offset: 0, duration: 0.3, peak: 0.16 },
        { frequency: 1174.66, offset: 0.18, duration: 0.3, peak: 0.16 },
      ]
    : [
        { frequency: 659.25, offset: 0, duration: 0.3, peak: 0.16 },
        { frequency: 523.25, offset: 0.18, duration: 0.3, peak: 0.16 },
      ]
}

/**
 * Plays a short synthesized chime with the Web Audio API. No external files
 * are needed; the same function is used by completion sounds and previews.
 */
export function playPomodoroChime(
  kind: 'focus' | 'break' | 'test' = 'test',
  sound: PomodoroSound = DEFAULT_POMODORO_SOUND,
  volume = 100,
): void {
  const volumeScale = Math.min(1, Math.max(0, volume / 100))
  if (volumeScale <= 0) return

  const context = getAudioContext()
  if (!context) return

  const notes = buildNotes(sound, kind)
  const play = () => {
    const start = context.currentTime + 0.01
    for (const note of notes) playNote(context, start, note, volumeScale)
  }

  if (context.state === 'suspended') {
    void context
      .resume()
      .then(play)
      .catch(() => {
        // Ignore blocked audio; it must never break the timer.
      })
    return
  }

  play()
}
