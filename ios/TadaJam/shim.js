// Runs before the page's own scripts, in every frame (JamViewController.swift).
// SAVES and HAPTICS are filled in there.
;(() => {
  const handler = window.webkit.messageHandlers.tada
  const post = (message) => handler.postMessage(message)
  const saves = SAVES
  Object.defineProperty(window, 'tadaNative', {
    value: Object.freeze({ haptics: HAPTICS, haptic: (kind) => post({ type: 'haptic', kind: String(kind) }), felt: (on) => post({ type: 'felt', on: on === true }) }),
  })
  let store
  try {
    store = window.localStorage
  } catch {
    return
  }
  // Each change raises a number kept in both places. The web view writes its own storage in its own time, so after
  // a crash the file may be ahead: then the file wins. Otherwise only what the web view lost is put back.
  const REV = 'tada:rev'
  const revOf = (value) => Number(value) || 0
  if (window === window.top) {
    const ahead = revOf(saves[REV]) > revOf(store.getItem(REV))
    for (const [key, value] of Object.entries(saves)) {
      try {
        if (ahead || store.getItem(key) === null) store.setItem(key, value)
      } catch {
        // A full store: the rest of the page still works.
      }
    }
  }
  let rev = 0
  const changed = () => {
    rev = Math.max(rev, revOf(store.getItem(REV))) + 1
    setItem.call(store, REV, String(rev))
    post({ type: 'set', key: REV, value: String(rev) })
  }
  const { setItem, removeItem, clear } = Storage.prototype
  Storage.prototype.setItem = function (key, value) {
    setItem.call(this, key, value)
    if (this !== store) return
    post({ type: 'set', key: String(key), value: String(value) })
    changed()
  }
  Storage.prototype.removeItem = function (key) {
    removeItem.call(this, key)
    if (this !== store) return
    post({ type: 'remove', key: String(key) })
    changed()
  }
  Storage.prototype.clear = function () {
    clear.call(this)
    if (this !== store) return
    post({ type: 'clear' })
    changed()
  }
})()
