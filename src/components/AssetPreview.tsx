import { FileText, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface AssetPreviewProps {
  src: string;
  alt: string;
  className?: string;
  fit?: 'cover' | 'contain';
}

const pdfPreviewCache = new Map<string, string>();

export function AssetPreview({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fit = 'cover',
}: AssetPreviewProps) {
  const isPdf = src.toLowerCase().endsWith('.pdf');
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(() => {
    if (!isPdf) return src;
    return pdfPreviewCache.get(src) ?? null;
  });
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!isPdf) {
      setResolvedUrl(src);
      setHasError(false);
      return;
    }

    const cached = pdfPreviewCache.get(src);
    if (cached) {
      setResolvedUrl(cached);
      setHasError(false);
      return;
    }

    let cancelled = false;
    setResolvedUrl(null);
    setHasError(false);

    async function renderPdfFirstPage() {
      try {
        const loadingTask = pdfjsLib.getDocument({ url: src });
        const pdf = await loadingTask.promise;
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 1.6 });

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) {
          throw new Error('Canvas context unavailable');
        }

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);

        await page.render({
          canvas,
          canvasContext: context,
          viewport,
        }).promise;

        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        pdfPreviewCache.set(src, dataUrl);
        if (!cancelled) {
          setResolvedUrl(dataUrl);
        }
      } catch (err) {
        console.error('Failed to render PDF preview:', err);
        if (!cancelled) {
          setHasError(true);
        }
      }
    }

    void renderPdfFirstPage();

    return () => {
      cancelled = true;
    };
  }, [isPdf, src]);

  if (hasError) {
    return (
      <div className="flex flex-col items-center justify-center w-full h-full bg-slate-100 text-slate-600 p-6 text-center">
        {isPdf ? (
          <FileText className="w-8 h-8 text-blue-700 mb-2" />
        ) : (
          <Zap className="w-8 h-8 text-blue-700 mb-2" />
        )}
        <p className="text-sm font-medium text-slate-800">{alt}</p>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 text-xs font-medium text-blue-700 underline underline-offset-4"
        >
          Open installation file
        </a>
      </div>
    );
  }

  if (!resolvedUrl) {
    return (
      <div className="flex flex-col items-center justify-center w-full h-full bg-slate-100 text-slate-500 animate-pulse">
        <Zap className="w-6 h-6 text-blue-700/60 mb-2" />
        <span className="text-xs font-medium">Rendering installation preview...</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`${className} ${fit === 'contain' ? 'object-contain' : 'object-cover'}`}
    />
  );
}
