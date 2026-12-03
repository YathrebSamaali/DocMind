import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, AlertCircle } from 'lucide-react';

interface SubmitResult {
  statusType: 'success' | 'warning' | 'info';
  feedbackMessage: string;
  savedMessage: string;
}

export function FeedbackView() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [rating, setRating] = useState(0);
  const [easeOfUse, setEaseOfUse] = useState(0);
  const [featuresLiked, setFeaturesLiked] = useState('');
  const [preferredFeatures, setPreferredFeatures] = useState('');
  const [recommendation, setRecommendation] = useState<'Yes' | 'No'>('Yes');
  const [returnUsage, setReturnUsage] = useState<'Yes' | 'No'>('Yes');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    setResult(null);

    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          rating,
          easeOfUse,
          featuresLiked,
          preferredFeatures,
          recommendation,
          returnUsage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'An error occurred while saving your feedback.');
      }
      setResult({
        statusType: data.statusType,
        feedbackMessage: data.feedbackMessage,
        savedMessage: data.savedMessage,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'An error occurred while saving your feedback.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const alertConfig = {
    success: {
      classes: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
      Icon: CheckCircle2,
    },
    warning: {
      classes: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
      Icon: AlertTriangle,
    },
    info: {
      classes: 'border-sky-500/30 bg-sky-500/10 text-sky-200',
      Icon: Info,
    },
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-8">
      <div className="mb-8 border-b border-white/[0.08] pb-6">
        <h1
          className="font-display text-2xl font-semibold tracking-tight text-[#F4F6FB] sm:text-[2rem]"
          style={{ textWrap: 'balance' }}
        >
          Chatbot Feedback Form
        </h1>
        <p className="mt-2 text-[15px] text-[#8E98AE]">
          Please share your experience with our chatbot.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="fb-name" className="mb-2 block text-sm font-medium text-[#D6DCE8]">
              Your Name
            </label>
            <input
              id="fb-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jane Doe"
              className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#131722] px-3.5 py-2 text-sm text-[#F4F6FB] placeholder-[#586175] transition-colors focus:border-[#FF5A52] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="fb-email" className="mb-2 block text-sm font-medium text-[#D6DCE8]">
              Your Email
            </label>
            <input
              id="fb-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane@example.com"
              className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#131722] px-3.5 py-2 text-sm text-[#F4F6FB] placeholder-[#586175] transition-colors focus:border-[#FF5A52] focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-5 border-y border-white/[0.08] py-6">
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-4">
              <label htmlFor="fb-rating" className="text-sm font-medium text-[#D6DCE8]">
                Rate your overall experience with the chatbot (0 = Poor, 10 = Excellent)
              </label>
              <span className="font-mono-tabular text-sm font-medium text-[#FF5A52]">
                {rating} / 10
              </span>
            </div>
            <input
              id="fb-rating"
              type="range"
              min={0}
              max={10}
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="studio-slider"
            />
          </div>

          <div>
            <div className="mb-2.5 flex items-center justify-between gap-4">
              <label htmlFor="fb-ease" className="text-sm font-medium text-[#D6DCE8]">
                How easy was it to use the chatbot? (0 = Very Difficult, 10 = Very Easy)
              </label>
              <span className="font-mono-tabular text-sm font-medium text-[#FF5A52]">
                {easeOfUse} / 10
              </span>
            </div>
            <input
              id="fb-ease"
              type="range"
              min={0}
              max={10}
              value={easeOfUse}
              onChange={(e) => setEaseOfUse(Number(e.target.value))}
              className="studio-slider"
            />
          </div>
        </div>

        <div>
          <label htmlFor="fb-liked" className="mb-2 block text-sm font-medium text-[#D6DCE8]">
            What features or aspects of the chatbot did you like the most?
          </label>
          <textarea
            id="fb-liked"
            rows={3}
            value={featuresLiked}
            onChange={(e) => setFeaturesLiked(e.target.value)}
            className="w-full rounded-lg border border-white/[0.1] bg-[#131722] px-3.5 py-2.5 text-sm text-[#F4F6FB] placeholder-[#586175] transition-colors focus:border-[#FF5A52] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="fb-preferred" className="mb-2 block text-sm font-medium text-[#D6DCE8]">
            What additional features would you like to see in the chatbot?
          </label>
          <textarea
            id="fb-preferred"
            rows={3}
            value={preferredFeatures}
            onChange={(e) => setPreferredFeatures(e.target.value)}
            className="w-full rounded-lg border border-white/[0.1] bg-[#131722] px-3.5 py-2.5 text-sm text-[#F4F6FB] placeholder-[#586175] transition-colors focus:border-[#FF5A52] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <span className="mb-2.5 block text-sm font-medium text-[#D6DCE8]">
              Would you recommend this chatbot to others?
            </span>
            <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#131722] p-1">
              {(['Yes', 'No'] as const).map((option) => {
                const active = recommendation === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setRecommendation(option)}
                    className={`min-h-[36px] cursor-pointer rounded-md px-5 py-1.5 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#FF5A52] text-white'
                        : 'text-[#8E98AE] hover:text-[#F4F6FB]'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-2.5 block text-sm font-medium text-[#D6DCE8]">
              Would you use this chatbot again?
            </span>
            <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#131722] p-1">
              {(['Yes', 'No'] as const).map((option) => {
                const active = returnUsage === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setReturnUsage(option)}
                    className={`min-h-[36px] cursor-pointer rounded-md px-5 py-1.5 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#FF5A52] text-white'
                        : 'text-[#8E98AE] hover:text-[#F4F6FB]'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-[42px] cursor-pointer rounded-lg bg-[#FF5A52] px-6 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#FF6E67] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A52] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0E14] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </div>
      </form>

      {result && (
        <div className="mt-6 space-y-3">
          {(() => {
            const { classes, Icon } = alertConfig[result.statusType];
            return (
              <div className={`flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm ${classes}`}>
                <Icon className="h-4 w-4 shrink-0" />
                <span>{result.feedbackMessage}</span>
              </div>
            );
          })()}
          <div
            className={`flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm ${alertConfig.success.classes}`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{result.savedMessage}</span>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="mt-6 flex items-center gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
          <span>An error occurred while saving your feedback: {errorMsg}</span>
        </div>
      )}
    </div>
  );
}
