'use client';
import { useEffect, useRef, useState } from 'react';
import { PublicPage, type PageSnapshot } from './public-page';
export function PreviewFrame({ snapshot, device }: { snapshot: PageSnapshot; device: 'mobile' | 'desktop' }) {
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(375);
  useEffect(() => {
    const observer = new ResizeObserver(entries => {
      const measured=entries[0].contentRect.width;
      // Hidden editor panels report zero. Do not collapse the viewport on reopen.
      if(measured>0)setWidth(measured);
    });
    if (container.current) observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  const available = Math.max(1, width - 16);
  const pageWidth = device === 'desktop' ? 1200 : 375;
  const scale = Math.min(1, available / pageWidth);
  return <div className="preview-available"><div ref={container} className={`preview-frame preview-${device}`} style={{ width: device === 'desktop' ? '100%' : 387 }}><div className="preview-scroll" style={{ overflowX: 'hidden', height: device === 'desktop' ? Math.min(620,available*.7) : 680 }}><div style={{ width: pageWidth, zoom: scale }}><PublicPage snapshot={snapshot} draft/></div></div></div></div>;
}
