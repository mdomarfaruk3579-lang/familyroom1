// Self-destruct helper to clean any legacy SW
try {
  if ('serviceWorker' in navigator && navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
    navigator.serviceWorker.getRegistrations().then(function(registrations) {
      for (var i = 0; i < registrations.length; i++) {
        registrations[i].unregister().catch(function() {});
      }
    }).catch(function() {});
  }
} catch (e) {}
try {
  if ('caches' in window && window.caches && window.caches.keys) {
    caches.keys().then(function(names) {
      for (var i = 0; i < names.length; i++) {
        caches.delete(names[i]).catch(function() {});
      }
    }).catch(function() {});
  }
} catch (e) {}
