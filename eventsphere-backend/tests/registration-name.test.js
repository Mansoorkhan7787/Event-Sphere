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
    ['Al', false],
    ['Ali', true],
    ['First Last', true],
    ['  First   Middle Last  ', true],
    ['A'.repeat(30), true],
    ['A'.repeat(31), false],
  ])('validates %s', (fullName, valid) => {
    expect(registerSchema.safeParse({ ...registration, fullName }).success).toBe(valid)
  })
})
