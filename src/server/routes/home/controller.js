import { getUsage, listModels } from '#/server/common/helpers/model-broker/client.js'
import {
  decorateModels,
  formatUsage
} from '#/server/common/helpers/model-broker/view-models.js'

export const homeController = {
  async handler(request, h) {
    try {
      const [models, rawUsage] = await Promise.all([listModels(), getUsage()])

      return h.view('home/index', {
        pageTitle: 'Home',
        heading: 'Use AI models through one service',
        models: decorateModels(models),
        usage: formatUsage(rawUsage),
        serviceAvailable: true,
        breadcrumbs: []
      })
    } catch (error) {
      request.logger.error({
        err: error,
        message: 'Unable to load Model Broker dashboard'
      })

      return h.view('home/index', {
        pageTitle: 'Home',
        heading: 'Use AI models through one service',
        models: [],
        serviceAvailable: false,
        breadcrumbs: [],
        serviceError:
          error.detail ?? 'The frontend could not connect to the Model Broker.'
      })
    }
  }
}
