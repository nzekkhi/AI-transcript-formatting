import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FileText, Share2, Upload } from 'lucide-react';
import { TopBar } from './components/TopBar';
import { DocumentSheet, PreviewMode } from './components/DocumentSheet';
import { AndroidInstallCard, OfflineNotice } from './components/AndroidInstallCard';
import {
  ExportFont,
  ExportFontSize,
  FormattingOptions,
  ParsedTranscript,
  ReplacementOccurrence,
} from './lib/transcriptTypes';
import {
  buildExportFileName,
  canShareDocxFile,
  downloadBlob,
  findReplacementOccurrences,
  generateCompatibleDocx,
  parseUploadedFile,
  shareDocxFile,
} from './lib/docxEngine';

const PREFS_STORAGE_KEY = 'transcriptpress:font-prefs:v2';

const FONT_OPTIONS: ExportFont[] = ['Arial', 'Calibri', 'Times New Roman', 'Georgia'];
const SIZE_OPTIONS: ExportFontSize[] = [10, 11, 12];

interface FontPrefs {
  fontFamily: ExportFont;
  fontSize: ExportFontSize;
}

function loadFontPrefs(): FontPrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { fontFamily: 'Arial', fontSize: 11 };
    const parsed = JSON.parse(raw) as Partial<FontPrefs>;
    return {
      fontFamily:
        parsed.fontFamily && FONT_OPTIONS.includes(parsed.fontFamily)
          ? parsed.fontFamily
          : 'Arial',
      fontSize:
        parsed.fontSize && SIZE_OPTIONS.includes(parsed.fontSize)
          ? parsed.fontSize
          : 11,
    };
  } catch {
    return { fontFamily: 'Arial', fontSize: 11 };
  }
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fontPrefs, setFontPrefs] = useState<FontPrefs>(loadFontPrefs);
  const [sourceDoc, setSourceDoc] = useState<ParsedTranscript | null>(null);
  const [occurrences, setOccurrences] = useState<ReplacementOccurrence[]>([]);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('formatted');
  const [isDragging, setIsDragging] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const canShare = canShareDocxFile();

  const options: FormattingOptions = {
    stripTimestamps: true,
    boldSpeakerLabels: true,
    removeXmlHeadersFooters: true,
    removeInlineBoilerplate: true,
    sameLineSpeaker: true,
    labelSeparator: ':',
    fontFamily: fontPrefs.fontFamily,
    fontSize: fontPrefs.fontSize,
  };

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(fontPrefs));
    } catch {
      // Ignore storage quota issues
    }
  }, [fontPrefs]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const handleImportFile = useCallback(async (file: File) => {
    setErrorMessage(null);
    setIsImporting(true);
    try {
      const parsed = await parseUploadedFile(file);
      if (parsed.utterances.length === 0) {
        setErrorMessage(
          `No readable transcript text was found in "${file.name}". Please import a .docx or text transcript.`
        );
        return;
      }
      // Every exact case-sensitive occurrence is enabled automatically upon import.
      const found = findReplacementOccurrences(parsed).map((occ) => ({
        ...occ,
        enabled: true,
      }));
      setSourceDoc(parsed);
      setOccurrences(found);
      setPreviewMode('formatted');
      setToastMessage(
        `Formatted ${file.name} · ${parsed.strippedSections.length} headers/footers removed · ${found.length} replacements applied`
      );
    } catch {
      setErrorMessage(
        `Could not read "${file.name}". Please make sure it is a valid .docx or text file.`
      );
    } finally {
      setIsImporting(false);
    }
  }, []);

  const triggerFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file) void handleImportFile(file);
    },
    [handleImportFile]
  );

  const buildOutputDocx = useCallback(async () => {
    if (!sourceDoc) return null;
    const blob = await generateCompatibleDocx(sourceDoc, options, occurrences, false);
    const outName = buildExportFileName(sourceDoc.fileName, '-formatted');
    return { blob, outName };
  }, [sourceDoc, options, occurrences]);

  const handleDownload = useCallback(async () => {
    if (!sourceDoc) return;
    setIsExporting(true);
    try {
      const result = await buildOutputDocx();
      if (!result) return;
      downloadBlob(result.blob, result.outName);
      setToastMessage(`Downloaded ${result.outName}`);
    } catch {
      setErrorMessage('Could not generate the .docx file. Please try again.');
    } finally {
      setIsExporting(false);
    }
  }, [sourceDoc, buildOutputDocx]);

  const handleShare = useCallback(async () => {
    if (!sourceDoc) return;
    setIsExporting(true);
    try {
      const result = await buildOutputDocx();
      if (!result) return;
      const status = await shareDocxFile(result.blob, result.outName);
      if (status === 'shared') {
        setToastMessage(`Shared ${result.outName}`);
      } else if (status === 'unsupported') {
        downloadBlob(result.blob, result.outName);
        setToastMessage(`Downloaded ${result.outName}`);
      }
    } catch {
      setErrorMessage('Could not share the .docx file.');
    } finally {
      setIsExporting(false);
    }
  }, [sourceDoc, buildOutputDocx]);

  const handleReset = useCallback(() => {
    setSourceDoc(null);
    setOccurrences([]);
    setErrorMessage(null);
    setPreviewMode('formatted');
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <TopBar
        hasDocument={Boolean(sourceDoc)}
        isExporting={isExporting}
        onReset={handleReset}
        onImportClick={triggerFilePicker}
        onDownload={handleDownload}
      />
      <OfflineNotice />

      <input
        ref={fileInputRef}
        type="file"
        accept=".docx,.doc,.txt,.rtf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleImportFile(file);
          e.target.value = '';
        }}
      />

      {!sourceDoc ? (
        <main className="flex-1 px-4 sm:px-6 py-10 sm:py-16 flex flex-col items-center justify-center">
          <div className="w-full max-w-[680px] space-y-6">
            <div className="text-center space-y-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Format a transcript in one tap
              </h1>
              <p className="text-sm text-ink-secondary max-w-lg mx-auto leading-relaxed">
                Import a <span className="font-mono text-ink">.docx</span> transcript to strip
                headers, footers, and speaker timestamps, bold every speaker label, apply text
                fixes automatically, and download a clean file compatible with Microsoft Word and
                Google Docs.
              </p>
            </div>

            <section
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`bg-surface border border-dashed rounded-lg p-8 sm:p-12 text-center transition-colors ${
                isDragging ? 'border-accent bg-accent-soft/50' : 'border-rule-strong'
              }`}
            >
              <div className="mx-auto w-12 h-12 rounded-full bg-surface-muted flex items-center justify-center mb-4">
                <FileText className="w-6 h-6 text-ink-secondary" aria-hidden="true" />
              </div>

              <button
                type="button"
                onClick={triggerFilePicker}
                disabled={isImporting}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-accent rounded-md hover:bg-accent-hover disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isImporting ? 'Formatting file…' : 'Import .docx file'}</span>
              </button>

              <p className="text-xs text-ink-muted mt-3">
                Or drag and drop your transcript file here. Everything is processed privately on your
                device.
              </p>

              {errorMessage && (
                <p role="alert" className="text-xs font-medium text-rose-700 mt-4">
                  {errorMessage}
                </p>
              )}

              <div className="mt-8 pt-6 border-t border-rule grid grid-cols-1 sm:grid-cols-3 gap-4 text-left text-xs">
                <div>
                  <div className="font-semibold text-ink">Speaker labels</div>
                  <p className="text-ink-muted mt-1 leading-relaxed">
                    <span className="font-mono text-ink-secondary">Speaker 1 (00:12):</span> becomes{' '}
                    <strong className="text-ink">Speaker 1:</strong> inline, merging consecutive
                    same-speaker blocks into one paragraph.
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-ink">Headers &amp; footers</div>
                  <p className="text-ink-muted mt-1 leading-relaxed">
                    Removes Word XML headers, footers, export banners, and page labels.
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-ink">Automatic replacements</div>
                  <p className="text-ink-muted mt-1 leading-relaxed font-mono">
                    . But → , but · . So → , so · . And → , and · Yeah → Yes · yeah → yes · … /
                    ... → -- · removes &ldquo;, you know,&rdquo; &amp; sentence-start &ldquo;You
                    know, &rdquo;
                  </p>
                </div>
              </div>
            </section>

            <AndroidInstallCard />
          </div>
        </main>
      ) : (
        <main className="flex-1 flex flex-col">
          {/* Loaded file action bar */}
          <div className="bg-surface border-b border-rule px-4 sm:px-6 py-3.5">
            <div className="mx-auto max-w-[1160px] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="min-w-0">
                <h1 className="font-display text-base font-semibold text-ink truncate">
                  {sourceDoc.fileName}
                </h1>
                <p className="text-xs text-ink-secondary tabular-nums mt-0.5">
                  {sourceDoc.profile.speakerCount} turns
                  <span aria-hidden="true"> · </span>
                  {sourceDoc.strippedSections.length} headers/footers removed
                  <span aria-hidden="true"> · </span>
                  {occurrences.length} replacements applied
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div
                  role="tablist"
                  aria-label="Preview mode"
                  className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-md"
                >
                  <button
                    role="tab"
                    type="button"
                    aria-selected={previewMode === 'formatted'}
                    onClick={() => setPreviewMode('formatted')}
                    className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      previewMode === 'formatted'
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    Formatted
                  </button>
                  <button
                    role="tab"
                    type="button"
                    aria-selected={previewMode === 'compare'}
                    onClick={() => setPreviewMode('compare')}
                    className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      previewMode === 'compare'
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    Before &amp; after
                  </button>
                </div>

                <select
                  aria-label="Export font family"
                  value={fontPrefs.fontFamily}
                  onChange={(e) =>
                    setFontPrefs((prev) => ({
                      ...prev,
                      fontFamily: e.target.value as ExportFont,
                    }))
                  }
                  className="h-9 px-2.5 text-xs bg-surface border border-rule-strong rounded-md text-ink cursor-pointer"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Export font size"
                  value={fontPrefs.fontSize}
                  onChange={(e) =>
                    setFontPrefs((prev) => ({
                      ...prev,
                      fontSize: Number(e.target.value) as ExportFontSize,
                    }))
                  }
                  className="h-9 px-2 text-xs bg-surface border border-rule-strong rounded-md text-ink tabular-nums cursor-pointer"
                >
                  {SIZE_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s} pt
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={triggerFilePicker}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink bg-surface border border-rule-strong rounded-md hover:bg-surface-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Import another</span>
                </button>

                {canShare && (
                  <button
                    type="button"
                    onClick={handleShare}
                    disabled={isExporting}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-accent bg-accent-soft border border-accent/25 rounded-md hover:bg-accent/15 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Share</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={isExporting}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-accent rounded-md hover:bg-accent-hover disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer lg:hidden"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isExporting ? 'Exporting…' : 'Download .docx'}</span>
                </button>
              </div>
            </div>
          </div>

          {errorMessage && (
            <div className="mx-auto w-full max-w-[820px] px-4 sm:px-6 pt-4">
              <p
                role="alert"
                className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-4 py-2.5"
              >
                {errorMessage}
              </p>
            </div>
          )}

          <div className="flex-1 px-4 sm:px-6 py-6 sm:py-8">
            <DocumentSheet
              sourceDoc={sourceDoc}
              options={options}
              occurrences={occurrences}
              previewMode={previewMode}
            />
          </div>
        </main>
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 inset-x-4 sm:inset-x-auto sm:right-5 z-50 bg-ink text-white text-xs font-medium px-4 py-2.5 rounded-md shadow-md text-center sm:text-left"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
