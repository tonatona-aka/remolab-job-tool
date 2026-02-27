"use client";

import { useState } from "react";
import type { UserProfile } from "@/lib/gemini";
import {
  EXPERIENCE_LEVEL_OPTIONS,
  SKILL_OPTIONS,
  ABILITY_OPTIONS,
  CHALLENGE_AREA_OPTIONS,
  TOOL_OPTIONS,
  EXPERIENCE_GENRE_OPTIONS,
  WORK_TASK_OPTIONS,
  PERSONALITY_OPTIONS,
  STRENGTH_OPTIONS,
} from "@/lib/reportData";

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

function SectionHeader({
  number,
  title,
  description,
  required,
}: {
  number: number;
  title: string;
  description: string;
  required?: boolean;
}) {
  return (
    <div className="pt-6 first:pt-0">
      <div className="flex items-center gap-2.5 mb-1">
        <span className="w-6 h-6 bg-primary text-white rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0">
          {number}
        </span>
        <h3 className="text-sm font-bold text-foreground">
          {title}
          {required && <span className="text-primary ml-1">*</span>}
        </h3>
      </div>
      <p className="text-xs text-muted leading-relaxed ml-[34px]">
        {description}
      </p>
    </div>
  );
}

function ChipGroup({
  options,
  selected,
  onToggle,
  size = "md",
  color = "primary",
}: {
  options: readonly string[];
  selected: string[];
  onToggle: (item: string) => void;
  size?: "sm" | "md";
  color?: "primary" | "accent";
}) {
  const sizeClass = size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm";
  const activeClass =
    color === "primary"
      ? "bg-primary text-white shadow-md shadow-primary/20"
      : "bg-accent text-white shadow-md shadow-accent/20";
  const inactiveClass =
    color === "primary"
      ? "bg-surface text-muted border border-border hover:border-primary/40 hover:text-primary"
      : "bg-surface text-muted border border-border hover:border-accent/50 hover:text-accent";

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onToggle(option)}
          className={`rounded-full font-medium transition-all duration-200 ${sizeClass} ${
            selected.includes(option) ? activeClass : inactiveClass
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export default function SkillInputForm({ onSubmit }: SkillInputFormProps) {
  const [name, setName] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [abilities, setAbilities] = useState<string[]>([]);
  const [challengeAreas, setChallengeAreas] = useState<string[]>([]);
  const [tools, setTools] = useState<string[]>([]);
  const [experienceGenres, setExperienceGenres] = useState<string[]>([]);
  const [workTasks, setWorkTasks] = useState<string[]>([]);
  const [experience, setExperience] = useState("");
  const [personality, setPersonality] = useState<string[]>([]);
  const [strengths, setStrengths] = useState<string[]>([]);
  const [monthlyHours, setMonthlyHours] = useState("");
  const [desiredIncome, setDesiredIncome] = useState("");
  const [selfPR, setSelfPR] = useState("");

  const toggle = (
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
      experienceLevel,
      skills,
      abilities,
      challengeAreas,
      tools,
      experienceGenres,
      workTasks,
      experience,
      personality,
      strengths,
      monthlyHours,
      desiredIncome,
      selfPR,
    });
  };

  const isValid =
    name.trim() && experienceLevel && skills.length > 0 && monthlyHours && desiredIncome;

  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-fade-in">
      {/* Coach guidance */}
      <div className="bg-primary/[0.04] rounded-2xl border border-primary/10 p-5 animate-fade-in">
        <p className="text-sm font-bold text-foreground tracking-tight mb-1">
          コーチと一緒に入力しましょう
        </p>
        <p className="text-xs text-muted leading-relaxed">
          あなたのことを教えていただくほど、ぴったりの案件と応募文を提案できます。
          完璧じゃなくて大丈夫。今の自分を素直に入力してください。
        </p>
      </div>

      {/* ───── SECTION 1: あなたについて ───── */}
      <div className="space-y-5">
        <SectionHeader
          number={1}
          title="あなたについて"
          description="お名前と、今の案件経験を教えてください"
          required
        />

        {/* Name */}
        <div className="ml-[34px]">
          <label className="block text-xs font-bold text-foreground mb-1.5">
            お名前（ニックネーム可）
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例：あつこ"
            className="w-full px-4 py-3 rounded-xl border border-border bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
          />
        </div>

        {/* Experience Level */}
        <div className="ml-[34px]">
          <label className="block text-xs font-bold text-foreground mb-2">
            案件の経験レベル
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {EXPERIENCE_LEVEL_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setExperienceLevel(option.value)}
                className={`p-3.5 rounded-xl border text-left transition-all duration-200 ${
                  experienceLevel === option.value
                    ? "border-primary bg-primary/[0.06] shadow-sm"
                    : "border-border bg-surface hover:border-primary/30"
                }`}
              >
                <p
                  className={`text-sm font-bold leading-snug ${
                    experienceLevel === option.value
                      ? "text-primary"
                      : "text-foreground"
                  }`}
                >
                  {option.label}
                </p>
                <p className="text-[11px] text-muted mt-0.5">
                  {option.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ───── SECTION 2: スキル・できること ───── */}
      <div className="space-y-5 border-t border-border-light pt-2">
        <SectionHeader
          number={2}
          title="スキル・できること"
          description="仕事にしたいジャンルと、今できることを教えてください"
          required
        />

        {/* Job Genres */}
        <div className="ml-[34px]">
          <label className="block text-xs font-bold text-foreground mb-2">
            興味のある仕事のジャンル<span className="text-primary ml-1">*</span>
          </label>
          <ChipGroup
            options={SKILL_OPTIONS}
            selected={skills}
            onToggle={(item) => toggle(skills, setSkills, item)}
          />
        </div>

        {/* Abilities */}
        <div className="ml-[34px]">
          <label className="block text-xs font-bold text-foreground mb-1.5">
            自分にできること
          </label>
          <p className="text-[11px] text-muted mb-2">
            少しでも経験があればOK。「これならできるかも」を選んでください
          </p>
          <ChipGroup
            options={ABILITY_OPTIONS}
            selected={abilities}
            onToggle={(item) => toggle(abilities, setAbilities, item)}
            size="sm"
            color="accent"
          />
        </div>

        {/* Challenge Areas */}
        <div className="ml-[34px]">
          <label className="block text-xs font-bold text-foreground mb-1.5">
            挑戦したい・伸ばしたい分野
          </label>
          <p className="text-[11px] text-muted mb-2">
            今後やっていきたい方向性があれば選んでください
          </p>
          <ChipGroup
            options={CHALLENGE_AREA_OPTIONS}
            selected={challengeAreas}
            onToggle={(item) => toggle(challengeAreas, setChallengeAreas, item)}
            size="sm"
          />
        </div>

        {/* Tools */}
        <div className="ml-[34px]">
          <label className="block text-xs font-bold text-foreground mb-1.5">
            使えるツール
          </label>
          <p className="text-[11px] text-muted mb-2">
            触ったことがあるレベルでOK
          </p>
          <ChipGroup
            options={TOOL_OPTIONS}
            selected={tools}
            onToggle={(item) => toggle(tools, setTools, item)}
            size="sm"
            color="accent"
          />
        </div>
      </div>

      {/* ───── SECTION 3: 経歴・バックグラウンド ───── */}
      <div className="space-y-5 border-t border-border-light pt-2">
        <SectionHeader
          number={3}
          title="経歴・バックグラウンド"
          description="在宅ワーク以外の経験もあなたの強みになります"
        />

        {/* Experience Genres */}
        <div className="ml-[34px]">
          <label className="block text-xs font-bold text-foreground mb-2">
            これまでの経験ジャンル
          </label>
          <ChipGroup
            options={EXPERIENCE_GENRE_OPTIONS}
            selected={experienceGenres}
            onToggle={(item) =>
              toggle(experienceGenres, setExperienceGenres, item)
            }
            size="sm"
          />
        </div>

        {/* Work Tasks */}
        <div className="ml-[34px]">
          <label className="block text-xs font-bold text-foreground mb-1.5">
            経験した業務内容
          </label>
          <p className="text-[11px] text-muted mb-2">
            過去の仕事・活動で経験したことを選んでください
          </p>
          <ChipGroup
            options={WORK_TASK_OPTIONS}
            selected={workTasks}
            onToggle={(item) => toggle(workTasks, setWorkTasks, item)}
            size="sm"
            color="accent"
          />
        </div>

        {/* Experience Detail */}
        <div className="ml-[34px]">
          <label className="block text-xs font-bold text-foreground mb-1.5">
            その他のアピールポイント（自由記述）
          </label>
          <textarea
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            placeholder="例：アパレル販売3年、Canvaで友人のSNS画像を作った、リモラボで動画編集を学習中"
            rows={2}
            className="w-full px-4 py-3 rounded-xl border border-border bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition resize-none text-sm"
          />
        </div>
      </div>

      {/* ───── SECTION 4: あなたの特徴 ───── */}
      <div className="space-y-5 border-t border-border-light pt-2">
        <SectionHeader
          number={4}
          title="あなたの特徴"
          description="あなたの働き方や性格を教えてください。応募文に活かします"
        />

        {/* Personality */}
        <div className="ml-[34px]">
          <label className="block text-xs font-bold text-foreground mb-2">
            パーソナリティ
          </label>
          <ChipGroup
            options={PERSONALITY_OPTIONS}
            selected={personality}
            onToggle={(item) => toggle(personality, setPersonality, item)}
            size="sm"
          />
        </div>

        {/* Strengths */}
        <div className="ml-[34px]">
          <label className="block text-xs font-bold text-foreground mb-2">
            自分の強み
          </label>
          <ChipGroup
            options={STRENGTH_OPTIONS}
            selected={strengths}
            onToggle={(item) => toggle(strengths, setStrengths, item)}
            size="sm"
            color="accent"
          />
        </div>
      </div>

      {/* ───── SECTION 5: 希望条件 ───── */}
      <div className="space-y-5 border-t border-border-light pt-2">
        <SectionHeader
          number={5}
          title="希望条件"
          description="どのくらい働きたいか教えてください"
          required
        />

        <div className="ml-[34px] grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-foreground mb-1.5">
              月にどのくらい働ける？
            </label>
            <select
              value={monthlyHours}
              onChange={(e) => setMonthlyHours(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-border bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition appearance-none text-sm"
            >
              <option value="">選択してください</option>
              {HOURS_OPTIONS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-foreground mb-1.5">
              目標の月収は？
            </label>
            <select
              value={desiredIncome}
              onChange={(e) => setDesiredIncome(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-border bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition appearance-none text-sm"
            >
              <option value="">選択してください</option>
              {INCOME_OPTIONS.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Self PR */}
        <div className="ml-[34px]">
          <label className="block text-xs font-bold text-foreground mb-1.5">
            自己PR・ひとこと（任意）
          </label>
          <textarea
            value={selfPR}
            onChange={(e) => setSelfPR(e.target.value)}
            placeholder="例：コツコツ取り組むのが得意です、子育て中ですがスキマ時間を活用して頑張ります"
            rows={2}
            className="w-full px-4 py-3 rounded-xl border border-border bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition resize-none text-sm"
          />
        </div>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={!isValid}
        className={`w-full py-4 rounded-2xl font-bold text-lg transition-all duration-300 ${
          isValid
            ? "bg-primary text-white hover:bg-primary-light shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5 active:translate-y-0"
            : "bg-border text-muted cursor-not-allowed"
        }`}
      >
        案件を探してもらう →
      </button>
    </form>
  );
}
