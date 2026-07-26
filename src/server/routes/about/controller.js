export const aboutController = {
  handler(_request, h) {
    return h.view('about/index', {
      pageTitle: 'About the Model Broker',
      heading: 'About the Model Broker',
      breadcrumbs: [
        { text: 'Home', href: '/' },
        { text: 'About the Model Broker' }
      ]
    })
  }
}
