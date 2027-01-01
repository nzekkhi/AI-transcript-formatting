import { Download, Upload } from 'lucide-react';

interface TopBarProps {
  hasDocument: boolean;
  isExporting: boolean;
  onReset: () => void;
  onImportClick: () => void;
  onDownload: () => void;
}

export function TopBar({
  hasDocument,
  isExporting,
  onReset,
  onImportClick,
  onDownload,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-[56px] bg-surface border-b border-rule px-4 sm:px-6 flex items-center justify-between gap-6">
      <button
        type="button"
        onClick={onReset}
        className="font-display text-[17px] font-bold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer"
      >
        TranscriptPress
      </button>

      {hasDocument ? (
        <button
          type="button"
          onClick={onDownload}
          disabled={isExporting}
          className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-accent rounded-md hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{isExporting ? 'Exporting…' : 'Download .docx'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onImportClick}
          className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-accent rounded-md hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Import .docx</span>
        </button>
      )}
    </header>
  );
}
