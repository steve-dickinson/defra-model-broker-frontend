import { describe, expect, test } from 'vitest'

import {
  controlProfileLabel,
  decorateModels,
  formatUsage
} from '#/server/common/helpers/model-broker/view-models.js'

describe('model broker view models', () => {
  test('formats control profile labels and model anchors', () => {
    const [model] = decorateModels([
      {
        id: 'defra/general-small',
        capabilities: ['chat'],
        control_profiles: ['EXPERIMENTAL']
      }
    ])

    expect(model.anchor).toBe('defra-general-small')
    expect(model.capabilityText).toBe('chat')
    expect(model.controlProfileLabels).toEqual(['Experimental'])
    expect(controlProfileLabel('MANAGED_CLOUD')).toBe('Managed cloud')
  })

  test('normalises usage numbers', () => {
    const usage = formatUsage({
      allocated_gbp: '10.00',
      spent_gbp: '2.50',
      reserved_gbp: '0.25',
      remaining_gbp: '7.25',
      by_model: [
        {
          model: 'defra/general-small',
          requests: 2,
          input_tokens: 100,
          output_tokens: 50,
          cost_gbp: '0.001'
        }
      ]
    })

    expect(usage.percentageUsed).toBe(25)
    expect(usage.byModel[0]).toMatchObject({
      requests: 2,
      inputTokens: 100,
      outputTokens: 50,
      cost: 0.001,
      requestsText: '2',
      inputTokensText: '100',
      outputTokensText: '50'
    })
  })
})
