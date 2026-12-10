// scanner.js — barcode scannen met de camera.
// Android/Chrome heeft een ingebouwde barcodeherkenning (BarcodeDetector).
// iPhone/Safari niet: daar laden we de gratis bibliotheek ZXing (alleen als je de scanner opent).
// Lukt de camera niet? Dan kun je de cijfers onder de streepjescode ook intypen.

import { esc } from './util.js';

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.append(s);
  });
}

async function loadZXing() {
  if (window.ZXing) return;
  try {
    await loadScript('vendor/zxing.min.js');
  } catch {
    await loadScript('https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js');
  }
}

async function nativeDetector() {
  if (!('BarcodeDetector' in window)) return null;
  try {
    const supported = await BarcodeDetector.getSupportedFormats();
    const formats = FORMATS.filter((f) => supported.includes(f));
    return formats.length ? new BarcodeDetector({ formats }) : null;
  } catch {
    return null;
  }
}

/** Opent de scanner. Geeft de barcode (tekst) terug, of null als je annuleert. */
export function scanBarcode() {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = 'scanner';
    dlg.innerHTML = `
      <div class="scan-view">
        <video playsinline muted></video>
        <div class="scan-frame" aria-hidden="true"><span></span></div>
        <button type="button" class="scan-close" aria-label="Sluiten">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
      <div class="scan-panel">
        <p class="scan-status">Camera starten…</p>
        <form class="scan-manual">
          <input inputmode="numeric" pattern="[0-9]{6,14}" placeholder="Of typ de barcode" aria-label="Barcode handmatig invoeren" autocomplete="off">
          <button type="submit">Zoek</button>
        </form>
      </div>`;
    document.body.append(dlg);

    const video = dlg.querySelector('video');
    const status = dlg.querySelector('.scan-status');
    let stream = null;
    let reader = null;
    let timer = null;
    let done = false;

    function finish(code) {
      if (done) return;
      done = true;
      clearInterval(timer);
      try { reader?.reset(); } catch { /* al gestopt */ }
      stream?.getTracks().forEach((t) => t.stop());
      dlg.close();
      dlg.remove();
      resolve(code);
    }

    function found(code) {
      navigator.vibrate?.(60);
      finish(code);
    }

    dlg.querySelector('.scan-close').addEventListener('click', () => finish(null));
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); finish(null); });
    dlg.querySelector('.scan-manual').addEventListener('submit', (e) => {
      e.preventDefault();
      const v = e.target.querySelector('input').value.replace(/\D/g, '');
      if (v.length >= 6) finish(v);
    });

    dlg.showModal();

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Geen camera beschikbaar in deze browser.');
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (done) return finish(null);

        const detector = await nativeDetector();
        if (detector) {
          // Ingebouwd (Android): 5× per seconde een beeld controleren
          video.srcObject = stream;
          await video.play();
          status.textContent = 'Richt de camera op de streepjescode';
          timer = setInterval(async () => {
            if (video.readyState < 2) return;
            try {
              const codes = await detector.detect(video);
              if (codes.length) found(codes[0].rawValue);
            } catch { /* volgende poging */ }
          }, 200);
        } else {
          // iPhone e.a.: ZXing
          status.textContent = 'Scanner laden…';
          await loadZXing();
          if (done) return;
          const hints = new Map();
          hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [
            ZXing.BarcodeFormat.EAN_13, ZXing.BarcodeFormat.EAN_8, ZXing.BarcodeFormat.UPC_A, ZXing.BarcodeFormat.UPC_E,
          ]);
          reader = new ZXing.BrowserMultiFormatReader(hints, 250);
          status.textContent = 'Richt de camera op de streepjescode';
          reader.decodeFromStream(stream, video, (result) => {
            if (result) found(result.getText());
          }).catch(() => {});
        }
      } catch (err) {
        const denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
        status.innerHTML = denied
          ? 'Geen toegang tot de camera. Sta cameratoegang toe in je instellingen, of typ de barcode hieronder.'
          : `Camera niet beschikbaar${err?.message ? ': ' + esc(err.message) : ''}. Typ de barcode hieronder.`;
        dlg.classList.add('no-camera');
        dlg.querySelector('.scan-manual input').focus();
      }
    })();
  });
}
