import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_DATA = [
  {
    question: 'What is this app?',
    answer:
      'This app allows you to upload PDF, DOC, and PPT files and interact with their content using artificial intelligence. Once the files are uploaded, you can ask questions related to their content, and the app will generate accurate responses using an AI model, allowing you to quickly extract information without having to manually read through the entire document.',
  },
  {
    question: 'How can I upload a PDF, DOC, or PPT file?',
    answer:
      "To upload a PDF, DOC, or PPT, simply click on the 'Browse files' button in the sidebar on the main page. After selecting your file, the content will be processed and made available for you to ask questions based on the document's content. Make sure your file is not corrupted and is in a readable format.",
  },
  {
    question: 'Can I upload multiple PDFs, DOCs, or PPTs?',
    answer:
      'Yes, the app supports uploading multiple PDFs, DOCs, or PPTs at once. When you upload multiple files, the app processes all the documents together, merging the contents to help answer questions based on any of the uploaded documents. However, for very large documents, it may take some time to process them, so you may want to consider splitting files if they are too large.',
  },
  {
    question: 'How does the question-answering feature work?',
    answer:
      'Once you upload your PDF, DOC, or PPT file, you can ask questions related to the content of that document. The app uses an AI model to analyze the file and generate answers based on the extracted text. This helps you find answers to specific queries quickly without needing to read the entire document.',
  },
  {
    question: "What happens if the AI can't find an answer in the uploaded files?",
    answer:
      "If the AI can't find a relevant answer in the uploaded file(s), it will notify you that the information is not available. In some cases, it may attempt to provide the most relevant response possible based on the content available. If your question is too specific or the document lacks relevant information, the AI may offer a generic response or suggest rephrasing the question.",
  },
];

export function FaqView() {
  const [openIndices, setOpenIndices] = useState<Set<number>>(new Set([0]));

  const toggleIndex = (idx: number) => {
    setOpenIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-8">
      <div className="mb-8 border-b border-white/[0.08] pb-6">
        <h1
          className="font-display text-2xl font-semibold tracking-tight text-[#F4F6FB] sm:text-[2rem]"
          style={{ textWrap: 'balance' }}
        >
          Frequently Asked Questions
        </h1>
        <p className="mt-2 text-[15px] text-[#8E98AE]">
          Learn how document indexing, multi-file querying, and answer generation work.
        </p>
      </div>

      <div className="divide-y divide-white/[0.08] border-b border-white/[0.08]">
        {FAQ_DATA.map((item, idx) => {
          const isOpen = openIndices.has(idx);
          return (
            <div key={item.question} className="py-1">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleIndex(idx)}
                className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-4 py-3.5 text-left text-[15px] font-medium text-[#F4F6FB] transition-colors duration-150 hover:text-[#FF5A52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A52]"
              >
                <span className="flex items-baseline gap-3">
                  <span className="font-mono-tabular text-xs text-[#6B7489]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{item.question}</span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#8E98AE] transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[#FF5A52]' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="pb-5 pl-7 pr-6 text-[15px] leading-[1.65] text-[#A8B1C4]">
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
