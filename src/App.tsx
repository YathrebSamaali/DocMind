import React, { useRef, useState } from 'react';
import {
  FileText,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Loader2,
  MessageSquare,
  HelpCircle,
  MessageSquareHeart,
  UploadCloud,
  Download,
  BookOpen,
} from 'lucide-react';
import { ChatView } from './components/ChatView';
import { FaqView } from './components/FaqView';
import { FeedbackView } from './components/FeedbackView';
import type { ChatMessagePair, PageKey, UploadedDoc } from './types';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const NAV_ITEMS: { key: PageKey; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'app', label: 'Document Chat', Icon: MessageSquare },
  { key: 'FAQ', label: 'FAQ', Icon: HelpCircle },
  { key: 'Feedback', label: 'Feedback', Icon: MessageSquareHeart },
];

const PAGE_TITLES: Record<PageKey, string> = {
  app: 'Document Chat',
  FAQ: 'FAQ',
  Feedback: 'Feedback',
};

export function App() {
  const [sessionId] = useState(() => crypto.randomUUID());
  const [activePage, setActivePage] = useState<PageKey>('app');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedDoc[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [messages, setMessages] = useState<ChatMessagePair[]>([
    {
      user: 'Hey! 👋',
      assistant: 'Hello! Ask me anything about 🤗',
    },
  ]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    setUploadError(null);
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('sessionId', sessionId);
      Array.from(fileList).forEach((file) => {
        formData.append('files', file);
      });

      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to upload files.');
      }
      setUploadedFiles(data.files);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload files.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveFile = async (fileId: string) => {
    setUploadError(null);
    try {
      const res = await fetch(
        `/api/documents/${encodeURIComponent(fileId)}?sessionId=${encodeURIComponent(sessionId)}`,
        {
          method: 'DELETE',
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to remove file.');
      }
      setUploadedFiles(data.files);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to remove file.');
    }
  };

  const handleAddMessage = (userText: string, assistantText: string) => {
    setMessages((prev) => [...prev, { user: userText, assistant: assistantText }]);
  };

  const handleTriggerUpload = () => {
    if (!sidebarOpen) {
      setSidebarOpen(true);
    }
    fileInputRef.current?.click();
  };

  const handleDownloadConversation = () => {
    const text = messages
      .map((m) => `User: ${m.user}\nAssistant: ${m.assistant}`)
      .join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'conversation.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#0B0E14] text-[#F4F6FB]">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.docx,.pptx"
        onChange={(e) => handleFilesSelected(e.target.files)}
        className="hidden"
      />

      {sidebarOpen && (
        <aside className="flex w-[276px] shrink-0 flex-col border-r border-white/[0.08] bg-[#131722]">
          <div className="flex h-14 items-center justify-between border-b border-white/[0.08] px-4">
            <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
              <BookOpen className="h-4 w-4 text-[#FF5A52]" />
              <span className="font-display text-sm font-semibold tracking-tight text-[#F4F6FB]">
                Multi-Doc AI
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Collapse sidebar"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#8E98AE] transition-colors hover:bg-white/[0.06] hover:text-[#F4F6FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A52]"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>

          <nav className="space-y-1 px-3 py-3" aria-label="Main navigation">
            {NAV_ITEMS.map(({ key, label, Icon }) => {
              const isActive = activePage === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActivePage(key)}
                  className={`flex min-h-[40px] w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#191F2E] font-medium text-[#F4F6FB]'
                      : 'text-[#8E98AE] hover:bg-white/[0.04] hover:text-[#F4F6FB]'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#FF5A52]' : ''}`} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {activePage === 'app' && (
            <div className="flex min-h-0 flex-1 flex-col border-t border-white/[0.08] px-4 py-4">
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="font-display text-sm font-semibold text-[#F4F6FB]">
                  Document Processing
                </h2>
                {uploadedFiles.length > 0 && (
                  <span className="font-mono-tabular text-xs text-[#8E98AE]">
                    {uploadedFiles.length}
                  </span>
                )}
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFilesSelected(e.dataTransfer.files);
                }}
                className={`rounded-xl border border-dashed px-3.5 py-4 text-center transition-colors duration-150 ${
                  isDragging
                    ? 'border-[#FF5A52] bg-[#FF5A52]/10'
                    : 'border-white/[0.14] bg-[#0B0E14]/60 hover:border-white/[0.24]'
                }`}
              >
                <UploadCloud className="mx-auto mb-2 h-5 w-5 text-[#8E98AE]" />
                <p className="text-xs font-medium text-[#D6DCE8]">Drag and drop files here</p>
                <p className="mt-1 font-mono-tabular text-[11px] text-[#6B7489]">
                  PDF, DOCX, PPTX · 200 MB max
                </p>

                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3 inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-lg border border-white/[0.12] bg-[#191F2E] px-3.5 py-1.5 text-xs font-medium text-[#F4F6FB] transition-colors duration-150 hover:border-[#FF5A52] hover:text-[#FF5A52] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {isUploading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {isUploading ? 'Processing...' : 'Browse files'}
                </button>
              </div>

              {uploadError && (
                <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {uploadError}
                </div>
              )}

              {uploadedFiles.length > 0 && (
                <ul className="mt-4 flex-1 space-y-1.5 overflow-y-auto pr-1">
                  {uploadedFiles.map((file) => (
                    <li
                      key={file.id}
                      className="group flex min-h-[42px] items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#0B0E14]/50 px-2.5 py-1.5 transition-colors hover:border-white/[0.12]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileText className="h-4 w-4 shrink-0 text-[#8E98AE]" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[#F4F6FB]">
                            {file.name}
                          </p>
                          <p className="font-mono-tabular text-[11px] text-[#6B7489]">
                            {formatBytes(file.size)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(file.id)}
                        aria-label={`Remove ${file.name}`}
                        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#6B7489] transition-colors hover:bg-white/[0.06] hover:text-[#F4F6FB]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0B0E14] px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-white/[0.1] bg-[#131722] text-[#D6DCE8] transition-colors hover:border-[#FF5A52] hover:text-[#F4F6FB]"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}
            <div className="flex items-center gap-2 text-sm whitespace-nowrap">
              <span className="text-[#6B7489]">Workspace</span>
              <span className="text-[#4B556B]" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-[#F4F6FB]">{PAGE_TITLES[activePage]}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activePage === 'app' && uploadedFiles.length > 0 && (
              <button
                type="button"
                onClick={handleDownloadConversation}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-lg border border-white/[0.12] bg-[#131722] px-3.5 py-1.5 text-xs font-medium text-[#F4F6FB] transition-colors duration-150 hover:border-[#FF5A52] hover:text-[#FF5A52] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Download Conversation
              </button>
            )}
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">
          {activePage === 'app' && (
            <ChatView
              sessionId={sessionId}
              uploadedFiles={uploadedFiles}
              messages={messages}
              onAddMessage={handleAddMessage}
              onTriggerUpload={handleTriggerUpload}
            />
          )}
          {activePage === 'FAQ' && <FaqView />}
          {activePage === 'Feedback' && <FeedbackView />}
        </main>
      </div>
    </div>
  );
}

export default App;
