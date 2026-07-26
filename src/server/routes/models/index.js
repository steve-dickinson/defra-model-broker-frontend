import { modelsController } from './controller.js'

export const models = {
  plugin: {
    name: 'models',
    register(server) {
      server.route({ method: 'GET', path: '/models', ...modelsController })
    }
  }
}
