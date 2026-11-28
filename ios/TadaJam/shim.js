// Runs before the page's own scripts, in every frame (JamViewController.swift).
// SAVES and HAPTICS are filled in there.
;(() => {
  const handler = window.webkit.messageHandlers.tada
  const post = (message) => handler.postMessage(message)
  const saves = SAVES
  Object.defineProperty(window, 'tadaNative', {
    value: Object.freeze({ haptics: HAPTICS, haptic: (kind) => post({ type: 'haptic', kind: String(kind) }) }),
  })
  let store
  try {
    store = window.localStorage
  } catch {
    return
  }
  // What the web view still has is at least as new as the file, so only what it lost is put back.
  if (window === window.top) {
    for (const [key, value] of Object.entries(saves)) {
      try {
        if (store.getItem(key) === null) store.setItem(key, value)
      } catch {
        // A full store: the rest of the page still works.
      }
    }
  }
  const { setItem, removeItem, clear } = Storage.prototype
  Storage.prototype.setItem = function (key, value) {
    setItem.call(this, key, value)
    if (this === store) post({ type: 'set', key: String(key), value: String(value) })
  }
  Storage.prototype.removeItem = function (key) {
    removeItem.call(this, key)
    if (this === store) post({ type: 'remove', key: String(key) })
  }
  Storage.prototype.clear = function () {
    clear.call(this)
    if (this === store) post({ type: 'clear' })
  }
})()
