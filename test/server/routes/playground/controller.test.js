import { describe, expect, test } from 'vitest'

import { validatePlayground } from '#/server/routes/playground/controller.js'

const models = [{ id: 'defra/general-small' }]

describe('playground validation', () => {
  test('accepts a complete request', () => {
    const result = validatePlayground(
      {
        model: 'defra/general-small',
        prompt: 'Summarise this test text.',
        dataClassification: 'OFFICIAL',
        minimumControlProfile: 'EXPERIMENTAL',
        maxTokens: '512'
      },
      models
    )

    expect(result.errors).toEqual({})
    expect(result.values.maxTokens).toBe(512)
  })

  test('returns field errors for an incomplete request', () => {
    const result = validatePlayground(
      {
        model: '',
        prompt: '',
        dataClassification: '',
        minimumControlProfile: '',
        maxTokens: '0'
      },
      models
    )

    expect(result.errors).toMatchObject({
      model: { href: '#model' },
      prompt: { href: '#prompt' },
      dataClassification: { href: '#data-classification' },
      minimumControlProfile: { href: '#minimum-control-profile' },
      maxTokens: { href: '#max-tokens' }
    })
  })
})
