/* woff2 -> TrueType for the /korean-calligraphy/ exports (Kactyl, 2026-11-23).
   The decoder (woff2-decompress.js: Google's woff2 decoder compiled to WebAssembly, wawoff2 2.0.1, MIT) is an
   Emscripten build that claims the global name `Module`. Run inside this worker, it can never meet the page's
   own WebAssembly (HarfBuzz, MediaPipe in Photo mode), and decoding stays off the main thread.
   Message in: {id, buf: ArrayBuffer (woff2)} -> out: {id, ttf: ArrayBuffer} or {id, err}. */
let ready;
const init = new Promise(r => { ready = r; });
self.Module = { onRuntimeInitialized() { ready(); } };
importScripts('woff2-decompress.js');
self.onmessage = async e => {
  const { id, buf } = e.data;
  await init;
  try {
    const out = self.Module.decompress(new Uint8Array(buf));
    if (!out) throw new Error('woff2 decode failed');
    const ttf = out.slice().buffer;          // a copy the worker owns, transferred without another copy
    self.postMessage({ id, ttf }, [ttf]);
  } catch (err) {
    self.postMessage({ id, err: String((err && err.message) || err) });
  }
};
