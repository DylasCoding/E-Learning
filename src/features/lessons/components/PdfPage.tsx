'use dom';

import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';

type Props = {
  dom?: import('expo/dom').DOMProps;
  uri: string;
  page: number;
  zoom: number;
  readBytes: () => Promise<string>;
  onReady: (pages: number) => Promise<void>;
  onError: () => Promise<void>;
};

// Only document bytes enter this view. No account token, remote viewer or PDF scripts.
export default function PdfPage({ uri, page, zoom, readBytes, onReady, onError }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const callbacks = useRef({ readBytes, onReady, onError });
  useEffect(() => {
    callbacks.current = { readBytes, onReady, onError };
  });
  useEffect(() => {
    let disposed = false;
    let destroy: (() => Promise<void>) | undefined;
    void (async () => {
      const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      // Bundle the matching parser locally, including on offline native WebViews.
      await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
      const bytes = uri
        ? new Uint8Array(await (await fetch(uri)).arrayBuffer())
        : Uint8Array.from(atob(await callbacks.current.readBytes()), (c) => c.charCodeAt(0));
      if (disposed) return;
      const task = getDocument({ data: bytes, useWasm: false, maxImageSize: 16000000 });
      destroy = () => task.destroy();
      const doc = await task.promise;
      if (!disposed) setPdf(doc);
    })().catch(() => {
      if (!disposed) void callbacks.current.onError();
    });
    return () => {
      disposed = true;
      void destroy?.();
    };
  }, [uri]);

  useEffect(() => {
    const target = canvas.current;
    if (!pdf || !target) return;
    let disposed = false;
    let render: RenderTask | undefined;
    void (async () => {
      const current = await pdf.getPage(page);
      if (disposed) return;
      const { width, height } = current.getViewport({ scale: 1 });
      const scale = Math.min(2048 / Math.max(width, height), 1200 / width);
      const viewport = current.getViewport({ scale });
      target.width = viewport.width;
      target.height = viewport.height;
      render = current.render({ canvas: target, viewport });
      await render.promise;
      if (!disposed) await callbacks.current.onReady(pdf.numPages);
    })().catch(() => {
      if (!disposed) void callbacks.current.onError();
    });
    return () => {
      disposed = true;
      render?.cancel();
    };
  }, [page, pdf]);

  return (
    <div style={{ width: '100%', height: 530, overflow: 'auto', background: 'white' }}>
      <canvas
        aria-label={'Trang ' + page}
        ref={canvas}
        style={{ display: 'block', width: zoom + '%', margin: '0 auto' }}
      />
    </div>
  );
}
