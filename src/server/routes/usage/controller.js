import { getUsage } from '#/server/common/helpers/model-broker/client.js'
import { formatUsage } from '#/server/common/helpers/model-broker/view-models.js'

export const usageController = {
  async handler(request, h) {
    try {
      const usage = formatUsage(await getUsage())
      const tableRows = usage.byModel.map((item) => [
        { text: item.model },
        { text: item.requestsText, format: 'numeric' },
        { text: item.inputTokensText, format: 'numeric' },
        { text: item.outputTokensText, format: 'numeric' },
        { text: item.cost.toLocaleString('en-GB', {
          style: 'currency',
          currency: 'GBP'
        }), format: 'numeric' }
      ])

      return h.view('usage/index', {
        pageTitle: 'Usage and AI credits',
        heading: 'Usage and AI credits',
        usage,
        tableRows,
        breadcrumbs: [
          { text: 'Home', href: '/' },
          { text: 'Usage and AI credits' }
        ]
      })
    } catch (error) {
      request.logger.error({ err: error, message: 'Unable to load usage' })
      return h
        .view('service-unavailable/index', {
          pageTitle: 'Usage unavailable',
          heading: 'Usage information is unavailable',
          message:
            error.detail ?? 'The frontend could not connect to the Model Broker.',
          breadcrumbs: [
            { text: 'Home', href: '/' },
            { text: 'Usage and AI credits' }
          ]
        })
        .code(error.statusCode >= 500 ? error.statusCode : 503)
    }
  }
}
