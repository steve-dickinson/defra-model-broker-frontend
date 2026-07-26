import { randomUUID } from 'node:crypto'

import {
  createChatCompletion,
  listModels,
  ModelBrokerError
} from '#/server/common/helpers/model-broker/client.js'
import {
  controlProfileLabel,
  controlProfiles,
  dataClassifications
} from '#/server/common/helpers/model-broker/view-models.js'

const DEFAULT_MAX_TOKENS = 512
const DEFAULT_DATA_CLASSIFICATION = 'OFFICIAL'
const DEFAULT_CONTROL_PROFILE = 'EXPERIMENTAL'
const MAX_PROMPT_LENGTH = 10000

function normalisePayload(payload) {
  if (!payload) {
    return {}
  }

  if (Buffer.isBuffer(payload)) {
    return Object.fromEntries(new URLSearchParams(payload.toString('utf8')))
  }

  if (typeof payload === 'string') {
    return Object.fromEntries(new URLSearchParams(payload))
  }

  return payload
}

function checkedItems(items, selected) {
  return items.map((item) => ({ ...item, checked: item.value === selected }))
}

function modelItems(models, selected) {
  return models.map((model) => ({
    value: model.id,
    text: model.display_name,
    hint: { text: model.description },
    checked: model.id === selected
  }))
}

function formViewModel(models, values = {}, errors = {}) {
  const selectedModel = values.model ?? models[0]?.id ?? ''
  const selectedClassification =
    values.dataClassification ?? DEFAULT_DATA_CLASSIFICATION
  const selectedProfile =
    values.minimumControlProfile ?? DEFAULT_CONTROL_PROFILE

  return {
    values: {
      model: selectedModel,
      prompt: values.prompt ?? '',
      dataClassification: selectedClassification,
      minimumControlProfile: selectedProfile,
      maxTokens: values.maxTokens ?? DEFAULT_MAX_TOKENS
    },
    modelItems: modelItems(models, selectedModel),
    classificationItems: checkedItems(
      dataClassifications,
      selectedClassification
    ),
    controlProfileItems: checkedItems(controlProfiles, selectedProfile),
    errors,
    errorList: Object.values(errors)
  }
}

export function validatePlayground(payload = {}, models = []) {
  const values = {
    model: String(payload.model ?? models[0]?.id ?? ''),
    prompt: String(payload.prompt ?? '').trim(),
    dataClassification: String(
      payload.dataClassification ?? DEFAULT_DATA_CLASSIFICATION
    ),
    minimumControlProfile: String(
      payload.minimumControlProfile ?? DEFAULT_CONTROL_PROFILE
    ),
    maxTokens: String(payload.maxTokens ?? DEFAULT_MAX_TOKENS).trim()
  }
  const errors = {}
  const availableModels = new Set(models.map((model) => model.id))
  const availableClassifications = new Set(
    dataClassifications.map((item) => item.value)
  )
  const availableProfiles = new Set(controlProfiles.map((item) => item.value))
  const maxTokens = Number(values.maxTokens)

  if (!availableModels.has(values.model)) {
    errors.model = { text: 'Select a model', href: '#model' }
  }

  if (!values.prompt) {
    errors.prompt = { text: 'Enter a prompt', href: '#prompt' }
  } else if (values.prompt.length > MAX_PROMPT_LENGTH) {
    errors.prompt = {
      text: `Enter a prompt that is ${MAX_PROMPT_LENGTH.toLocaleString('en-GB')} characters or fewer`,
      href: '#prompt'
    }
  }

  if (!availableClassifications.has(values.dataClassification)) {
    errors.dataClassification = {
      text: 'Select a data classification',
      href: '#data-classification'
    }
  }

  if (!availableProfiles.has(values.minimumControlProfile)) {
    errors.minimumControlProfile = {
      text: 'Select a minimum control profile',
      href: '#minimum-control-profile'
    }
  }

  if (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > 32768) {
    errors.maxTokens = {
      text: 'Enter a maximum output between 1 and 32,768 tokens',
      href: '#max-tokens'
    }
  }

  return { values: { ...values, maxTokens }, errors }
}

export const playgroundGetController = {
  async handler(request, h) {
    try {
      const models = await listModels()
      const requestedModel = String(request.query.model ?? '')
      const selectedModel = models.some((model) => model.id === requestedModel)
        ? requestedModel
        : models[0]?.id

      return h.view('playground/index', {
        pageTitle: 'Test a model',
        heading: 'Test a model',
        ...formViewModel(models, { model: selectedModel }),
        breadcrumbs: [{ text: 'Home', href: '/' }, { text: 'Test a model' }]
      })
    } catch (error) {
      request.logger.error({ err: error, message: 'Unable to load playground' })
      return h
        .view('service-unavailable/index', {
          pageTitle: 'Model Broker unavailable',
          heading: 'The Model Broker is unavailable',
          message:
            error.detail ?? 'The frontend could not connect to the Model Broker.'
        })
        .code(error.statusCode >= 500 ? error.statusCode : 503)
    }
  }
}

export const playgroundPostController = {
  async handler(request, h) {
    let models
    try {
      models = await listModels()
    } catch (error) {
      request.logger.error({ err: error, message: 'Unable to load models' })
      return h
        .view('service-unavailable/index', {
          pageTitle: 'Model Broker unavailable',
          heading: 'The Model Broker is unavailable',
          message:
            error.detail ?? 'The frontend could not connect to the Model Broker.'
        })
        .code(error.statusCode >= 500 ? error.statusCode : 503)
    }

    const payload = normalisePayload(request.payload)

    request.logger.info(
      {
        submittedFields: Object.keys(payload).sort()
      },
      'Playground form submitted'
    )

    const { values, errors } = validatePlayground(payload, models)

    if (Object.keys(errors).length > 0) {
      request.logger.error(
        {
          err: error,
          brokerStatusCode: error.statusCode,
          brokerDetail: error.detail
        },
        'Model request failed'
      )

      return h
        .view('playground/index', {
          pageTitle: 'Error: Test a model',
          heading: 'Test a model',
          ...formViewModel(models, values, errors),
          breadcrumbs: [
            { text: 'Home', href: '/' },
            { text: 'Test a model' }
          ]
        })
        .code(400)
    }

    try {
      const completion = await createChatCompletion({
        ...values,
        idempotencyKey: `frontend-${randomUUID()}`
      })
      const responseText =
        completion.response.choices?.[0]?.message?.content ?? ''

      return h.view('playground/result', {
        pageTitle: 'Model response',
        heading: 'Model response',
        responseText,
        model: values.model,
        dataClassification: values.dataClassification,
        minimumControlProfile: values.minimumControlProfile,
        usage: completion.response.usage,
        metadata: {
          ...completion.metadata,
          controlProfileLabel: controlProfileLabel(
            completion.metadata.controlProfile
          )
        },
        breadcrumbs: [
          { text: 'Home', href: '/' },
          { text: 'Test a model', href: '/playground' },
          { text: 'Model response' }
        ]
      })
    } catch (error) {
      request.logger.error({
        err: error,
        message: 'Model request failed',
        brokerStatusCode: error.statusCode,
        brokerDetail: error.detail
      })

      const statusCode =
        error instanceof ModelBrokerError && error.statusCode >= 400
          ? error.statusCode
          : 500

      return h
        .view('playground/problem', {
          pageTitle: 'The model request could not be completed',
          heading: 'The model request could not be completed',
          message: error.detail ?? 'Try again later.',
          values,
          breadcrumbs: [
            { text: 'Home', href: '/' },
            { text: 'Test a model', href: '/playground' },
            { text: 'Request problem' }
          ]
        })
        .code(statusCode)
    }
  }
}
