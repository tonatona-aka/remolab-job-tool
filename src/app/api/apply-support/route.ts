import { NextRequest, NextResponse } from "next/server";
import { generateText, extractJSON } from "@/lib/gemini";
import type { UserProfile } from "@/lib/gemini";
import type { JobListing } from "@/lib/reportData";

interface RequestBody {
  profile: UserProfile;
  job: JobListing;
}

export async function POST(req: NextRequest) {
  try {
    const { profile, job }: RequestBody = await req.json();

    const experienceLevelLabel = {
      first: "初めての案件応募",
      few: "2〜3件の案件経験あり",
      experienced: "5件以上の案件経験あり",
      "level-up": "単価・スキルアップを目指している",
    }[profile.experienceLevel] || "初めての案件応募";

    const prompt = `あなたは在宅ワークの案件応募をサポートするプロフェッショナルなコーチです。
以下のユーザーが、以下の案件に応募しようとしています。
ユーザーの経験レベルに応じて、丁寧に、具体的に、すぐ行動できるようにサポートしてください。

【ユーザー情報】
- 名前: ${profile.name}
- 経験レベル: ${experienceLevelLabel}
- 興味のある仕事ジャンル: ${profile.skills.join("、")}
- できること: ${profile.abilities?.join("、") || "特になし"}
- 挑戦したい分野: ${profile.challengeAreas?.join("、") || "特になし"}
- 使えるツール: ${profile.tools?.join("、") || "特になし"}
- 過去の経験ジャンル: ${profile.experienceGenres?.join("、") || "特になし"}
- 経験した業務: ${profile.workTasks?.join("、") || "特になし"}
- 経歴詳細: ${profile.experience || "特になし"}
- パーソナリティ: ${profile.personality?.join("、") || "特になし"}
- 強み: ${profile.strengths?.join("、") || "特になし"}
- 自己PR: ${profile.selfPR || "特になし"}

【応募する案件】
- タイトル: ${job.title}
- プラットフォーム: ${job.platform}
- 業務タイプ: ${job.jobType}
- 報酬: ${job.price}
- 業務内容: ${job.description}
- 必要条件: ${job.requirements || "特になし"}
- クライアント情報: ${job.clientInfo || "不明"}

【作成ルール】
1. 応募メッセージは具体的で、このクライアントの案件に合わせた内容にすること
2. ユーザーの「できること」「経験した業務」「過去の経験ジャンル」から関連するものを自然に盛り込み、即戦力感を出すこと
3. ユーザーの「パーソナリティ」「強み」を応募文に自然に反映すること
4. 「挑戦したい分野」に合致する案件の場合は、その分野への意欲を自然にアピールすること（ただし「学習中」とは書かず、プロフェッショナルな表現にすること）
5. 経験レベルに応じてトーンを調整すること:
   - 初めて/2〜3件: やる気と誠実さを前面に
   - 5件以上/スキルアップ: 実績と専門性を前面に
6. チャットの例文は、実際にコピペして使えるレベルで具体的にすること。4段階（応募時・質問時・面談後・採用決まった時）それぞれのシチュエーションに合わせたメッセージを出力すること
7. 面談の質問は、この業務タイプに関連するものにすること
8. テキスト内に**や*などのマークダウン記号は絶対に使わないこと。プレーンテキストのみで出力すること

以下のJSON形式で出力してください（JSONのみ、他のテキストは不要）:
{
  "motivationPoints": [
    "志望動機で強調すべきポイント1（例: 前職の接客経験で培ったコミュニケーション力）",
    "志望動機で強調すべきポイント2",
    "志望動機で強調すべきポイント3"
  ],
  "applicationMessage": "応募メッセージの全文（300〜400文字。そのままコピーして使えるもの）",
  "profileAdvice": [
    "プロフィールで書くべきこと1",
    "プロフィールで書くべきこと2",
    "プロフィールで書くべきこと3"
  ],
  "chatTips": {
    "messageOnApply": "応募時に送る最初のメッセージ例（100〜150文字。そのままコピーして使える形）",
    "messageOnQuestion": "案件内容について質問したい時に送るメッセージ例（80〜120文字）",
    "messageAfterInterview": "面談直後に送るお礼・確認のメッセージ例（100〜150文字）",
    "messageOnHired": "採用が決まった時に送るメッセージ例（100〜150文字。今後の進め方について確認を含める）",
    "replyTips": [
      "返信のコツ1",
      "返信のコツ2",
      "返信のコツ3"
    ],
    "ngExamples": [
      "やってはいけないNG例1（具体的に）",
      "やってはいけないNG例2",
      "やってはいけないNG例3"
    ]
  },
  "interviewPrep": {
    "commonQuestions": [
      {
        "question": "この業務タイプでよくある質問1",
        "answer": "回答例"
      },
      {
        "question": "質問2",
        "answer": "回答例"
      },
      {
        "question": "質問3",
        "answer": "回答例"
      },
      {
        "question": "質問4",
        "answer": "回答例"
      }
    ],
    "environmentCheck": [
      "当日の環境チェック1",
      "当日の環境チェック2",
      "当日の環境チェック3",
      "当日の環境チェック4",
      "当日の環境チェック5"
    ],
    "negotiationTips": [
      "報酬交渉のポイント1",
      "報酬交渉のポイント2",
      "報酬交渉のポイント3"
    ]
  },
  "finalChecklist": [
    "応募前の最終チェック1",
    "応募前の最終チェック2",
    "応募前の最終チェック3",
    "応募前の最終チェック4",
    "応募前の最終チェック5"
  ]
}`;

    const result = await generateText(prompt);
    const support = extractJSON(result);

    return NextResponse.json({ support });
  } catch (error) {
    console.error("Apply support error:", error);
    return NextResponse.json(
      { error: "応募サポートの生成に失敗しました。もう一度お試しください。" },
      { status: 500 }
    );
  }
}
