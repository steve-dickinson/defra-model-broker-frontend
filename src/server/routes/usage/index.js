import { usageController } from './controller.js'

export const usage = {
  plugin: {
    name: 'usage',
    register(server) {
      server.route({ method: 'GET', path: '/usage', ...usageController })
    }
  }
}
