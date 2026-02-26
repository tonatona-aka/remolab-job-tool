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

    const prompt = `あなたは在宅ワーク初心者の案件応募をサポートする優しいコーチです。
以下のユーザーが、以下の案件に応募しようとしています。
初めての案件応募なので、とても丁寧に、具体的に、すぐ行動できるようにサポートしてください。

【ユーザー情報】
- 名前: ${profile.name}
- スキル: ${profile.skills.join("、")}
- 使えるツール: ${profile.tools.join("、") || "特になし"}
- 経験: ${profile.experience || "在宅ワーク未経験"}
- 強み: ${profile.selfPR || "特になし"}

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
2. ユーザーの経験や強みを自然に盛り込むこと
3. 初心者であることを正直に伝えつつ、やる気と誠実さをアピールすること
4. チャットの例文は、実際にコピペして使えるレベルで具体的にすること
5. 面談の質問は、この業務タイプに関連するものにすること
6. テキスト内に**や*などのマークダウン記号は絶対に使わないこと。プレーンテキストのみで出力すること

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
    "firstMessage": "案件に採用された後、クライアントに送る最初のメッセージ例（100〜150文字）",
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
