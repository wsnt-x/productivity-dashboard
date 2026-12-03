type AudioContextConstructor = typeof AudioContext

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

/**
 * Plays a short two-note chime with the Web Audio API. No external files are
 * needed, and the same function is used by the dev tester.
 */
export function playPomodoroChime(kind: 'focus' | 'break' | 'test' = 'test'): void {
  const context = getAudioContext()
  if (!context) return

  const play = () => {
    const start = context.currentTime
    const notes =
      kind === 'break'
        ? [
            { frequency: 659.25, offset: 0 },
            { frequency: 523.25, offset: 0.18 },
          ]
        : [
            { frequency: 880, offset: 0 },
            { frequency: 1174.66, offset: 0.18 },
          ]

    for (const note of notes) {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      const noteStart = start + note.offset

      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(note.frequency, noteStart)
      gain.gain.setValueAtTime(0.0001, noteStart)
      gain.gain.exponentialRampToValueAtTime(0.16, noteStart + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.28)

      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(noteStart)
      oscillator.stop(noteStart + 0.3)
    }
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
