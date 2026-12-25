import type { Match } from '../rules/model.ts'

// The deciding black can reset breakPoints before the draw for a re-spot.
export function breakScore(before: Match, after: Match): number | null {
  if (before.sport !== 'snooker' || after.foul || !after.reasons.includes('LEGAL_POT')) return null
  const points = after.score[before.side] - before.score[before.side]
  const score = before.breakPoints + points
  return points > 0 && Number.isInteger(score) && score <= 155 ? score : null
}

// Start and duration in milliseconds in the mono break_scores.wav recording.
// Each cut includes its own short fade and breathing space.
const words: Record<string, [number, number]> = {
  1: [0, 451], 2: [451, 519], 3: [970, 530], 4: [1500, 454], 5: [1954, 492],
  6: [2446, 645], 7: [3091, 530], 8: [3621, 433], 9: [4054, 550], 10: [4604, 459],
  11: [5063, 550], 12: [5613, 527], 13: [6140, 608], 14: [6748, 599], 15: [7347, 618],
  16: [7965, 676], 17: [8641, 677], 18: [9318, 585], 19: [9903, 608], 20: [10511, 509],
  30: [11020, 531], 40: [11551, 529], 50: [12080, 562], 60: [12642, 648],
  70: [13290, 685], 80: [13975, 534], 90: [14509, 597], 100: [15106, 811],
  hundredAnd: [15917, 1056], 147: [16973, 1694],
}

export function scoreWords(score: number): (number | 'hundredAnd')[] {
  if (words[score]) return [score]
  if (score > 100) return ['hundredAnd', ...scoreWords(score - 100)]
  return [score - score % 10, score % 10]
}

// Assemble one source so the announcer's mute, cancellation and room mix apply
// to the entire call. decodeAudioData may have resampled the asset.
export function scoreClip(ctx: BaseAudioContext, bank: AudioBuffer, score: number): AudioBuffer {
  const pcm = bank.getChannelData(0)
  const frame = (ms: number) => Math.round(ms * bank.sampleRate / 1000)
  const chunks = scoreWords(score).map(key => {
    const [start, duration] = words[key]
    return pcm.subarray(frame(start), frame(start + duration))
  })
  const clip = ctx.createBuffer(1, chunks.reduce((n, chunk) => n + chunk.length, 0), bank.sampleRate)
  let offset = 0
  for (const chunk of chunks) {
    clip.getChannelData(0).set(chunk, offset)
    offset += chunk.length
  }
  return clip
}
