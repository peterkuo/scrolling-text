'use strict';

// Direct language links share the page but have their own canonical URL.
const canonical = document.querySelector('link[rel="canonical"]');
const rootURL = canonical.href;
function updateCanonical() {
  const lang = matchLanguage(new URLSearchParams(location.search).get('lang'));
  canonical.href = lang ? rootURL + '?lang=' + lang : rootURL;
}
updateCanonical();
document.getElementById('language').addEventListener('change', updateCanonical);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js', {updateViaCache:'none'})
    .catch(error => console.warn('Offline cache unavailable', error));
}
