function chatNotificationSettings(challenge) {
  return '<section class="notification-setting"><label class="check-label">' +
    '<input type="checkbox" data-chat-notifications disabled>Chattnotiser</label>' +
    '<p class="muted" data-chat-notification-status role="status">Hämtar inställningen för ' +
    esc(challenge.title) + ' …</p></section>';
}

function pushKeyBytes(key) {
  return Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - key.length % 4) % 4)),
    character => character.charCodeAt(0));
}

async function setupChatNotifications(panel, challenge) {
  const toggle = panel.querySelector('[data-chat-notifications]');
  if (!toggle) return;
  const status = panel.querySelector('[data-chat-notification-status]');
  if (api.demo) {
    status.textContent = 'Chattnotiser finns i den publicerade appen.';
    return;
  }
  const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const onHomeScreen = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if ((appleMobile && !onHomeScreen) ||
    !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    status.textContent = appleMobile ? 'Lägg Gubbtrim på hemskärmen och öppna appen där för att slå på notiser.' :
      'Den här webbläsaren kan inte ta emot chattnotiser.';
    return;
  }
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!panel.isConnected) return;
    if (!registration?.active) {
      status.textContent = 'Öppna Gubbtrim igen när appen har laddat klart.';
      return;
    }
    let subscription = await registration.pushManager.getSubscription();
    const settings = await api.chatPush('status', { challenge_id: challenge.id, endpoint: subscription?.endpoint });
    if (!panel.isConnected) return;
    if (!settings.public_key) {
      status.textContent = 'Chattnotiser är inte tillgängliga ännu.';
      return;
    }
    const serverKey = pushKeyBytes(settings.public_key);
    let enabled = settings.enabled;

    function display() {
      toggle.checked = enabled;
      const blocked = Notification.permission === 'denied';
      toggle.disabled = blocked && !enabled;
      status.textContent = enabled ? 'På för ' + challenge.title + ' på den här enheten.' :
        blocked ? 'Tillåt notiser i telefonens eller webbläsarens inställningar för att slå på dem.' :
        'Av för ' + challenge.title + ' på den här enheten.';
    }

    toggle.addEventListener('change', async () => {
      const enable = toggle.checked;
      toggle.disabled = true;
      status.textContent = 'Sparar inställningen …';
      try {
        if (enable) {
          subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: serverKey });
          const { endpoint, keys } = subscription.toJSON();
          const base64url = value => value.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
          await api.chatPush('enable', { challenge_id: challenge.id, endpoint,
            keys: { p256dh: base64url(keys.p256dh), auth: base64url(keys.auth) } });
        } else {
          await api.chatPush('disable', { challenge_id: challenge.id });
        }
        enabled = enable;
        display();
      } catch {
        display();
        if (Notification.permission !== 'denied') status.textContent = 'Inställningen kunde inte sparas. Försök igen.';
      }
    });
    display();
  } catch {
    status.textContent = 'Kunde inte hämta chattnotiser. Öppna inställningarna igen för att försöka på nytt.';
  }
}
