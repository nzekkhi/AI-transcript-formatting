import { CheckSquare, Download, FileText, FolderOpen } from 'lucide-react';

export type WorkspaceTab = 'editor' | 'review' | 'files';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  onDownload: () => void;
  canDownload: boolean;
  isExporting: boolean;
}

export function TopBar({
  activeTab,
  onTabChange,
  onDownload,
  canDownload,
  isExporting,
}: TopBarProps) {
  const navItems: Array<{ id: WorkspaceTab; label: string; Icon: typeof FileText }> = [
    { id: 'editor', label: 'Editor', Icon: FileText },
    { id: 'review', label: 'Checkboxes', Icon: CheckSquare },
    { id: 'files', label: 'Files', Icon: FolderOpen },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 h-[52px] md:h-14 bg-surface border-b border-rule px-4 sm:px-5 lg:px-6 flex items-center justify-between gap-4 md:gap-8">
        <a
          href="#editor"
          onClick={(e) => {
            e.preventDefault();
            onTabChange('editor');
          }}
          className="font-display text-[17px] font-bold tracking-tight text-ink whitespace-nowrap shrink-0"
        >
          TranscriptPress
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 shrink-0">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative h-14 px-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive ? 'text-ink' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onDownload}
          disabled={!canDownload || isExporting}
          className="min-h-[40px] md:min-h-0 inline-flex items-center gap-2 px-3.5 md:px-4 py-2 text-xs font-semibold text-white bg-accent rounded-md hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{isExporting ? 'Exporting…' : 'Download .docx'}</span>
        </button>
      </header>

      {/* Mobile / Android Bottom Navigation Bar (thumb-zone ergonomic) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-md border-t border-rule pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-3 h-14">
          {navItems.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  isActive ? 'text-accent' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.2 : 1.75} aria-hidden="true" />
                <span className="text-[11px] font-medium leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
