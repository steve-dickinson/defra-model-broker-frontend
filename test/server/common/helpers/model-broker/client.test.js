import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

describe('Model Broker client', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubEnv('MODEL_BROKER_BASE_URL', 'http://broker.example')
    vi.stubEnv('MODEL_BROKER_API_KEY', 'dai_test_key')
    vi.stubEnv('MODEL_BROKER_REQUEST_TIMEOUT_MS', '1000')
    global.fetch = vi.fn()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  test('lists models using the server-side bearer token', async () => {
    fetch.mockResolvedValue(
      new Response(
        JSON.stringify({
          object: 'list',
          data: [{ id: 'defra/general-small' }]
        }),
        {
          status: 200,
          headers: { 'content-type': 'application/json' }
        }
      )
    )

    const { listModels } = await import(
      '#/server/common/helpers/model-broker/client.js'
    )
    const models = await listModels()

    expect(models).toEqual([{ id: 'defra/general-small' }])
    expect(fetch).toHaveBeenCalledWith(
      new URL('http://broker.example/v1/models'),
      expect.objectContaining({
        headers: expect.objectContaining({
          authorization: 'Bearer dai_test_key'
        })
      })
    )
  })

  test('maps playground inputs to the broker API contract', async () => {
    fetch.mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 'frontend-request',
          choices: [
            { message: { role: 'assistant', content: 'Test response' } }
          ],
          usage: {
            prompt_tokens: 4,
            completion_tokens: 2,
            total_tokens: 6
          }
        }),
        {
          status: 200,
          headers: {
            'content-type': 'application/json',
            'x-defra-request-id': 'frontend-request',
            'x-defra-model-alias': 'defra/general-small',
            'x-defra-control-profile': 'EXPERIMENTAL',
            'x-defra-cost-gbp': '0.001'
          }
        }
      )
    )

    const { createChatCompletion } = await import(
      '#/server/common/helpers/model-broker/client.js'
    )
    const result = await createChatCompletion({
      idempotencyKey: 'frontend-test',
      model: 'defra/general-small',
      prompt: 'Test prompt',
      maxTokens: 128,
      dataClassification: 'OFFICIAL',
      minimumControlProfile: 'EXPERIMENTAL'
    })

    const [, request] = fetch.mock.calls[0]
    expect(request.headers).toMatchObject({
      authorization: 'Bearer dai_test_key',
      'idempotency-key': 'frontend-test',
      'x-defra-data-classification': 'OFFICIAL',
      'x-defra-min-control-profile': 'EXPERIMENTAL'
    })
    expect(JSON.parse(request.body)).toMatchObject({
      model: 'defra/general-small',
      messages: [{ role: 'user', content: 'Test prompt' }],
      max_tokens: 128
    })
    expect(result.metadata).toEqual({
      requestId: 'frontend-request',
      modelAlias: 'defra/general-small',
      controlProfile: 'EXPERIMENTAL',
      costGbp: '0.001'
    })
  })
})
