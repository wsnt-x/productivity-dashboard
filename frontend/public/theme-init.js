;(function () {
  try {
    var themeKey = 'dayflow.theme.v2'
    var theme = window.localStorage.getItem(themeKey)
    if (['dark', 'white', 'paper'].indexOf(theme) === -1) {
      theme = 'dark'
    }
    document.documentElement.dataset.theme = theme

    var backgroundKey = 'dayflow.background.v1'
    var background = window.localStorage.getItem(backgroundKey)
    if (['plain', 'glow', 'grid'].indexOf(background) === -1) {
      background = 'plain'
    }
    document.documentElement.dataset.background = background
  } catch {
    // Storage can be unavailable; the default dark minimalist theme still works.
  }
})()
