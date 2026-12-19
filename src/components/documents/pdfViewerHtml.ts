/**
 * HTML page for the in-app PDF viewer. It runs pdf.js inside a WebView, because neither
 * Android's WebView nor Expo Go can display a PDF file on their own.
 *
 * The app sends the PDF with `window.openPdf(base64)` and can call `window.goToPage(n)`.
 * The page reports back with postMessage: {type:'loaded', pages}, {type:'page', page}, {type:'error'}.
 */
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174';

export const PDF_VIEWER_HTML = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=4, user-scalable=yes" />
<style>
  html, body { margin: 0; padding: 0; background: #e2e8f0; }
  #pages { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 12px 0 24px; }
  canvas { background: #fff; box-shadow: 0 1px 4px rgba(15, 23, 42, 0.18); border-radius: 4px; }
</style>
<script src="${PDFJS}/pdf.min.js"></script>
</head>
<body>
<div id="pages"></div>
<script>
  var send = function (msg) { window.ReactNativeWebView.postMessage(JSON.stringify(msg)); };
  var canvases = [];
  window.goToPage = function (n) {
    var c = canvases[n - 1];
    if (c) window.scrollTo({ top: c.offsetTop - 12, behavior: 'smooth' });
  };
  window.addEventListener('scroll', function () {
    var middle = window.scrollY + window.innerHeight / 2, page = 1;
    for (var i = 0; i < canvases.length; i++) if (canvases[i].offsetTop <= middle) page = i + 1;
    send({ type: 'page', page: page });
  });
  window.openPdf = function (base64) {
    if (!window.pdfjsLib) { send({ type: 'error', message: 'Không tải được trình xem PDF. Kiểm tra kết nối mạng.' }); return; }
    pdfjsLib.GlobalWorkerOptions.workerSrc = '${PDFJS}/pdf.worker.min.js';
    var raw = atob(base64), bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    pdfjsLib.getDocument({ data: bytes }).promise.then(function (pdf) {
      send({ type: 'loaded', pages: pdf.numPages });
      var width = Math.min(document.body.clientWidth - 24, 900);
      var ratio = window.devicePixelRatio || 1;
      var chain = Promise.resolve();
      for (var n = 1; n <= pdf.numPages; n++) (function (n) {
        chain = chain.then(function () { return pdf.getPage(n); }).then(function (page) {
          var base = page.getViewport({ scale: 1 });
          var viewport = page.getViewport({ scale: (width / base.width) * ratio });
          var canvas = document.createElement('canvas');
          canvas.width = viewport.width; canvas.height = viewport.height;
          canvas.style.width = width + 'px'; canvas.style.height = (viewport.height / ratio) + 'px';
          document.getElementById('pages').appendChild(canvas);
          canvases.push(canvas);
          return page.render({ canvasContext: canvas.getContext('2d'), viewport: viewport }).promise;
        });
      })(n);
      return chain;
    }).catch(function () { send({ type: 'error', message: 'Tệp PDF bị lỗi hoặc không đọc được.' }); });
  };
  send({ type: 'ready' });
</script>
</body>
</html>`;
