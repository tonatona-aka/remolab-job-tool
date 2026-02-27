"use client";

import { useState, useCallback } from "react";
import type { UserProfile } from "@/lib/gemini";
import type { JobListing, ApplySupport } from "@/lib/reportData";
import StepIndicator from "@/components/StepIndicator";
import SkillInputForm from "@/components/SkillInputForm";
import JobSearchResults from "@/components/JobSearchResults";
import JobDetail from "@/components/JobDetail";
import ApplicationGuide from "@/components/ApplicationGuide";

function LoadingScreen({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 animate-fade-in">
      <div className="flex gap-2 mb-6">
        <div className="w-2.5 h-2.5 rounded-full bg-primary loading-dot" />
        <div className="w-2.5 h-2.5 rounded-full bg-primary loading-dot" />
        <div className="w-2.5 h-2.5 rounded-full bg-primary loading-dot" />
      </div>
      <p className="text-base font-bold text-foreground tracking-tight mb-1">{text}</p>
      <p className="text-sm text-muted">少々お待ちください</p>
    </div>
  );
}

export default function Home() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [searchSummary, setSearchSummary] = useState("");
  const [tips, setTips] = useState<string[]>([]);
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const [applySupport, setApplySupport] = useState<ApplySupport | null>(null);

  // STEP 1 → 2: Search jobs
  const handleStep1Submit = useCallback(async (profile: UserProfile) => {
    setUserProfile(profile);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/research-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });

      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setJobs(data.jobs || []);
      setSearchSummary(data.searchSummary || "");
      setTips(data.tips || []);
      setStep(2);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "案件リサーチに失敗しました。もう一度お試しください。"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // STEP 2 → 3: Select a job
  const handleSelectJob = useCallback((job: JobListing) => {
    setSelectedJob(job);
    setStep(3);
  }, []);

  // STEP 3 → 4: Generate apply support
  const handleConfirmJob = useCallback(async () => {
    if (!userProfile || !selectedJob) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/apply-support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: userProfile, job: selectedJob }),
      });

      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setApplySupport(data.support);
      setStep(4);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "応募サポートの生成に失敗しました。もう一度お試しください。"
      );
    } finally {
      setLoading(false);
    }
  }, [userProfile, selectedJob]);

  // Back to job list from detail
  const handleBackToList = useCallback(() => {
    setSelectedJob(null);
    setStep(2);
  }, []);

  const [downloading, setDownloading] = useState(false);

  const handleDownload = useCallback(async () => {
    if (!selectedJob || !applySupport || !userProfile) return;
    setDownloading(true);
    try {
      const res = await fetch("/api/export-document", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          job: selectedJob,
          support: applySupport,
          userName: userProfile.name,
          allJobs: jobs.map((j) => ({ title: j.title, url: j.url })),
        }),
      });
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const cd = res.headers.get("Content-Disposition");
      const filenameMatch = cd?.match(/filename="?([^"]+)"?/);
      a.download = filenameMatch
        ? decodeURIComponent(filenameMatch[1])
        : `初案件サポート_${userProfile.name}.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setError("ダウンロードに失敗しました。もう一度お試しください。");
    } finally {
      setDownloading(false);
    }
  }, [selectedJob, applySupport, userProfile, jobs]);

  const handleStartOver = () => {
    setStep(1);
    setUserProfile(null);
    setJobs([]);
    setSearchSummary("");
    setTips([]);
    setSelectedJob(null);
    setApplySupport(null);
    setError(null);
    setDownloading(false);
  };

  const loadingText = (() => {
    if (step === 1) return "あなたに合った案件を探しています...";
    if (step === 3) return "この案件への応募サポートを準備中...";
    return "処理中...";
  })();

  return (
    <div className="min-h-screen relative z-10">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-surface/90 backdrop-blur-xl border-b border-border/60 shadow-sm shadow-black/[0.02]">
        <div className="max-w-2xl mx-auto px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
              <svg
                className="w-5 h-5 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <h1 className="text-base font-bold text-foreground tracking-tight">
                案件獲得サポート
              </h1>
              <p className="text-[11px] text-muted mt-0.5">by リモラボ</p>
            </div>
          </div>
          {step > 1 && (
            <button
              onClick={handleStartOver}
              className="text-xs text-muted hover:text-primary transition-colors duration-200 font-medium"
            >
              最初からやり直す
            </button>
          )}
        </div>
      </header>

      {/* Main */}
      <main className="max-w-2xl mx-auto px-5 py-8">
        <StepIndicator currentStep={step} />

        {/* Error */}
        {error && (
          <div className="mb-6 p-4 bg-red-50/90 border border-red-200/80 rounded-2xl text-sm text-red-700 animate-fade-in">
            <p className="font-bold mb-1">エラーが発生しました</p>
            <p>{error}</p>
            <button
              onClick={() => setError(null)}
              className="mt-2 text-xs text-red-500 underline"
            >
              閉じる
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && <LoadingScreen text={loadingText} />}

        {/* STEP 1: Skill Input */}
        {!loading && step === 1 && (
          <SkillInputForm onSubmit={handleStep1Submit} />
        )}

        {/* STEP 2: Job Search Results */}
        {!loading && step === 2 && jobs.length > 0 && (
          <JobSearchResults
            jobs={jobs}
            searchSummary={searchSummary}
            tips={tips}
            onSelectJob={handleSelectJob}
          />
        )}

        {/* STEP 2: No matching jobs */}
        {!loading && step === 2 && jobs.length === 0 && (
          <div className="text-center py-12 animate-fade-in">
            <div className="w-16 h-16 mx-auto mb-4 bg-amber-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-foreground mb-2">
              スキルに合う案件が見つかりませんでした
            </h3>
            <p className="text-sm text-muted mb-2 leading-relaxed">
              {searchSummary || "検索条件を変えて再度お試しください"}
            </p>
            <button
              onClick={handleStartOver}
              className="mt-4 px-6 py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-light transition-all duration-200 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5"
            >
              スキルを変えて再検索
            </button>
          </div>
        )}

        {/* STEP 3: Job Detail */}
        {!loading && step === 3 && selectedJob && (
          <JobDetail
            job={selectedJob}
            onConfirm={handleConfirmJob}
            onBack={handleBackToList}
          />
        )}

        {/* STEP 4: Application Guide */}
        {!loading && step === 4 && applySupport && selectedJob && (
          <ApplicationGuide
            support={applySupport}
            job={selectedJob}
            userName={userProfile?.name || ""}
            onDownload={handleDownload}
            downloading={downloading}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="text-center py-12 text-xs text-muted/80">
        <p className="tracking-wide">Powered by リモラボ × Gemini AI</p>
      </footer>
    </div>
  );
}
