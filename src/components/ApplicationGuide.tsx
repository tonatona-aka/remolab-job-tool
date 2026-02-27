"use client";

import { useState } from "react";
import type { ApplySupport, JobListing } from "@/lib/reportData";

interface ApplicationGuideProps {
  support: ApplySupport;
  job: JobListing;
  userName: string;
  onDownload: () => void;
  downloading: boolean;
}

type TabId = "message" | "chat" | "interview" | "checklist";

const TABS: { id: TabId; label: string }[] = [
  { id: "message", label: "応募メッセージ" },
  { id: "chat", label: "チャットのコツ" },
  { id: "interview", label: "面談準備" },
  { id: "checklist", label: "最終チェック" },
];

export default function ApplicationGuide({ support, job, userName, onDownload, downloading }: ApplicationGuideProps) {
  const [activeTab, setActiveTab] = useState<TabId>("message");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="text-center mb-2">
        <h2 className="text-xl font-bold text-foreground">
          応募準備が整いました！
        </h2>
        <p className="text-sm text-muted mt-1">
          {userName}さんの初案件応募をサポートします
        </p>
      </div>

      {/* Selected Job Info */}
      <div className="bg-surface rounded-2xl border-2 border-primary/20 p-4">
        <p className="text-[10px] text-primary font-bold mb-2">応募する案件</p>
        <h3 className="font-bold text-sm text-foreground mb-2">{job.title}</h3>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted mb-2">
          <span>{job.platform}</span>
          <span>{job.jobType}</span>
          <span className="font-bold text-foreground">{job.price}</span>
        </div>
        <p className="text-xs text-muted leading-relaxed mb-2">{job.description}</p>
        {job.url && (
          <a href={job.url} target="_blank" rel="noopener noreferrer" className="text-[11px] text-primary hover:underline break-all">
            {job.url}
          </a>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-border/40 p-1 rounded-xl overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 whitespace-nowrap px-2 ${
              activeTab === tab.id
                ? "bg-surface text-primary shadow-sm border border-border-light"
                : "text-muted hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab: Application Message */}
      {activeTab === "message" && (
        <div className="space-y-5">
          {/* Motivation Points */}
          <section>
            <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
              <span className="w-5 h-5 bg-primary/10 text-primary rounded flex items-center justify-center text-xs">!</span>
              志望動機で強調するポイント
            </h3>
            <div className="space-y-2">
              {support.motivationPoints.map((point, i) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-surface rounded-xl border border-border-light">
                  <span className="w-5 h-5 bg-primary text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <p className="text-sm text-foreground leading-relaxed">{point}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Application Message */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-foreground">応募メッセージ</h3>
              <button
                onClick={() => handleCopy("app-msg", support.applicationMessage)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                  copiedId === "app-msg"
                    ? "bg-green-100 text-green-700"
                    : "bg-primary/10 text-primary hover:bg-primary/20"
                }`}
              >
                {copiedId === "app-msg" ? "コピー済み ✓" : "コピー"}
              </button>
            </div>
            <div className="bg-surface rounded-2xl border border-border-light p-5">
              <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                {support.applicationMessage}
              </p>
            </div>
            <p className="text-xs text-muted mt-2">
              ※ そのままコピーして使えますが、案件の詳細に合わせて微調整してください
            </p>
          </section>

          {/* Profile Advice */}
          <section>
            <h3 className="text-sm font-bold text-foreground mb-3">
              プロフィールのアドバイス
            </h3>
            <div className="space-y-2">
              {support.profileAdvice.map((advice, i) => (
                <div key={i} className="flex items-start gap-2 p-3 bg-accent/5 rounded-xl">
                  <span className="text-accent mt-0.5">●</span>
                  <p className="text-sm text-foreground leading-relaxed">{advice}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Tab: Chat Tips */}
      {activeTab === "chat" && (
        <div className="space-y-5">
          {[
            { id: "apply", label: "応募時に送るチャット", text: support.chatTips.messageOnApply },
            { id: "question", label: "案件に関して質問がある時のチャット", text: support.chatTips.messageOnQuestion },
            { id: "after-interview", label: "面談直後に送るチャット", text: support.chatTips.messageAfterInterview },
            { id: "hired", label: "採用決まった時に送るチャット", text: support.chatTips.messageOnHired },
          ].map(({ id, label, text }) => (
            <section key={id}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-foreground">{label}</h3>
                <button
                  onClick={() => handleCopy(id, text)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                    copiedId === id
                      ? "bg-green-100 text-green-700"
                      : "bg-primary/10 text-primary hover:bg-primary/20"
                  }`}
                >
                  {copiedId === id ? "コピー済み ✓" : "コピー"}
                </button>
              </div>
              <div className="bg-surface rounded-2xl border border-border-light p-5">
                <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">{text}</p>
              </div>
            </section>
          ))}

          {/* Reply Tips */}
          <section className="bg-blue-50 rounded-xl p-4">
            <h3 className="text-sm font-bold text-blue-800 mb-3">
              返信のコツ
            </h3>
            <ul className="space-y-2">
              {support.chatTips.replyTips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-blue-700 leading-relaxed">
                  <span className="text-blue-400 mt-0.5">●</span>
                  {tip}
                </li>
              ))}
            </ul>
          </section>

          {/* NG Examples */}
          <section className="bg-red-50 rounded-xl p-4">
            <h3 className="text-sm font-bold text-red-800 mb-3">
              やってはいけないNG例
            </h3>
            <ul className="space-y-2">
              {support.chatTips.ngExamples.map((ng, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-red-700 leading-relaxed">
                  <span className="text-red-400 mt-0.5">✕</span>
                  {ng}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* Tab: Interview Prep */}
      {activeTab === "interview" && (
        <div className="space-y-5">
          {/* Common Questions */}
          <section>
            <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
              <span className="w-5 h-5 bg-accent/10 text-accent rounded flex items-center justify-center text-xs">Q</span>
              よくある質問と回答例
            </h3>
            <div className="space-y-3">
              {support.interviewPrep.commonQuestions.map((qa, i) => (
                <div key={i} className="bg-surface rounded-xl border border-border-light p-4">
                  <p className="text-sm font-bold text-accent mb-2">
                    Q. {qa.question}
                  </p>
                  <p className="text-sm text-foreground leading-relaxed pl-3 border-l-2 border-accent/30">
                    {qa.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Environment Check */}
          <section>
            <h3 className="text-sm font-bold text-foreground mb-3">
              当日の環境チェック
            </h3>
            <div className="space-y-2">
              {support.interviewPrep.environmentCheck.map((item, i) => (
                <label key={i} className="flex items-start gap-3 p-3 bg-surface rounded-xl border border-border-light cursor-pointer hover:bg-background transition-colors">
                  <input type="checkbox" className="mt-0.5 w-4 h-4 rounded accent-primary" />
                  <span className="text-sm text-foreground leading-relaxed">{item}</span>
                </label>
              ))}
            </div>
          </section>

          {/* Negotiation Tips */}
          <section className="bg-amber-50 rounded-xl p-4">
            <h3 className="text-sm font-bold text-amber-800 mb-3">
              報酬交渉のポイント
            </h3>
            <ul className="space-y-2">
              {support.interviewPrep.negotiationTips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-amber-700 leading-relaxed">
                  <span className="text-amber-400 mt-0.5">★</span>
                  {tip}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* Tab: Final Checklist */}
      {activeTab === "checklist" && (
        <div className="space-y-5">
          <div className="bg-primary/[0.04] rounded-2xl border border-primary/10 p-5 mb-4">
            <p className="text-sm font-bold text-foreground mb-1">
              あとはこれをやるだけ！
            </p>
            <p className="text-xs text-muted leading-relaxed">
              チェックを入れながら一つずつ進めましょう。全部チェックが付いたら応募完了です。
            </p>
          </div>

          <div className="space-y-2">
            {support.finalChecklist.map((item, i) => (
              <label key={i} className="flex items-start gap-3 p-4 bg-surface rounded-xl border border-border-light cursor-pointer hover:bg-background transition-colors">
                <input type="checkbox" className="mt-0.5 w-5 h-5 rounded accent-primary" />
                <div>
                  <span className="text-sm font-bold text-foreground">STEP {i + 1}</span>
                  <p className="text-sm text-foreground leading-relaxed mt-0.5">{item}</p>
                </div>
              </label>
            ))}
          </div>

          {/* Completion */}
          <div className="mt-6 p-6 bg-primary/[0.06] rounded-2xl border border-primary/15 text-center">
            <p className="text-lg font-bold text-foreground mb-2">
              準備完了！あとは応募するだけ
            </p>
            <p className="text-sm text-muted leading-relaxed">
              完璧じゃなくて大丈夫。まずこの1件を応募してみましょう！
              <br />
              初めての一歩を踏み出すあなたを、リモラボは全力で応援しています。
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mt-5 justify-center">
              {job.url && (
                <a
                  href={job.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-primary text-white font-bold hover:bg-primary-light shadow-lg shadow-primary/20 hover:shadow-xl transition-all duration-200"
                >
                  案件ページを開いて応募する
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              )}
              <button
                onClick={onDownload}
                disabled={downloading}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl border-2 border-accent text-accent font-bold hover:bg-accent/5 transition-all disabled:opacity-50"
              >
                {downloading ? (
                  "ダウンロード中..."
                ) : (
                  <>
                    応募サポート資料をダウンロード
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
