import { describe, expect, it } from 'vitest'
import { moveBytesToHex } from '../proofAnchorVerification'

describe('moveBytesToHex', () => {
  it('accepts numeric Move byte vectors', () => {
    expect(moveBytesToHex([0, 15, 255])).toBe('000fff')
  })

  it('accepts hex strings with or without 0x', () => {
    expect(moveBytesToHex('00ff')).toBe('00ff')
    expect(moveBytesToHex('0x00FF')).toBe('00ff')
  })

  it('accepts base64 byte transport', () => {
    expect(moveBytesToHex('AP8=')).toBe('00ff')
  })

  it('rejects malformed byte vectors', () => {
    expect(moveBytesToHex([256])).toBeNull()
    expect(moveBytesToHex({})).toBeNull()
  })
})
