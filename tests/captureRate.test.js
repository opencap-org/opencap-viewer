import { formatCaptureRate } from '../src/util/captureRate.js'

describe('formatCaptureRate', () => {
  it('formats the frame rates offered on the Neutral page', () => {
    expect(formatCaptureRate(60)).toBe('60 fps')
    expect(formatCaptureRate(120)).toBe('120 fps')
    expect(formatCaptureRate(240)).toBe('240 fps')
  })

  it('accepts numeric strings from session settings or status responses', () => {
    expect(formatCaptureRate('120')).toBe('120 fps')
  })

  it('rounds non-integer rates', () => {
    expect(formatCaptureRate(59.94)).toBe('60 fps')
  })

  it('returns null when there is no usable rate', () => {
    expect(formatCaptureRate()).toBeNull()
    expect(formatCaptureRate(null)).toBeNull()
    expect(formatCaptureRate('')).toBeNull()
    expect(formatCaptureRate('abc')).toBeNull()
    expect(formatCaptureRate(0)).toBeNull()
    expect(formatCaptureRate(-30)).toBeNull()
  })
})
