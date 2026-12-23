// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
const $ = (id) => document.getElementById(id)

function show({ status, profile }) {
  const on = status === 'connected'
  $('state').classList.toggle('on', on)
  $('label').textContent = on ? 'Connected' : 'Not connected'
  $('on').hidden = !on
  $('off').hidden = on
  $('name').textContent = profile?.name ?? ''
  $('profile').hidden = $('rename').hidden = !profile?.several
}

const refresh = () => chrome.storage.session.get(['status', 'profile']).then(show)
void refresh()
chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === 'session') void refresh()
})
chrome.runtime.sendMessage('connect').catch(() => {})
