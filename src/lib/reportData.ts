export const REPORT_CONTEXT = `
【リモラボ初案件分析レポート（2,622件の実績データ）】

■ 業務タイプ別ランキング
1位: Instagram運用・投稿（28.1%）
2位: データ入力・事務（18.6%）
3位: デザイン・Canva（13.6%）
4位: ライティング・記事（13.4%）
5位: リサーチ・資料作成（9.0%）
6位: 動画編集（7.7%）
7位: オンライン秘書（7.2%）
8位: SNS運用全般（6.7%）
9位: ECサイト運営（5.3%）
10位: HP・Web制作（3.0%）

■ 業務タイプ別 報酬相場（初案件の中央値）
・広告運用: 30,000円/件
・コンサル: 3,000円/件
・Web制作: 2,200円/件
・オンライン秘書: 1,300円/件（時給1,000〜1,800円）
・ECサイト運営: 1,200円/件
・SNS運用: 1,170円/件
・Instagram運用: 1,100円/件
・動画編集: 1,001円/件
・デザイン: 1,000円/件
・ライティング: 1,000円/件（文字単価1〜2円が多い）
・データ入力: 1,000円/件（上限50,000円）

■ 単価・報酬の全体像
・件単価の中央値: 550円（約半数が500円以下でスタート）
・月額報酬の中央値: 40,000円
・月1〜5万円が約50%、月5万円超は約29%
・時給の中央値: 1,200円（ボリュームゾーン1,000〜1,200円）

■ 案件獲得経路
・クラウドサービス: 71.7%（最多。クラウドワークス、ランサーズ、ココナラ）
・紹介: 11.0%（高単価・継続案件になりやすい）
・自身のSNS: 4.6%
・その他: 12.7%

■ 初案件の王道パターン
・71.7%がクラウドソーシング経由、低単価からスタートして実績づくり
・Instagram運用が最も人気だが競争も激しい
・データ入力・ライティングは参入障壁が最も低い
`;

export const SUSPICIOUS_JOB_CRITERIA = `
【怪しい案件の判定基準 - 該当する案件は除外すること】
1. LINEやメールなどプラットフォーム外への連絡先誘導がある
2. テスト記事・トライアルが無報酬
3. 業務内容が曖昧で具体性がない（「簡単な作業」のみ等）
4. 報酬が相場の半分以下（例: ライティング文字単価0.1円以下、Instagram運用月額3,000円以下）
5. 「簡単に稼げる」「スマホだけでOK」「コピペだけ」等の誇大表現
6. 個人情報（本名・住所・口座番号）を応募時点で要求
7. 固定報酬なのに作業量・範囲が不明確
8. 評価やレビューが極端に少ないまたは無いクライアント
9. 「情報商材」「投資」「FX」関連の案件
10. マルチ商法やネットワークビジネスへの勧誘
`;

export interface JobListing {
  id: string;
  title: string;
  platform: string;
  url: string;
  price: string;
  priceEvaluation: "適正" | "安め" | "高め" | "要注意";
  jobType: string;
  description: string;
  beginnerRating: number;
  comment: string;
  requirements: string;
  clientInfo: string;
}

export interface ApplySupport {
  motivationPoints: string[];
  applicationMessage: string;
  profileAdvice: string[];
  chatTips: {
    messageOnApply: string;
    messageOnQuestion: string;
    messageAfterInterview: string;
    messageOnHired: string;
    replyTips: string[];
    ngExamples: string[];
  };
  interviewPrep: {
    commonQuestions: { question: string; answer: string }[];
    environmentCheck: string[];
    negotiationTips: string[];
  };
  finalChecklist: string[];
}

export const EXPERIENCE_LEVEL_OPTIONS = [
  { value: "first", label: "初めての案件応募", description: "まだ案件を受けたことがない" },
  { value: "few", label: "2〜3件の経験あり", description: "少し案件に慣れてきた段階" },
  { value: "experienced", label: "5件以上の経験あり", description: "ある程度経験を積んでいる" },
  { value: "level-up", label: "単価・スキルアップしたい", description: "継続案件があり次のステップへ進みたい" },
] as const;

export const SKILL_OPTIONS = [
  "Instagram運用（投稿作成・ストーリーズ・リール）",
  "その他SNS運用（X・TikTok・YouTube）",
  "画像デザイン（Canva・バナー・サムネイル）",
  "ライティング（ブログ記事・SEO記事）",
  "データ入力・リスト作成",
  "事務サポート・カスタマー対応",
  "リサーチ・資料作成",
  "動画編集（YouTube・リール・ショート動画）",
  "オンライン秘書（スケジュール管理・メール対応）",
  "ECサイト運営（商品登録・在庫管理）",
  "HP・Web制作（WordPress等）",
  "LINE公式・Lステップ構築",
  "営業代行・DM送信",
  "翻訳・通訳",
  "広告運用（SNS広告・リスティング）",
] as const;

export const ABILITY_OPTIONS = [
  "文章を書く・編集する",
  "SNS投稿文やキャプションを考える",
  "画像・バナーをデザインする",
  "データを入力・整理する",
  "リサーチ・情報収集をする",
  "スケジュール・タスクを管理する",
  "メール・チャットで丁寧に対応する",
  "動画を撮影・編集する",
  "企画書・提案資料を作る",
  "Webサイトを更新・管理する",
  "商品登録・在庫管理をする",
  "お客様対応・サポートをする",
  "翻訳・英語対応をする",
  "広告の設定・分析をする",
  "SNSの分析・改善提案をする",
  "議事録・レポートを作成する",
] as const;

export const CHALLENGE_AREA_OPTIONS = [
  "Instagram運用を本格的にやりたい",
  "デザインスキルを活かしたい",
  "ライティングを仕事にしたい",
  "動画編集の仕事をしたい",
  "オンライン秘書として活動したい",
  "ECサイト運営に関わりたい",
  "Web制作の仕事をしたい",
  "マーケティング・広告運用をしたい",
  "SNS全般を幅広くやりたい",
  "LINE構築・運用をやりたい",
] as const;

export const TOOL_OPTIONS = [
  "Canva",
  "Instagram",
  "Googleスプレッドシート",
  "Excel",
  "Notion",
  "WordPress",
  "Premiere Pro",
  "CapCut",
  "Photoshop",
  "Illustrator",
  "Figma",
  "ChatGPT / AI",
  "LINE / Lステップ",
] as const;

export const EXPERIENCE_GENRE_OPTIONS = [
  "接客・販売",
  "事務・経理・総務",
  "営業・企画",
  "教育・講師・保育",
  "医療・福祉・介護",
  "IT・Web・エンジニア",
  "クリエイティブ（デザイン・映像）",
  "飲食・調理",
  "美容・ファッション",
  "子育て・家事（専業主婦）",
  "学生",
  "フリーランス・副業経験あり",
] as const;

export const WORK_TASK_OPTIONS = [
  "接客・お客様対応",
  "電話・メール対応",
  "データ入力・書類作成",
  "スケジュール調整・管理",
  "SNS・ブログの運営",
  "チラシ・POP・販促物の作成",
  "プレゼン・提案",
  "後輩・部下の指導",
  "在庫管理・発注業務",
  "企画・イベント運営",
  "翻訳・通訳",
  "経理・簿記業務",
] as const;

export const PERSONALITY_OPTIONS = [
  "コツコツ丁寧に進めるタイプ",
  "スピード重視で効率よく動くタイプ",
  "コミュニケーションが好きなタイプ",
  "自分から提案・改善するタイプ",
  "指示を正確にこなすタイプ",
  "新しいことを学ぶのが好きなタイプ",
  "マルチタスクが得意なタイプ",
  "一つのことに集中するタイプ",
] as const;

export const STRENGTH_OPTIONS = [
  "丁寧な仕事ができる",
  "レスポンスが早い",
  "納期を必ず守る",
  "相手の意図を汲み取れる",
  "細かいミスに気づける",
  "柔軟に対応できる",
  "報連相を欠かさない",
  "長期間コツコツ続けられる",
  "新しいツールをすぐ覚えられる",
  "責任感が強い",
] as const;
