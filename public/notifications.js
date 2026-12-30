function chatNotificationSettings(challenge) {
  return '<section class="notification-setting"><label class="check-label">' +
    '<input type="checkbox" data-chat-notifications disabled>Chattnotiser och bonusinbjudningar</label>' +
    '<p class="muted" data-chat-notification-status role="status">Hämtar inställningen för ' +
    esc(challenge.title) + ' …</p></section>';
}

function pushKeyBytes(key) {
  return Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - key.length % 4) % 4)),
    character => character.charCodeAt(0));
}

async function pushStep(action, milliseconds, timeoutMessage) {
  const controller = new AbortController();
  let timer;
  try {
    return await Promise.race([action(controller.signal), new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(new DOMException(timeoutMessage, 'TimeoutError'));
        controller.abort();
      }, milliseconds);
    })]);
  } finally {
    clearTimeout(timer);
  }
}

async function setupChatNotifications(panel, challenge) {
  const toggle = panel.querySelector('[data-chat-notifications]');
  if (!toggle) return;
  const status = panel.querySelector('[data-chat-notification-status]');
  if (api.demo) {
    status.textContent = 'Chattnotiser finns i den publicerade appen.';
    return;
  }
  const android = /Android/.test(navigator.userAgent);
  const androidPermissionHelp = 'Öppna Gubbtrim i Chrome. Tryck på ikonen vid adressen, välj Behörigheter → Aviseringar → Tillåt och försök igen.';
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
    const loadingTimeout = 'Telefonen svarade inte. Stäng inställningarna och öppna dem igen.';
    const registration = await pushStep(() => navigator.serviceWorker.getRegistration(), 10000, loadingTimeout);
    if (!panel.isConnected) return;
    if (!registration?.active) {
      status.textContent = 'Öppna Gubbtrim igen när appen har laddat klart.';
      return;
    }
    const manager = registration.pushManager;
    let subscription = await pushStep(() => manager.getSubscription(), 10000, loadingTimeout);
    const settings = await pushStep(signal => api.chatPush('status', {
      challenge_id: challenge.id, endpoint: subscription?.endpoint,
    }, signal), 10000, loadingTimeout);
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
      if (blocked) {
        const help = android ? androidPermissionHelp : 'Tillåt notiser i telefonens eller webbläsarens inställningar.';
        status.textContent = (enabled ? 'På i Gubbtrim. Enheten blockerar notiser. ' : '') + help;
        return;
      }
      status.textContent = (enabled ? 'På för ' : 'Av för ') + challenge.title + ' på den här enheten.';
    }

    toggle.addEventListener('click', async () => {
      const enable = toggle.checked;
      toggle.disabled = true;
      const saveTimeout = 'Gubbtrim svarade inte i tid. Öppna inställningarna igen för att se om valet sparades.';
      let problem = 'Inställningen kunde inte sparas. Försök igen.';
      try {
        if (enable) {
          if (android && Notification.permission === 'default') {
            problem = androidPermissionHelp;
            status.textContent = 'Välj Tillåt om Chrome frågar. ' + androidPermissionHelp;
            const permission = await pushStep(() => Notification.requestPermission(), 20000, androidPermissionHelp);
            if (permission !== 'granted') {
              display();
              status.textContent = androidPermissionHelp;
              return;
            }
          }
          if (!subscription) {
            problem = 'Telefonen kunde inte registrera chattnotiser. Försök igen.';
            status.textContent = Notification.permission === 'default' ? 'Väntar på ditt godkännande …' :
              'Registrerar notiser på telefonen …';
            // WebKit requests permission from this call in the same tap handler.
            subscription = await pushStep(() => manager.subscribe({
              userVisibleOnly: true, applicationServerKey: serverKey,
            }), 20000, 'Telefonen svarade inte på notisregistreringen. Försök igen från Gubbtrim på hemskärmen.');
          }
          const { endpoint, keys } = subscription.toJSON();
          if (!endpoint || !keys?.p256dh || !keys?.auth) {
            subscription = null;
            problem = 'Telefonen skickade en ofullständig notisregistrering. Försök igen.';
            throw new Error(problem);
          }
          const base64url = value => value.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
          problem = 'Inställningen kunde inte sparas. Försök igen.';
          status.textContent = 'Sparar inställningen …';
          await pushStep(signal => api.chatPush('enable', { challenge_id: challenge.id, endpoint,
            keys: { p256dh: base64url(keys.p256dh), auth: base64url(keys.auth) } }, signal), 10000, saveTimeout);
        } else {
          status.textContent = 'Sparar inställningen …';
          await pushStep(signal => api.chatPush('disable', { challenge_id: challenge.id }, signal), 10000, saveTimeout);
        }
        enabled = enable;
        display();
      } catch (error) {
        display();
        if (Notification.permission !== 'denied') {
          status.textContent = error.name === 'TimeoutError' ? error.message : problem;
        }
      }
    });
    display();
  } catch (error) {
    status.textContent = error.name === 'TimeoutError' ? error.message :
      'Kunde inte hämta chattnotiser. Öppna inställningarna igen för att försöka på nytt.';
  }
}
