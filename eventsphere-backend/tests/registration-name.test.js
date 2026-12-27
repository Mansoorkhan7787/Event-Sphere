import { describe, expect, it } from 'vitest'
import { registerSchema } from '../src/validations/auth.js'

const registration = {
  email: 'name-test@example.test',
  password: 'ValidPass123',
  role: 'attendee',
  consent: true,
}

describe('registration full name validation', () => {
  it.each([
    ['', false],
    ['First Last', false],
    ['  First   Middle Last  ', true],
    [Array(30).fill('Name').join(' '), false],
    [Array(30).fill('A').join(' '), true],
    [Array(31).fill('A').join(' '), false],
  ])('validates %s', (fullName, valid) => {
    expect(registerSchema.safeParse({ ...registration, fullName }).success).toBe(valid)
  })
})
