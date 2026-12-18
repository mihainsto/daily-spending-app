// Light haptic tap. Android: Vibration API. iOS 18+: toggling a hidden
// <input type="checkbox" switch> via its label triggers the system haptic.
let label: HTMLLabelElement | null = null;

function iosSwitch(): HTMLLabelElement {
  if (label) return label;
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  input.id = '__haptic';
  label = document.createElement('label');
  label.htmlFor = '__haptic';
  label.style.display = 'none';
  input.style.display = 'none';
  document.body.append(input, label);
  return label;
}

export function haptic(): void {
  try {
    if ('vibrate' in navigator && typeof navigator.vibrate === 'function') {
      if (navigator.vibrate(8)) return;
    }
    iosSwitch().click();
  } catch {
    /* haptics are best-effort */
  }
}
