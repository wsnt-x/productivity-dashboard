;(function () {
  try {
    var key = 'dayflow.theme.v1'
    var theme = window.localStorage.getItem(key) || 'dayflow'
    if (['dayflow', 'nord', 'catppuccin', 'everforest', 'flocus'].indexOf(theme) === -1) {
      theme = 'dayflow'
    }

    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme === 'dayflow' ? 'light' : 'dark'

    var icons = {
      dayflow: '/favicon-dayflow.svg',
      nord: '/favicon-nord.svg',
      catppuccin: '/favicon-catppuccin.svg',
      everforest: '/favicon-everforest.svg',
      flocus: '/favicon-flocus.svg',
    }
    var favicon = document.querySelector('link[rel="icon"]')
    if (favicon) favicon.setAttribute('href', icons[theme] || icons.dayflow)
  } catch {
    // Storage can be unavailable; the default light theme still works.
  }
})()
