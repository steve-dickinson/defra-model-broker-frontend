import { listModels } from '#/server/common/helpers/model-broker/client.js'
import { decorateModels } from '#/server/common/helpers/model-broker/view-models.js'

export const modelsController = {
  async handler(request, h) {
    try {
      const models = await listModels()
      return h.view('models/index', {
        pageTitle: 'Models',
        heading: 'Models available to your service',
        models: decorateModels(models),
        breadcrumbs: [{ text: 'Home', href: '/' }, { text: 'Models' }]
      })
    } catch (error) {
      request.logger.error({ err: error, message: 'Unable to list models' })
      return h
        .view('service-unavailable/index', {
          pageTitle: 'Model Broker unavailable',
          heading: 'The Model Broker is unavailable',
          message:
            error.detail ?? 'The frontend could not connect to the Model Broker.',
          breadcrumbs: [{ text: 'Home', href: '/' }, { text: 'Models' }]
        })
        .code(error.statusCode >= 500 ? error.statusCode : 503)
    }
  }
}
