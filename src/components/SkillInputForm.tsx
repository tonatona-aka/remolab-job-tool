"use client";

import { useState } from "react";
import type { UserProfile } from "@/lib/gemini";
import { SKILL_OPTIONS, TOOL_OPTIONS } from "@/lib/reportData";

const HOURS_OPTIONS = [
  "月20時間以下",
  "月20〜40時間",
  "月40〜80時間",
  "月80時間以上（フルタイム）",
];

const INCOME_OPTIONS = [
  "まずは月1〜3万円",
  "月3〜5万円",
  "月5〜10万円",
  "月10万円以上",
];

interface SkillInputFormProps {
  onSubmit: (profile: UserProfile) => void;
}

export default function SkillInputForm({ onSubmit }: SkillInputFormProps) {
  const [name, setName] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [tools, setTools] = useState<string[]>([]);
  const [experience, setExperience] = useState("");
  const [monthlyHours, setMonthlyHours] = useState("");
  const [desiredIncome, setDesiredIncome] = useState("");
  const [selfPR, setSelfPR] = useState("");

  const toggleItem = (
    list: string[],
    setList: (v: string[]) => void,
    item: string
  ) => {
    setList(
      list.includes(item) ? list.filter((i) => i !== item) : [...list, item]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      name,
      skills,
      tools,
      experience,
      monthlyHours,
      desiredIncome,
      selfPR,
      isFirstJob: true,
    });
  };

  const isValid = name.trim() && skills.length > 0 && monthlyHours && desiredIncome;

  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-fade-in">
      {/* Coach guidance */}
      <div className="bg-gradient-to-r from-primary/5 to-accent/5 rounded-2xl border border-primary/10 p-5">
        <p className="text-sm font-bold text-foreground mb-1">
          コーチと一緒に入力しましょう
        </p>
        <p className="text-xs text-muted leading-relaxed">
          初めての案件応募に向けて、あなたのスキルや経験を整理します。
          完璧じゃなくて大丈夫！今できることを素直に入力してください。
        </p>
      </div>

      {/* Name */}
      <div>
        <label className="block text-sm font-bold text-foreground mb-2">
          お名前（ニックネーム可）<span className="text-primary ml-1">*</span>
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="例：あつこ"
          className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition"
        />
      </div>

      {/* Skills */}
      <div>
        <label className="block text-sm font-bold text-foreground mb-2">
          できること・興味があるスキル<span className="text-primary ml-1">*</span>
        </label>
        <p className="text-xs text-muted mb-3">
          少しでも経験があるもの、学習中のものを選んでください（複数OK）
        </p>
        <div className="flex flex-wrap gap-2">
          {SKILL_OPTIONS.map((skill) => (
            <button
              key={skill}
              type="button"
              onClick={() => toggleItem(skills, setSkills, skill)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                skills.includes(skill)
                  ? "bg-primary text-white shadow-md shadow-primary/20"
                  : "bg-white text-muted border border-gray-200 hover:border-primary-light hover:text-primary"
              }`}
            >
              {skill}
            </button>
          ))}
        </div>
      </div>

      {/* Tools */}
      <div>
        <label className="block text-sm font-bold text-foreground mb-2">
          使えるツール
        </label>
        <p className="text-xs text-muted mb-3">触ったことがあるレベルでOK</p>
        <div className="flex flex-wrap gap-2">
          {TOOL_OPTIONS.map((tool) => (
            <button
              key={tool}
              type="button"
              onClick={() => toggleItem(tools, setTools, tool)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
                tools.includes(tool)
                  ? "bg-accent text-white shadow-md shadow-accent/20"
                  : "bg-white text-muted border border-gray-200 hover:border-accent hover:text-accent"
              }`}
            >
              {tool}
            </button>
          ))}
        </div>
      </div>

      {/* Experience */}
      <div>
        <label className="block text-sm font-bold text-foreground mb-2">
          これまでの経験（仕事・趣味・学んだこと）
        </label>
        <p className="text-xs text-muted mb-2">
          在宅ワーク以外の経験も強みになります
        </p>
        <textarea
          value={experience}
          onChange={(e) => setExperience(e.target.value)}
          placeholder="例：アパレル販売3年、Canvaで友人のSNS画像を作った、リモラボで動画編集を学習中"
          rows={3}
          className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition resize-none"
        />
      </div>

      {/* Working hours & Income */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-bold text-foreground mb-2">
            月にどのくらい働ける？<span className="text-primary ml-1">*</span>
          </label>
          <select
            value={monthlyHours}
            onChange={(e) => setMonthlyHours(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition appearance-none"
          >
            <option value="">選択してください</option>
            {HOURS_OPTIONS.map((h) => (
              <option key={h} value={h}>{h}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-bold text-foreground mb-2">
            目標の月収は？<span className="text-primary ml-1">*</span>
          </label>
          <select
            value={desiredIncome}
            onChange={(e) => setDesiredIncome(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition appearance-none"
          >
            <option value="">選択してください</option>
            {INCOME_OPTIONS.map((i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Self PR */}
      <div>
        <label className="block text-sm font-bold text-foreground mb-2">
          自分の強み・アピールポイント（任意）
        </label>
        <textarea
          value={selfPR}
          onChange={(e) => setSelfPR(e.target.value)}
          placeholder="例：丁寧な対応を心がけています、納期は必ず守ります、子育て経験があります"
          rows={2}
          className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition resize-none"
        />
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={!isValid}
        className={`w-full py-4 rounded-2xl text-white font-bold text-lg transition-all duration-300 ${
          isValid
            ? "bg-gradient-to-r from-primary to-primary-dark hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0"
            : "bg-gray-300 cursor-not-allowed"
        }`}
      >
        案件を探してもらう →
      </button>
    </form>
  );
}
