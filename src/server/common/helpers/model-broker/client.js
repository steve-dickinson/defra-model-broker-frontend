import { config } from '#/config/config.js'

const JSON_CONTENT_TYPE = 'application/json'

export class ModelBrokerError extends Error {
  constructor(message, options = {}) {
    super(message, { cause: options.cause })
    this.name = 'ModelBrokerError'
    this.statusCode = options.statusCode ?? 500
    this.detail = options.detail ?? message
  }
}

function configuration() {
  const apiKey = config.get('modelBroker.apiKey')

  if (!apiKey) {
    throw new ModelBrokerError('The Model Broker API key is not configured', {
      statusCode: 503,
      detail:
        'Set MODEL_BROKER_API_KEY before starting the frontend. The key stays on the frontend server and is never sent to the browser.'
    })
  }

  return {
    apiKey,
    baseUrl: config.get('modelBroker.baseUrl'),
    timeoutMs: config.get('modelBroker.requestTimeoutMs')
  }
}

async function request(pathname, options = {}) {
  const { apiKey, baseUrl, timeoutMs } = configuration()
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  const url = new URL(pathname, `${baseUrl.replace(/\/$/, '')}/`)

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        accept: JSON_CONTENT_TYPE,
        authorization: `Bearer ${apiKey}`,
        ...(options.body ? { 'content-type': JSON_CONTENT_TYPE } : {}),
        ...options.headers
      },
      signal: controller.signal
    })

    let payload = {}
    try {
      payload = await response.json()
    } catch {
      payload = {}
    }

    if (!response.ok) {
      throw new ModelBrokerError(
        payload.detail ?? `The Model Broker returned HTTP ${response.status}`,
        {
          statusCode: response.status,
          detail:
            payload.detail ?? 'The Model Broker could not complete the request.'
        }
      )
    }

    return { payload, headers: response.headers }
  } catch (error) {
    if (error instanceof ModelBrokerError) {
      throw error
    }

    const timedOut = error?.name === 'AbortError'
    throw new ModelBrokerError(
      timedOut
        ? 'The Model Broker request timed out'
        : 'The Model Broker is unavailable',
      {
        statusCode: timedOut ? 504 : 503,
        detail: timedOut
          ? 'The Model Broker did not respond before the request timed out.'
          : 'The frontend could not connect to the Model Broker.',
        cause: error
      }
    )
  } finally {
    clearTimeout(timeout)
  }
}

export async function listModels() {
  const { payload } = await request('/v1/models')
  return payload.data ?? []
}

export async function getUsage() {
  const { payload } = await request('/v1/usage')
  return payload
}

export async function createChatCompletion(input) {
  const { payload, headers } = await request('/v1/chat/completions', {
    method: 'POST',
    headers: {
      'idempotency-key': input.idempotencyKey,
      'x-defra-data-classification': input.dataClassification,
      'x-defra-min-control-profile': input.minimumControlProfile
    },
    body: JSON.stringify({
      model: input.model,
      messages: [{ role: 'user', content: input.prompt }],
      max_tokens: input.maxTokens,
      metadata: { source: 'defra-model-broker-frontend' }
    })
  })

  return {
    response: payload,
    metadata: {
      requestId: headers.get('x-defra-request-id') ?? payload.id,
      modelAlias: headers.get('x-defra-model-alias') ?? input.model,
      controlProfile:
        headers.get('x-defra-control-profile') ?? input.minimumControlProfile,
      costGbp: headers.get('x-defra-cost-gbp') ?? '0'
    }
  }
}
