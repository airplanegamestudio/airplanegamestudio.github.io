/* Keeps a copy of the score keeper, so it opens again with no connection. The page itself comes from the network
   whenever there is one, so nobody is left with an old copy. It looks at nothing else and sends nothing. */
const COPY = 'score-keeper', PAGE = '/rummy-score-keeper/', PATIENCE = 4000;

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(COPY).then(copy => copy.add(PAGE)));
});

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate' || new URL(event.request.url).pathname !== PAGE) return;
  const fromNetwork = fetch(event.request).then(answer => {
    if (!answer.ok) return answer;
    const kept = answer.clone();
    return caches.open(COPY).then(copy => copy.put(PAGE, kept)).then(() => answer, () => answer);
  });
  const fromCopy = () => caches.open(COPY).then(copy => copy.match(PAGE));
  const slow = new Promise(done => setTimeout(done, PATIENCE)).then(fromCopy);
  event.respondWith(Promise.race([fromNetwork, slow.then(copy => copy || fromNetwork)])
    .then(answer => answer.status >= 500 ? fromCopy().then(copy => copy || answer) : answer)
    .catch(() => fromCopy().then(copy => copy || Response.error())));
  event.waitUntil(fromNetwork.catch(() => {}));
});
