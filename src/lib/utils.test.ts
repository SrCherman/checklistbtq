import { describe, it, expect } from 'vitest'
import { cn } from './utils'

describe('cn function', () => {
  it('merges tailwind classes correctly', () => {
    expect(cn('w-full', 'px-2')).toBe('w-full px-2')
  })

  it('handles conditional classes properly', () => {
    expect(cn('w-full', true && 'block', false && 'hidden')).toBe('w-full block')
  })
})
