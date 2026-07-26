function isCurrentPath(request, path) {
  return request?.path === path || request?.path?.startsWith(`${path}/`)
}

export function buildNavigation(request) {
  return [
    {
      text: 'Home',
      href: '/',
      current: request?.path === '/'
    },
    {
      text: 'Models',
      href: '/models',
      current: isCurrentPath(request, '/models')
    },
    {
      text: 'Test a model',
      href: '/playground',
      current: isCurrentPath(request, '/playground')
    },
    {
      text: 'Usage',
      href: '/usage',
      current: isCurrentPath(request, '/usage')
    },
    {
      text: 'About',
      href: '/about',
      current: isCurrentPath(request, '/about')
    }
  ]
}
