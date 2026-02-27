"use client";

import type { JobListing } from "@/lib/reportData";

interface JobDetailProps {
  job: JobListing;
  onConfirm: () => void;
  onBack: () => void;
}

const PLATFORM_COLORS: Record<string, string> = {
  "クラウドワークス": "#F5A623",
  "ランサーズ": "#00A4E4",
  "ココナラ": "#50BFC5",
  "ママワークス": "#E8457C",
};

export default function JobDetail({ job, onConfirm, onBack }: JobDetailProps) {
  const platformColor = PLATFORM_COLORS[job.platform] || "#6B7280";

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back Button */}
      <button
        onClick={onBack}
        className="flex items-center gap-1 text-sm text-muted hover:text-primary transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        案件一覧に戻る
      </button>

      {/* Selected Job Card */}
      <div className="bg-surface rounded-2xl border-2 border-primary/20 overflow-hidden shadow-sm">
        <div className="bg-primary/[0.06] px-5 py-3 flex items-center gap-2 border-b border-border-light">
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
            style={{ backgroundColor: platformColor }}
          >
            {job.platform}
          </span>
          <span className="text-xs font-medium text-primary">選択中の案件</span>
        </div>

        <div className="px-5 py-4">
          <h2 className="font-bold text-lg text-foreground mb-3 leading-snug">
            {job.title}
          </h2>
          <p className="text-sm text-muted leading-relaxed mb-4">
            {job.description}
          </p>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="bg-background rounded-xl p-3 border border-border/50">
              <p className="text-[10px] text-muted mb-0.5">報酬</p>
              <p className="text-sm font-bold text-foreground">{job.price}</p>
            </div>
            <div className="bg-background rounded-xl p-3 border border-border/50">
              <p className="text-[10px] text-muted mb-0.5">業務タイプ</p>
              <p className="text-sm font-bold text-foreground">{job.jobType}</p>
            </div>
            {job.requirements && (
              <div className="bg-background rounded-xl p-3 col-span-2 border border-border/50">
                <p className="text-[10px] text-muted mb-0.5">必要スキル・条件</p>
                <p className="text-sm text-foreground">{job.requirements}</p>
              </div>
            )}
            {job.clientInfo && (
              <div className="bg-background rounded-xl p-3 col-span-2 border border-border/50">
                <p className="text-[10px] text-muted mb-0.5">クライアント情報</p>
                <p className="text-sm text-foreground">{job.clientInfo}</p>
              </div>
            )}
          </div>

          {job.url && (
            <a
              href={job.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline mb-4"
            >
              案件ページを確認する
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          )}
        </div>
      </div>

      {/* Coach Message */}
      <div className="bg-primary/[0.04] rounded-2xl border border-primary/10 p-5">
        <p className="text-sm font-bold text-foreground mb-1">
          コーチからのコメント
        </p>
        <p className="text-sm text-primary leading-relaxed">
          {job.comment}
        </p>
      </div>

      {/* Confirm Button */}
      <button
        onClick={onConfirm}
        className="w-full py-4 rounded-2xl bg-primary text-white font-bold text-lg hover:bg-primary-light shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
      >
        この案件への応募準備を始める →
      </button>
    </div>
  );
}
