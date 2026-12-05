/** 尺码排序：字母码 XS→S→M→L→XL…，数字码按数值升序，其余自然排序 */
const ONE_SIZE = new Set(['均码', 'F', 'FREE', 'ONESIZE', 'NOSIZE'])
const CN_LETTER_SIZE: Record<string, number> = {
  小码: -1,
  中码: 0,
  大码: 1,
  加大码: 2
}

interface SizeRank {
  group: number
  value: number
  text: string
}

const rankOf = (size: string): SizeRank => {
  const raw = (size || '').trim()
  const compact = raw.toUpperCase().replace(/\s+/g, '')
  const text = compact.replace(/[（(][^）)]*[）)]/g, '').replace(/码$/, '')

  if (!raw) return { group: 3, value: 0, text: '' }
  if (ONE_SIZE.has(compact)) return { group: 4, value: 0, text: compact }
  if (CN_LETTER_SIZE[raw] !== undefined) {
    return { group: 0, value: CN_LETTER_SIZE[raw], text }
  }

  if (text === 'S') return { group: 0, value: 0, text }
  if (text === 'M') return { group: 0, value: 1, text }
  if (text === 'L') return { group: 0, value: 2, text }

  const xs = text.match(/^X+S$/)
  if (xs) return { group: 0, value: 1 - xs[0].length, text }

  const xl = text.match(/^X+L$/)
  if (xl) return { group: 0, value: 1 + xl[0].length, text }

  const numericXs = text.match(/^(\d+)XS$/)
  if (numericXs) return { group: 0, value: -Number(numericXs[1]), text }

  const numericXl = text.match(/^(\d+)XL$/)
  if (numericXl) return { group: 0, value: 2 + Number(numericXl[1]), text }

  const numeric = text.match(/^(\d+(?:\.\d+)?)/)
  if (numeric) {
    return { group: 1, value: Number(numeric[1]), text }
  }

  return { group: 2, value: 0, text }
}

export const compareSizes = (a: string, b: string): number => {
  const ra = rankOf(a)
  const rb = rankOf(b)
  if (ra.group !== rb.group) return ra.group - rb.group
  if (ra.group === 0 || ra.group === 1) {
    return ra.value - rb.value || ra.text.localeCompare(rb.text, 'zh-CN', { numeric: true })
  }
  return (a || '').localeCompare(b || '', 'zh-CN', { numeric: true })
}

export const sortSizes = (sizes: readonly string[]): string[] => sizes.slice().sort(compareSizes)
