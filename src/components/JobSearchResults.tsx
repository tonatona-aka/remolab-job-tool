"use client";

import { useState } from "react";
import type { JobListing } from "@/lib/reportData";

interface JobSearchResultsProps {
  jobs: JobListing[];
  searchSummary: string;
  tips: string[];
  onSelectJob: (job: JobListing) => void;
}

const PLATFORM_COLORS: Record<string, string> = {
  "クラウドワークス": "#F5A623",
  "ランサーズ": "#00A4E4",
  "ココナラ": "#50BFC5",
  "ママワークス": "#E8457C",
};

const PRICE_BADGE: Record<string, { label: string; className: string }> = {
  "適正": { label: "適正価格", className: "bg-green-100 text-green-700" },
  "安め": { label: "安め", className: "bg-amber-100 text-amber-700" },
  "高め": { label: "相場より高め", className: "bg-blue-100 text-blue-700" },
  "要注意": { label: "要注意", className: "bg-red-100 text-red-700" },
};

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5" title={`初心者おすすめ度: ${rating}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg
          key={i}
          className={`w-3.5 h-3.5 ${i <= rating ? "text-amber-500" : "text-border"}`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

function CopyUrlButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(url); } catch {
      const ta = document.createElement("textarea"); ta.value = url;
      document.body.appendChild(ta); ta.select(); document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className={`px-2 py-0.5 rounded text-[10px] font-medium transition-all ${
        copied ? "bg-emerald-100 text-emerald-700" : "bg-border/50 text-muted hover:bg-border"
      }`}
    >
      {copied ? "コピー済み ✓" : "URLコピー"}
    </button>
  );
}

export default function JobSearchResults({
  jobs,
  searchSummary,
  tips,
  onSelectJob,
}: JobSearchResultsProps) {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="text-center mb-2">
        <h2 className="text-xl font-bold text-foreground">
          あなたに合った案件が見つかりました
        </h2>
        <p className="text-sm text-muted mt-1">
          コーチと一緒に「これなら応募できそう！」を探しましょう
        </p>
      </div>

      {/* Search Summary */}
      <div className="bg-primary/[0.06] rounded-2xl p-4 border border-primary/10">
        <p className="text-sm text-foreground leading-relaxed">{searchSummary}</p>
      </div>

      {/* Job Cards */}
      <div className="space-y-4">
        {jobs.map((job) => {
          const priceBadge = PRICE_BADGE[job.priceEvaluation] || PRICE_BADGE["適正"];
          const platformColor = PLATFORM_COLORS[job.platform] || "#6B7280";

          return (
            <div
              key={job.id}
              className="bg-surface rounded-2xl border border-border overflow-hidden hover:shadow-lg hover:shadow-primary/5 transition-all duration-200"
            >
              {/* Card Header */}
              <div className="px-5 py-3 border-b border-border-light flex items-center gap-2 flex-wrap">
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                  style={{ backgroundColor: platformColor }}
                >
                  {job.platform}
                </span>
                <span className="text-xs text-muted">{job.jobType}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${priceBadge.className}`}>
                  {priceBadge.label}
                </span>
                <div className="ml-auto">
                  <StarRating rating={job.beginnerRating} />
                </div>
              </div>

              {/* Card Body */}
              <div className="px-5 py-4">
                <h3 className="font-bold text-sm text-foreground mb-2 leading-snug">
                  {job.title}
                </h3>
                <p className="text-xs text-muted leading-relaxed mb-3">
                  {job.description}
                </p>

                {/* Price & Requirements */}
                <div className="flex flex-wrap gap-4 text-xs mb-3">
                  <div>
                    <span className="text-muted">報酬: </span>
                    <span className="font-bold text-foreground">{job.price}</span>
                  </div>
                  {job.requirements && (
                    <div>
                      <span className="text-muted">条件: </span>
                      <span className="text-foreground">{job.requirements}</span>
                    </div>
                  )}
                </div>

                {/* URL */}
                {job.url && (
                  <div className="flex items-center gap-2 mb-3 bg-background rounded-xl px-3 py-2">
                    <svg className="w-3.5 h-3.5 text-muted flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                    </svg>
                    <a
                      href={job.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-primary hover:underline truncate flex-1"
                    >
                      {job.url}
                    </a>
                    <CopyUrlButton url={job.url} />
                  </div>
                )}

                {/* Coach Comment */}
                <div className="bg-primary/5 rounded-lg px-3 py-2 mb-3">
                  <p className="text-xs text-primary font-medium">
                    {job.comment}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => onSelectJob(job)}
                    className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-light shadow-md shadow-primary/20 hover:shadow-lg transition-all duration-200"
                  >
                    この案件に応募する
                  </button>
                  {job.url && (
                    <a
                      href={job.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-xl border border-border text-xs text-muted hover:text-primary hover:border-primary/50 transition-colors flex items-center gap-1"
                    >
                      サイトで見る
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tips */}
      {tips.length > 0 && (
        <div className="bg-accent/5 rounded-2xl p-4 border border-accent/10">
          <h3 className="text-sm font-bold text-foreground mb-2">
            案件選びのポイント
          </h3>
          <ul className="space-y-1.5">
            {tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-muted leading-relaxed">
                <span className="text-accent mt-0.5">★</span>
                {tip}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
