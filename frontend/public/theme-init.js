;(function () {
  try {
    var themeKey = 'dayflow.theme.v2'
    var theme = window.localStorage.getItem(themeKey)
    if (theme === 'paper') {
      theme = 'white'
    }
    if (['dark', 'white'].indexOf(theme) === -1) {
      theme = 'dark'
    }
    document.documentElement.dataset.theme = theme

    var backgroundKey = 'dayflow.background.v1'
    var background = window.localStorage.getItem(backgroundKey)
    if (['plain', 'glow', 'grid'].indexOf(background) === -1) {
      background = 'plain'
    }
    document.documentElement.dataset.background = background

    var clockKey = 'dayflow.clock.v1'
    var clock = window.localStorage.getItem(clockKey)
    if (['minimal', 'ring', 'mono', 'thin'].indexOf(clock) === -1) {
      clock = 'minimal'
    }
    document.documentElement.dataset.clock = clock

    var clockSize = Number(window.localStorage.getItem('dayflow.clock-size.v1'))
    if (!Number.isFinite(clockSize) || clockSize < 70 || clockSize > 130) {
      clockSize = 100
    }
    document.documentElement.dataset.clockSize = String(
      Math.min(130, Math.max(70, Math.round(clockSize / 5) * 5)),
    )
  } catch {
    // Storage can be unavailable; the default dark minimalist theme still works.
  }
})()
