import './pdfViewer.scss';
import React, { useState } from 'react';
import SimplePDFViewer from './SimplePDFViewer';
import ModernPDFViewer from './ModernPDFViewer';

interface PDFViewerProps {
  pdfUrl: string;
  fileName: string;
}

const PDFViewer: React.FC<PDFViewerProps> = ({ pdfUrl, fileName }) => {
  const [useModernViewer, setUseModernViewer] = useState<boolean>(true);

  const Viewer = useModernViewer ? ModernPDFViewer : SimplePDFViewer;
  return (
    <div className="pdf-viewer-switch">
      <button
        type="button"
        className="pdf-viewer-switch__button"
        onClick={() => setUseModernViewer(current => !current)}
      >
        {useModernViewer ? 'Passer à iframe' : 'Passer au viewer PDF'}
      </button>
      <Viewer pdfUrl={pdfUrl} fileName={fileName} />
    </div>
  );
};

export default PDFViewer;
