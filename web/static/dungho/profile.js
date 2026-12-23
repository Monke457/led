// Keep credentials out of the game snapshot. The session cookie stays HttpOnly.
export function setupProfile({ player, hasKey }, savedRevision) {
  const $ = (id) => document.getElementById(id)
  const panel = $('profileDialog'),
    generate = $('generateKey'),
    message = $('profileMessage')
  const output = $('privateKey'),
    input = $('restoreKey')
  const name = 'Farm #' + String(player).padStart(4, '0')
  let pending = false
  $('farmNumber').textContent = name
  $('profileButton').disabled = false
  $('profileButton').onclick = () => {
    $('keyHint').textContent = hasKey
      ? 'Your key is active. Use it on another device to open this farm. Anyone with the key can play.'
      : 'Create a key to open this farm on your other devices or recover it after clearing cookies.'
    generate.textContent = hasKey ? 'Replace recovery key' : 'Create recovery key'
    panel.showModal()
    panel.scrollTop = 0
  }
  $('closeProfile').onclick = () => panel.close()
  panel.oncancel = (e) => {
    if (pending) e.preventDefault()
  }
  panel.onclose = () => {
    input.value = output.value = message.textContent = ''
    $('keyOutput').hidden = true
    generate.hidden = false
    $('copyKey').textContent = 'Copy key'
  }
  async function submit(action) {
    if (pending) return
    const switching = action === 'restore' || action === 'guest'
    if (switching) {
      const warning = hasKey
        ? 'Keep your recovery key so you can return.'
        : 'You may lose access to this farm. Cancel to create a recovery key first.'
      if (!confirm('Switch away from ' + name + ' in this browser? ' + warning + ' Progress stays separate.'))
        return
    } else if (
      hasKey &&
      !confirm('Replace your key? The old key will stop working. Devices already linked will stay connected.')
    )
      return
    pending = true
    message.textContent = ''
    const controls = panel.querySelectorAll('button,input')
    controls.forEach((el) => (el.disabled = true))
    try {
      const revision = await savedRevision()
      if (!revision) return
      const res = await fetch('/farm/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision, action, key: action === 'restore' ? input.value : '' }),
      })
      const data = await res.json()
      if (!res.ok) {
        message.textContent = data.error || 'Could not update the farm.'
        return
      }
      if (switching) {
        location.reload()
        return
      }
      hasKey = true
      $('keyHint').textContent = 'Shown once. Save this key privately. Anyone with it can play your farm.'
      generate.hidden = true
      output.value = data.key
      $('keyOutput').hidden = false
    } catch {
      message.textContent = 'Could not confirm the change. Reload your farm to check.'
    } finally {
      pending = false
      controls.forEach((el) => (el.disabled = false))
    }
  }
  generate.onclick = () => submit(hasKey ? 'replace' : 'generate')
  $('copyKey').onclick = async () => {
    try {
      await navigator.clipboard.writeText(output.value)
      $('copyKey').textContent = 'Copied!'
    } catch {
      output.focus()
      output.select()
      message.textContent = 'Key selected. Use your device’s Copy command.'
    }
  }
  $('restoreProfile').onsubmit = (e) => {
    e.preventDefault()
    submit('restore')
  }
  $('newGuest').onclick = () => submit('guest')
}
