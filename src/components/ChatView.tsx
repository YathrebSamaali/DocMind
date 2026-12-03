import React, { useEffect, useRef, useState } from 'react';
import { Bot, User, Loader2, ArrowUp, Upload, AlertCircle } from 'lucide-react';
import type { ChatMessagePair, UploadedDoc } from '../types';

interface ChatViewProps {
  sessionId: string;
  uploadedFiles: UploadedDoc[];
  messages: ChatMessagePair[];
  onAddMessage: (userText: string, assistantText: string) => void;
  onTriggerUpload: () => void;
}

export function ChatView({
  sessionId,
  uploadedFiles,
  messages,
  onAddMessage,
  onTriggerUpload,
}: ChatViewProps) {
  const [question, setQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || isLoading) return;

    setErrorMsg(null);
    setIsLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          question: trimmed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate response.');
      }
      onAddMessage(trimmed, data.answer);
      setQuestion('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  if (uploadedFiles.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-6 py-12">
        <div className="w-full max-w-xl text-center">
          <div className="mx-auto mb-7 flex h-24 w-24 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#131722]">
            <svg
              viewBox="0 0 64 64"
              fill="none"
              className="h-12 w-12"
              aria-hidden="true"
            >
              <rect
                x="14"
                y="12"
                width="28"
                height="36"
                rx="4"
                stroke="#4B556B"
                strokeWidth="2"
              />
              <rect
                x="22"
                y="18"
                width="28"
                height="36"
                rx="4"
                fill="#191F2E"
                stroke="#8E98AE"
                strokeWidth="2"
              />
              <path
                d="M29 29H43M29 36H43M29 43H38"
                stroke="#FF5A52"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <h1
            className="font-display text-3xl font-semibold tracking-tight text-[#F4F6FB] sm:text-[2.25rem] sm:leading-[1.18]"
            style={{ textWrap: 'balance' }}
          >
            Multi-Document AI Chatbot for PDF, DOCX, and PPT Files
          </h1>

          <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-[#8E98AE]">
            Upload one or more documents in the sidebar to index their contents and ask grounded
            questions across all files at once.
          </p>

          <div className="mt-7 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={onTriggerUpload}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2.5 rounded-lg bg-[#FF5A52] px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#FF6E67] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A52] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0E14] whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4" />
              Upload Documents
            </button>
            <span className="font-mono-tabular text-xs text-[#6B7489]">
              PDF · DOCX · PPTX · up to 200 MB per file
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col">
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 pb-8 pt-8 sm:px-8">
        <div className="mb-8 border-b border-white/[0.08] pb-6">
          <h1
            className="font-display text-2xl font-semibold tracking-tight text-[#F4F6FB] sm:text-[1.75rem]"
            style={{ textWrap: 'balance' }}
          >
            Multi-Document AI Chatbot for PDF, DOCX, and PPT Files
          </h1>
          <p className="mt-2 text-sm text-[#8E98AE]">
            Querying{' '}
            <span className="font-mono-tabular text-[#D6DCE8]">
              {uploadedFiles.length} {uploadedFiles.length === 1 ? 'document' : 'documents'}
            </span>
            <span className="mx-2 text-[#4B556B]" aria-hidden="true">
              ·
            </span>
            <span className="truncate">
              {uploadedFiles.map((f) => f.name).join(', ')}
            </span>
          </p>
        </div>

        <div className="space-y-6">
          {messages.map((pair, idx) => (
            <div key={idx} className="space-y-4">
              <div className="flex items-start gap-3.5 rounded-xl border border-white/[0.06] bg-[#131722] px-4 py-3.5">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FF5A52]/15 text-[#FF5A52]">
                  <User className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 text-xs font-medium text-[#8E98AE]">You</div>
                  <div className="max-w-[68ch] whitespace-pre-wrap text-[15px] leading-[1.6] text-[#F4F6FB]">
                    {pair.user}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3.5 px-4 py-1.5">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F59E0B]/15 text-[#F59E0B]">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 text-xs font-medium text-[#8E98AE]">Assistant</div>
                  <div className="max-w-[68ch] whitespace-pre-wrap text-[15px] leading-[1.65] text-[#E6EAF2]">
                    {pair.assistant}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-start gap-3.5 px-4 py-1.5">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F59E0B]/15 text-[#F59E0B]">
                <Bot className="h-4 w-4" />
              </div>
              <div className="flex items-center gap-2.5 pt-2 text-sm text-[#8E98AE]">
                <Loader2 className="h-4 w-4 animate-spin text-[#F59E0B]" />
                <span>Generating response...</span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      <div className="sticky bottom-0 border-t border-white/[0.08] bg-[#0B0E14]/90 backdrop-blur-md">
        <div className="mx-auto w-full max-w-3xl px-4 py-4 sm:px-8">
          {errorMsg && (
            <div className="mb-3 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
            <label htmlFor="question-input" className="sr-only">
              Question
            </label>
            <input
              id="question-input"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about your PDF, PPT, or DOCX files..."
              disabled={isLoading}
              className="min-h-[44px] flex-1 rounded-xl border border-white/[0.1] bg-[#131722] px-4 py-2.5 text-[15px] text-[#F4F6FB] placeholder-[#6B7489] transition-colors focus:border-[#FF5A52] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isLoading || !question.trim()}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#FF5A52] px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#FF6E67] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A52] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0E14] disabled:cursor-not-allowed disabled:bg-[#191F2E] disabled:text-[#6B7489] whitespace-nowrap shrink-0"
            >
              <span>Send</span>
              <ArrowUp className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
