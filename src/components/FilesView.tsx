import { useRef, useState } from 'react';
import { Download, FileText, Share2, Upload } from 'lucide-react';
import { ParsedTranscript } from '../lib/transcriptTypes';
import { canShareDocxFile, formatFileSize } from '../lib/docxEngine';
import { AndroidInstallCard } from './AndroidInstallCard';

interface FilesViewProps {
  sourceDoc: ParsedTranscript | null;
  referenceDoc: ParsedTranscript | null;
  onUploadSource: (file: File) => void;
  onUploadReference: (file: File) => void;
  onDownloadSource: () => void;
  onDownloadReference: () => void;
  onShareSource: () => void;
  onShareReference: () => void;
  isExportingSource: boolean;
  isExportingRef: boolean;
}

export function FilesView({
  sourceDoc,
  referenceDoc,
  onUploadSource,
  onUploadReference,
  onDownloadSource,
  onDownloadReference,
  onShareSource,
  onShareReference,
  isExportingSource,
  isExportingRef,
}: FilesViewProps) {
  const canShare = canShareDocxFile();
  const sourceInputRef = useRef<HTMLInputElement>(null);
  const refInputRef = useRef<HTMLInputElement>(null);
  const [dragTarget, setDragTarget] = useState<'source' | 'reference' | null>(null);

  const handleDrop = (
    e: React.DragEvent<HTMLElement>,
    target: 'source' | 'reference'
  ) => {
    e.preventDefault();
    setDragTarget(null);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (target === 'source') onUploadSource(file);
    else onUploadReference(file);
  };

  return (
    <main className="max-w-[1120px] mx-auto px-5 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Uploaded files
        </h1>
        <p className="text-sm text-ink-secondary mt-1 max-w-2xl">
          Both files are parsed locally in your browser and exported as clean OOXML{' '}
          <span className="font-mono text-ink">.docx</span> documents with no headers or footers,
          ready for Microsoft Word and Google Docs.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Source file */}
        <section
          onDragOver={(e) => {
            e.preventDefault();
            setDragTarget('source');
          }}
          onDragLeave={() => setDragTarget(null)}
          onDrop={(e) => handleDrop(e, 'source')}
          className={`bg-surface border rounded-md p-6 flex flex-col justify-between gap-6 transition-colors ${
            dragTarget === 'source' ? 'border-accent bg-accent-soft/40' : 'border-rule'
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-ink-secondary">
                  File 1 · Transcript to reformat
                </div>
                <h2 className="font-display text-lg font-semibold text-ink mt-0.5 break-all">
                  {sourceDoc ? sourceDoc.fileName : 'No source transcript'}
                </h2>
              </div>
              <FileText className="w-5 h-5 text-ink-muted shrink-0" aria-hidden="true" />
            </div>

            {sourceDoc && (
              <dl className="grid grid-cols-2 gap-y-3 gap-x-4 pt-3 border-t border-rule text-xs">
                <div>
                  <dt className="text-ink-muted">Detected format</dt>
                  <dd className="text-ink font-medium mt-0.5">
                    {sourceDoc.fileKind === 'docx' ? 'Word (.docx)' : 'Plain text / exported'}
                    {' · '}
                    <span className="tabular-nums">{formatFileSize(sourceDoc.fileSizeBytes)}</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Example speaker label</dt>
                  <dd className="font-mono text-ink mt-0.5">{sourceDoc.profile.exampleLabel}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Speaker turns</dt>
                  <dd className="text-ink font-medium tabular-nums mt-0.5">
                    {sourceDoc.profile.speakerCount} ({sourceDoc.profile.uniqueSpeakers.length}{' '}
                    speakers)
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Headers / footers found</dt>
                  <dd className="text-ink font-medium tabular-nums mt-0.5">
                    {sourceDoc.strippedSections.length} removed automatically
                  </dd>
                </div>
              </dl>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-rule">
            <button
              type="button"
              onClick={() => sourceInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-ink bg-surface border border-rule-strong rounded-md hover:bg-surface-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload new source</span>
            </button>
            <button
              type="button"
              onClick={onDownloadSource}
              disabled={!sourceDoc || isExportingSource}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-accent rounded-md hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isExportingSource ? 'Exporting…' : 'Download cleaned .docx'}</span>
            </button>
            <input
              ref={sourceInputRef}
              type="file"
              accept=".docx,.doc,.txt,.rtf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUploadSource(f);
                e.target.value = '';
              }}
            />
          </div>
        </section>

        {/* Reference file */}
        <section
          onDragOver={(e) => {
            e.preventDefault();
            setDragTarget('reference');
          }}
          onDragLeave={() => setDragTarget(null)}
          onDrop={(e) => handleDrop(e, 'reference')}
          className={`bg-surface border rounded-md p-6 flex flex-col justify-between gap-6 transition-colors ${
            dragTarget === 'reference' ? 'border-accent bg-accent-soft/40' : 'border-rule'
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-ink-secondary">
                  File 2 · Reference formatting example
                </div>
                <h2 className="font-display text-lg font-semibold text-ink mt-0.5 break-all">
                  {referenceDoc ? referenceDoc.fileName : 'No reference document'}
                </h2>
              </div>
              <FileText className="w-5 h-5 text-ink-muted shrink-0" aria-hidden="true" />
            </div>

            {referenceDoc && (
              <dl className="grid grid-cols-2 gap-y-3 gap-x-4 pt-3 border-t border-rule text-xs">
                <div>
                  <dt className="text-ink-muted">Detected format</dt>
                  <dd className="text-ink font-medium mt-0.5">
                    {referenceDoc.fileKind === 'docx' ? 'Word (.docx)' : 'Plain text / exported'}
                    {' · '}
                    <span className="tabular-nums">{formatFileSize(referenceDoc.fileSizeBytes)}</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Example speaker label</dt>
                  <dd className="font-mono text-ink font-bold mt-0.5">
                    {referenceDoc.profile.exampleLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Speaker layout</dt>
                  <dd className="text-ink font-medium mt-0.5">
                    {referenceDoc.profile.hasBoldSpeakerLabels ? 'Bold labels' : 'Plain labels'} ·{' '}
                    {referenceDoc.profile.sameLineSpeaker ? 'Inline text' : 'Separate line'}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Speaker turns</dt>
                  <dd className="text-ink font-medium tabular-nums mt-0.5">
                    {referenceDoc.profile.speakerCount} ({referenceDoc.profile.uniqueSpeakers.length}{' '}
                    speakers)
                  </dd>
                </div>
              </dl>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-rule">
            <button
              type="button"
              onClick={() => refInputRef.current?.click()}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-ink bg-surface border border-rule-strong rounded-md hover:bg-surface-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload new reference</span>
            </button>
            <button
              type="button"
              onClick={onDownloadReference}
              disabled={!referenceDoc || isExportingRef}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-ink bg-surface border border-rule-strong rounded-md hover:bg-surface-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isExportingRef ? 'Exporting…' : 'Export reference .docx'}</span>
            </button>
            {canShare && (
              <button
                type="button"
                onClick={onShareReference}
                disabled={!referenceDoc || isExportingRef}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-accent bg-accent-soft border border-accent/25 rounded-md hover:bg-accent/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Share</span>
              </button>
            )}
            <input
              ref={refInputRef}
              type="file"
              accept=".docx,.doc,.txt,.rtf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUploadReference(f);
                e.target.value = '';
              }}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
