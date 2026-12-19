import { Image } from 'expo-image';
import { createElement, useImperativeHandle, useRef, type ComponentType, type Ref } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { WebView, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';

import { NetHocColors } from '@/constants/theme';
import { readBase64, type DownloadedFile } from '@/services/files';

import { PDF_VIEWER_HTML } from './pdfViewerHtml';

// react-native-webview 14 types its class as WebViewProps & undefined (= never) under
// strict TypeScript; this alias restores the real props and the ref method we use.
interface WebViewHandle {
  injectJavaScript: (script: string) => void;
}
const PdfWebView = WebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebViewHandle> }>;

export interface DocumentViewerHandle {
  goToPage: (page: number) => void;
}

interface DocumentViewerProps {
  file: DownloadedFile;
  ref?: Ref<DocumentViewerHandle>;
  onLoaded?: (pages: number) => void;
  onPageChange?: (page: number) => void;
  onError?: (message: string) => void;
}

/**
 * Shows a downloaded document: PDFs page by page (pdf.js in a WebView on phones, the
 * browser's own viewer on web) and images fitted to the screen.
 */
export function DocumentViewer({ file, ref, onLoaded, onPageChange, onError }: DocumentViewerProps) {
  const webview = useRef<WebViewHandle>(null);

  useImperativeHandle(ref, () => ({
    goToPage: (page) => webview.current?.injectJavaScript(`window.goToPage(${page}); true;`),
  }));

  if (file.mime.startsWith('image/')) {
    return (
      <Image
        source={{ uri: file.uri }}
        style={{ flex: 1, backgroundColor: NetHocColors.white }}
        contentFit="contain"
        onLoad={() => onLoaded?.(1)}
        onError={() => onError?.('Không hiển thị được ảnh.')}
      />
    );
  }

  if (Platform.OS === 'web') {
    // Browsers render PDFs natively from a blob URL.
    return createElement('iframe', {
      src: file.uri,
      title: 'Tài liệu',
      style: { flex: 1, width: '100%', height: '100%', border: 0 },
      onLoad: () => onLoaded?.(0),
    });
  }

  const handleMessage = async (event: WebViewMessageEvent) => {
    const msg = JSON.parse(event.nativeEvent.data) as
      | { type: 'ready' }
      | { type: 'loaded'; pages: number }
      | { type: 'page'; page: number }
      | { type: 'error'; message: string };
    if (msg.type === 'ready') {
      try {
        const base64 = await readBase64(file.uri);
        webview.current?.injectJavaScript(`window.openPdf(${JSON.stringify(base64)}); true;`);
      } catch {
        onError?.('Không đọc được tệp đã tải về.');
      }
    } else if (msg.type === 'loaded') onLoaded?.(msg.pages);
    else if (msg.type === 'page') onPageChange?.(msg.page);
    else onError?.(msg.message);
  };

  return (
    <PdfWebView
      ref={webview}
      originWhitelist={['*']}
      source={{ html: PDF_VIEWER_HTML }}
      onMessage={handleMessage}
      onError={() => onError?.('Không mở được trình xem PDF.')}
      startInLoadingState
      renderLoading={() => (
        <View className="absolute inset-0 items-center justify-center bg-background">
          <ActivityIndicator color={NetHocColors.primary} />
        </View>
      )}
      style={{ flex: 1, backgroundColor: '#e2e8f0' }}
    />
  );
}
