;(function () {
  try {
    var key = 'dayflow.background.v1'
    var background = window.localStorage.getItem(key)
    if (['plain', 'glow', 'grid'].indexOf(background) === -1) {
      background = 'plain'
    }

    document.documentElement.dataset.background = background
  } catch {
    // Storage can be unavailable; the default dark minimalist background still works.
  }
})()
