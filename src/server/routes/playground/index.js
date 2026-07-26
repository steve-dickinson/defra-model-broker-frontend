import {
  playgroundGetController,
  playgroundPostController
} from './controller.js'

export const playground = {
  plugin: {
    name: 'playground',
    register(server) {
      server.route([
        { method: 'GET', path: '/playground', ...playgroundGetController },
        {
          method: 'POST',
          path: '/playground',
          options: {
            payload: { output: 'data', parse: true },
            validate: { payload: false }
          },
          ...playgroundPostController
        }
      ])
    }
  }
}
