import { NextRequest, NextResponse } from "next/server";
import { generateWithSearch, generateText, extractJSON } from "@/lib/gemini";
import type { UserProfile } from "@/lib/gemini";
import { REPORT_CONTEXT, SUSPICIOUS_JOB_CRITERIA } from "@/lib/reportData";
import type { JobListing } from "@/lib/reportData";

const TODAY = new Date().toLocaleDateString("ja-JP", {
  year: "numeric",
  month: "long",
  day: "numeric",
});

interface ScrapedJob {
  url: string;
  title: string;
  platform: string;
  price: string;
  description: string;
  requirements: string;
  clientInfo: string;
}

const FETCH_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml",
  "Accept-Language": "ja,en;q=0.9",
};

const SKILL_KEYWORDS: Record<string, string[]> = {
  "Instagram運用": ["Instagram運用", "インスタ運用", "SNS運用 Instagram"],
  "その他SNS運用": ["SNS運用", "Twitter運用", "X運用", "TikTok運用"],
  "画像デザイン": ["Canva", "バナー作成", "サムネイル作成", "画像デザイン"],
  "ライティング": ["ライティング", "記事作成", "ブログ記事", "SEOライティング"],
  "データ入力": ["データ入力", "リスト作成", "エクセル入力"],
  "事務サポート": ["事務", "カスタマー対応", "カスタマーサポート"],
  "リサーチ": ["リサーチ", "資料作成", "調査"],
  "動画編集": ["動画編集", "YouTube編集", "リール編集", "ショート動画"],
  "オンライン秘書": ["オンライン秘書", "スケジュール管理", "秘書"],
  "ECサイト": ["ECサイト", "商品登録", "在庫管理", "ネットショップ"],
  "HP・Web制作": ["WordPress", "Web制作", "HP制作", "ホームページ"],
  "LINE公式": ["LINE公式", "Lステップ", "LINE構築"],
  "営業代行": ["営業代行", "DM送信", "テレアポ"],
  "翻訳": ["翻訳", "通訳", "英語翻訳"],
  "広告運用": ["広告運用", "SNS広告", "リスティング広告"],
};

function getSearchKeywords(skills: string[]): string[] {
  const keywords: string[] = [];
  for (const skill of skills) {
    const simplified = simplifySkill(skill);
    for (const [key, values] of Object.entries(SKILL_KEYWORDS)) {
      if (simplified.includes(key) || key.includes(simplified.slice(0, 4))) {
        keywords.push(...values);
        break;
      }
    }
    if (!keywords.some((kw) => simplified.includes(kw.slice(0, 3)))) {
      keywords.push(simplified);
    }
  }
  return [...new Set(keywords)].slice(0, 6);
}

function extractText(html: string, startMarker: string, endMarker: string): string {
  const start = html.indexOf(startMarker);
  if (start === -1) return "";
  const contentStart = start + startMarker.length;
  const end = html.indexOf(endMarker, contentStart);
  if (end === -1) return "";
  return html
    .slice(contentStart, end)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTitle(html: string): string {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (!match) return "";
  return match[1]
    .replace(/\s*[\|｜].*$/, "")
    .replace(/\s*\[ID:\d+\]/, "")
    .replace(/のお仕事\(.*?\)$/, "")
    .trim();
}

function detectPlatform(url: string): string {
  if (url.includes("crowdworks.jp")) return "クラウドワークス";
  if (url.includes("lancers.jp")) return "ランサーズ";
  if (url.includes("coconala.com")) return "ココナラ";
  if (url.includes("mamaworks.jp")) return "ママワークス";
  return "不明";
}

function isExpiredOrInvalid(html: string): boolean {
  const expiredPatterns = [
    "この仕事は既に終了しています",
    "この案件は終了しました",
    "終了しました",
    "募集は終了",
    "受付を終了",
    "募集終了",
    "掲載が終了",
    "この仕事の募集は締め切られています",
    "現在募集していません",
    "応募期間は終了",
    "ページが見つかりません",
    "お探しのページは見つかりませんでした",
    "このページは存在しません",
    "404 Not Found",
    "閲覧制限",
    "非公開",
    "削除されました",
  ];
  if (expiredPatterns.some((p) => html.includes(p))) return true;

  const endDateMatch = html.match(/(\d{4})年(\d{1,2})月(\d{1,2})日に終了/);
  if (endDateMatch) return true;

  const deadlineMatch = html.match(/応募期限[^<]*?(\d{4})\/(\d{1,2})\/(\d{1,2})/);
  if (deadlineMatch) {
    const deadline = new Date(
      Number(deadlineMatch[1]),
      Number(deadlineMatch[2]) - 1,
      Number(deadlineMatch[3])
    );
    if (deadline < new Date()) return true;
  }

  return false;
}

function extractCrowdWorksInfo(html: string): Partial<ScrapedJob> {
  let price = "";
  const fixedMatch = html.match(/固定報酬制[^<]*?[\s\S]*?([\d,]+)\s*円/);
  const hourlyMatch = html.match(/時間単価[^<]*?[\s\S]*?([\d,]+)\s*円/);
  if (fixedMatch) price = `固定報酬制 ${fixedMatch[1]}円`;
  else if (hourlyMatch) price = `時間単価 ${hourlyMatch[1]}円`;

  let description = "";
  const detailText = extractText(html, "仕事の詳細", "クライアント情報");
  if (detailText) {
    description = detailText.slice(0, 300);
  }

  let clientInfo = "";
  const reviewMatch = html.match(/([\d.]+)\s*\((\d+)件のレビュー\)/);
  if (reviewMatch) clientInfo = `評価${reviewMatch[1]} (${reviewMatch[2]}件)`;
  const identityMatch = html.includes("本人確認済み");
  if (identityMatch) clientInfo += clientInfo ? " / 本人確認済み" : "本人確認済み";

  let requirements = "";
  const reqText = extractText(html, "求めるスキル", "</div>");
  if (reqText) requirements = reqText.slice(0, 150);

  return { price, description, clientInfo, requirements };
}

function extractLancersInfo(html: string): Partial<ScrapedJob> {
  let price = "";
  const budgetMatch = html.match(/提示した予算[\s\S]*?([\d,]+)\s*円\s*[~～〜\-]\s*([\d,]+)\s*円/);
  if (budgetMatch) {
    price = `${budgetMatch[1]}〜${budgetMatch[2]}円`;
  } else {
    const singlePriceMatch = html.match(/提示した予算[\s\S]*?([\d,]+)\s*円/);
    if (singlePriceMatch) price = `${singlePriceMatch[1]}円`;
  }

  let description = "";
  const ogDescMatch = html.match(/og:description[^>]*content="([^"]*)"/);
  if (ogDescMatch && ogDescMatch[1].length > 20) {
    description = ogDescMatch[1].replace(/&#\d+;/g, "").slice(0, 400);
  }
  if (!description) {
    const descText = extractText(html, "依頼の詳細", "希望のスキル");
    if (!descText) {
      const altText = extractText(html, "仕事の詳細", "</section>");
      if (altText) description = altText.slice(0, 300);
    } else {
      description = descText.slice(0, 300);
    }
  }

  let clientInfo = "";
  const ratingMatch = html.match(/発注率[^<]*?([\d.]+)%/);
  if (ratingMatch) clientInfo = `発注率 ${ratingMatch[1]}%`;

  return { price, description, clientInfo };
}

function extractCoconalaInfo(html: string): Partial<ScrapedJob> {
  let price = "";
  const priceMatch = html.match(/([\d,]+)\s*円/);
  if (priceMatch) price = `${priceMatch[1]}円`;

  let description = "";
  const ogDescMatch = html.match(/og:description[^>]*content="([^"]*)"/);
  if (ogDescMatch && ogDescMatch[1].length > 20) {
    description = ogDescMatch[1].replace(/&#\d+;/g, "").slice(0, 400);
  }
  if (!description) {
    const descText = extractText(html, "募集詳細", "</div>");
    if (descText) description = descText.slice(0, 300);
  }

  return { price, description };
}

async function fetchAndScrape(url: string): Promise<ScrapedJob | null> {
  const validPatterns = [
    /^https:\/\/crowdworks\.jp\/public\/jobs\/\d+/,
    /^https:\/\/www\.lancers\.jp\/work\/detail\/\d+/,
    /^https:\/\/coconala\.com\/requests\/\d+/,
    /^https:\/\/coconala\.com\/services\/\d+/,
  ];
  if (!url || !validPatterns.some((p) => p.test(url))) return null;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(url, {
      headers: FETCH_HEADERS,
      signal: controller.signal,
      redirect: "follow",
    });
    clearTimeout(timeout);

    if (!res.ok) return null;

    const html = await res.text();
    if (isExpiredOrInvalid(html)) return null;

    const title = extractTitle(html);
    if (!title || title.includes("閲覧制限")) return null;

    const platform = detectPlatform(url);

    let platformInfo: Partial<ScrapedJob> = {};
    if (platform === "クラウドワークス") {
      platformInfo = extractCrowdWorksInfo(html);
    } else if (platform === "ランサーズ") {
      platformInfo = extractLancersInfo(html);
    } else if (platform === "ココナラ") {
      platformInfo = extractCoconalaInfo(html);
    }

    return {
      url,
      title,
      platform,
      price: platformInfo.price || "",
      description: platformInfo.description || "",
      requirements: platformInfo.requirements || "",
      clientInfo: platformInfo.clientInfo || "",
    };
  } catch {
    return null;
  }
}

async function scrapeLancersSearch(keywords: string[]): Promise<string[]> {
  const urls: string[] = [];
  const searchQueries = [
    ...keywords.slice(0, 3).map((kw) => kw),
    ...keywords.slice(0, 2).map((kw) => `${kw} 初心者`),
  ];
  const seen = new Set<string>();

  for (const query of searchQueries) {
    if (urls.length >= 30) break;
    try {
      const searchUrl = `https://www.lancers.jp/work/search?keyword=${encodeURIComponent(query)}&sort=new`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(searchUrl, {
        headers: FETCH_HEADERS,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const html = await res.text();
        const matches = html.match(/\/work\/detail\/\d+/g) || [];
        for (const m of matches) {
          if (seen.has(m)) continue;
          seen.add(m);
          urls.push(`https://www.lancers.jp${m}`);
        }
      }
    } catch { /* ignore */ }
  }

  return urls;
}

async function scrapeCoconalaSearch(keywords: string[]): Promise<string[]> {
  const urls: string[] = [];

  for (const keyword of keywords.slice(0, 2)) {
    try {
      const searchUrl = `https://coconala.com/requests?keyword=${encodeURIComponent(keyword)}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(searchUrl, {
        headers: FETCH_HEADERS,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const html = await res.text();
        const matches = html.match(/\/requests\/\d+/g) || [];
        const seen = new Set<string>();
        for (const m of matches) {
          if (seen.has(m)) continue;
          seen.add(m);
          const full = `https://coconala.com${m}`;
          if (!urls.includes(full)) urls.push(full);
        }
      }
    } catch { /* ignore */ }
  }

  return urls;
}

function extractUrlsFromResponse(text: string): string[] {
  const urlPattern =
    /https:\/\/(?:crowdworks\.jp\/public\/jobs\/\d+|www\.lancers\.jp\/work\/detail\/\d+|coconala\.com\/(?:requests|services)\/\d+)/g;
  return [...new Set(text.match(urlPattern) || [])];
}

function parseUrlData(data: unknown, rawText: string): string[] {
  let urls: string[] = [];

  if (Array.isArray(data)) {
    urls = data.filter((u) => typeof u === "string");
  } else if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    const possibleKeys = ["urls", "url_list", "results", "job_urls", "links"];
    for (const key of possibleKeys) {
      if (Array.isArray(obj[key])) {
        urls = (obj[key] as unknown[]).filter((u) => typeof u === "string") as string[];
        break;
      }
    }
  }

  if (urls.length === 0) {
    urls = extractUrlsFromResponse(rawText);
  }

  return urls.filter(
    (u) =>
      u.startsWith("https://") &&
      !u.includes("search?") &&
      !u.includes("keyword=") &&
      !u.includes("q=")
  );
}

function simplifySkill(skill: string): string {
  return skill
    .replace(/（[^）]*）/g, "")
    .replace(/\([^)]*\)/g, "")
    .trim();
}

export async function POST(req: NextRequest) {
  try {
    const profile: UserProfile = await req.json();

    const skills = profile.skills;
    const mainSkill = simplifySkill(skills[0] || "在宅ワーク");
    const searchKeywords = getSearchKeywords(skills);
    console.log(`Search keywords: ${searchKeywords.join(", ")}`);

    const uniqueUrls: string[] = [];
    const addUrls = (newUrls: string[]) => {
      for (const u of newUrls) {
        if (!uniqueUrls.includes(u)) uniqueUrls.push(u);
      }
    };

    // STEP 1a: ランサーズ・ココナラを直接スクレイピング（メイン手段）
    console.log("STEP 1a: Scraping Lancers & Coconala search pages...");
    const [lancersUrls, coconalaUrls] = await Promise.all([
      scrapeLancersSearch(searchKeywords),
      scrapeCoconalaSearch(searchKeywords),
    ]);
    console.log(`  Lancers: ${lancersUrls.length} URLs`);
    console.log(`  Coconala: ${coconalaUrls.length} URLs`);

    const maxLancers = Math.min(lancersUrls.length, 15);
    const maxCoconala = Math.min(coconalaUrls.length, 10);
    let li = 0, ci = 0;
    while (li < maxLancers || ci < maxCoconala) {
      if (li < maxLancers) addUrls([lancersUrls[li++]]);
      if (li < maxLancers) addUrls([lancersUrls[li++]]);
      if (ci < maxCoconala) addUrls([coconalaUrls[ci++]]);
    }

    // STEP 1b: AI検索（CrowdWorks中心の補助検索、直接スクレイピングできないため）
    if (uniqueUrls.length < 20) {
      console.log("STEP 1b: AI searching for CrowdWorks URLs...");
      try {
        const searchPrompt = `Google検索を使って、クラウドワークスで今募集中の「${mainSkill}」関連の初心者歓迎の案件ページURLを10件以上探してください。
検索クエリ例:
site:crowdworks.jp/public/jobs ${mainSkill} 初心者
site:crowdworks.jp/public/jobs ${searchKeywords[1] || mainSkill}

URLの形式は https://crowdworks.jp/public/jobs/数字 のみです。
検索結果URLやカテゴリページのURLは絶対に含めないでください。

JSON形式で出力: {"urls":["URL1","URL2",...]}`;

        const searchResult = await generateWithSearch(searchPrompt);
        console.log(`  AI response length: ${searchResult.length} chars`);

        let parsed: string[] = [];
        try {
          const data = extractJSON(searchResult);
          parsed = parseUrlData(data, searchResult);
        } catch {
          parsed = extractUrlsFromResponse(searchResult);
        }

        const cwUrls = parsed.filter((u) => u.includes("crowdworks.jp"));
        console.log(`  Extracted ${cwUrls.length} CrowdWorks URLs from AI`);
        addUrls(cwUrls.slice(0, 15));
      } catch (err) {
        console.log(`  AI search failed (non-critical): ${err instanceof Error ? err.message : "unknown"}`);
      }
    }

    console.log(`STEP 1 done: ${uniqueUrls.length} total unique URLs`);

    if (uniqueUrls.length === 0) {
      console.error("No URLs found after all attempts");
      return NextResponse.json({
        jobs: [],
        searchSummary:
          "案件URLが取得できませんでした。時間をおいて再度お試しください。",
        tips: [
          `クラウドワークス (https://crowdworks.jp) で「${mainSkill} 初心者」と検索してみてください`,
          "ランサーズ (https://www.lancers.jp) でも同様に検索できます",
          "スキルの選択を変えると異なる案件が見つかることがあります",
        ],
      });
    }

    // STEP 2: 各URLにアクセスして実際の案件情報を取得
    const urlsToScrape = uniqueUrls.slice(0, 25);
    console.log(`STEP 2: Scraping ${urlsToScrape.length} job pages...`);

    const BATCH_SIZE = 5;
    const allResults: (ScrapedJob | null)[] = [];
    for (let i = 0; i < urlsToScrape.length; i += BATCH_SIZE) {
      const batch = urlsToScrape.slice(i, i + BATCH_SIZE);
      const batchResults = await Promise.all(
        batch.map(async (url) => {
          const result = await fetchAndScrape(url);
          console.log(
            `  ${result ? "OK" : "NG"}: ${url}${result ? ` → ${result.title.slice(0, 40)}...` : ""}`
          );
          return result;
        })
      );
      allResults.push(...batchResults);

      const validSoFar = allResults.filter((r) => r !== null).length;
      if (validSoFar >= 10) break;
    }

    const scrapedJobs = allResults.filter(
      (r): r is ScrapedJob => r !== null
    );
    console.log(`STEP 2 done: ${scrapedJobs.length} valid jobs scraped`);

    if (scrapedJobs.length === 0) {
      return NextResponse.json({
        jobs: [],
        searchSummary:
          "有効な案件ページが見つかりませんでした。検索条件を変えて再度お試しください。",
        tips: [
          "スキル選択を変えてみると、違う案件が見つかることがあります",
          "時間をおいて再度リサーチすると、新しい案件が見つかることがあります",
        ],
      });
    }

    // STEP 3: 実際の案件情報をAIに渡して評価をつける
    console.log("STEP 3: Evaluating scraped jobs with AI...");

    type Evaluation = {
      index: number;
      priceEvaluation: string;
      jobType: string;
      beginnerRating: number;
      comment: string;
      isSuspicious: boolean;
    };

    let evaluations: Evaluation[] = [];
    let searchSummary = `${mainSkill}関連の案件が${scrapedJobs.length}件見つかりました。`;
    let tips = [
      "まずは実績作りを意識しましょう",
      "応募文では誠実さとやる気をアピールしてください",
      "複数のサイトに登録して毎日チェックする習慣をつけましょう",
    ];

    try {
      const jobSummaries = scrapedJobs
        .map(
          (j, i) =>
            `[${i + 1}] ${j.title}\n  URL: ${j.url}\n  プラットフォーム: ${j.platform}\n  報酬: ${j.price || "不明"}\n  内容: ${j.description.slice(0, 200) || "不明"}\n  条件: ${j.requirements || "不明"}\n  クライアント: ${j.clientInfo || "不明"}`
        )
        .join("\n\n");

      const evalPrompt = `あなたは在宅ワーク初心者のコーチです。
以下は実際に${TODAY}時点で募集中の案件です。
ユーザーのスキルと照らし合わせて、各案件を初心者目線で評価してください。

【ユーザー情報】
- スキル: ${profile.skills.join("、")}
- 経験: ${profile.experience || "在宅ワーク未経験"}
- 目標月収: ${profile.desiredIncome}

${REPORT_CONTEXT}

${SUSPICIOUS_JOB_CRITERIA}

【案件一覧（実際のページから取得した情報）】
${jobSummaries}

【評価ルール】
- 怪しい案件の判定基準に該当するものはisSuspicious: trueにすること
- テスト案件で1,000円など極端に安いものは要注意とすること
- 初心者が安心して応募できる案件を高評価にすること
- テキスト内に**や*のマークダウン記号は使わないこと
- ユーザーのスキルと明らかに合わない案件（例：プログラミング・コーディング・API開発・システム開発など、ユーザーが持っていない専門技術を必要とする案件）はbeginnerRatingを1にすること
- スキル適合度が最も重要な評価基準である。ユーザーの持つスキルで対応できない案件は、たとえ報酬が良くても低評価にすること

以下のJSON形式で出力（JSONのみ）:
{
  "evaluations": [
    {
      "index": 1,
      "priceEvaluation": "適正/安め/高め/要注意",
      "jobType": "業務タイプ（例: Instagram運用、データ入力）",
      "beginnerRating": 初心者おすすめ度1〜5,
      "comment": "コーチからの一言（例: 初めての案件にぴったり！）",
      "isSuspicious": false
    }
  ],
  "searchSummary": "検索結果のまとめ（2〜3行）",
  "tips": ["案件選びのアドバイス1", "アドバイス2", "アドバイス3"]
}`;

      const evalResult = await generateText(evalPrompt);
      const evalData = extractJSON(evalResult) as {
        evaluations: Evaluation[];
        searchSummary: string;
        tips: string[];
      };
      evaluations = evalData.evaluations || [];
      if (evalData.searchSummary) searchSummary = evalData.searchSummary;
      if (evalData.tips?.length) tips = evalData.tips;
      console.log("STEP 3 done: Evaluation complete");
    } catch (evalErr) {
      console.error("STEP 3 evaluation failed (using defaults):", evalErr);
    }

    type PriceEval = "適正" | "安め" | "高め" | "要注意";
    const validPriceEvals: PriceEval[] = ["適正", "安め", "高め", "要注意"];

    const jobs: JobListing[] = scrapedJobs.map((scraped, i) => {
      const evaluation = evaluations.find((e) => e.index === i + 1) || {
        priceEvaluation: "適正",
        jobType: "",
        beginnerRating: 3,
        comment: "案件の詳細はページをご確認ください",
        isSuspicious: false,
      };

      return {
        id: String(i + 1),
        title: scraped.title,
        platform: scraped.platform,
        url: scraped.url,
        price: scraped.price || "詳細はページを確認",
        priceEvaluation: evaluation.isSuspicious
          ? "要注意"
          : (validPriceEvals.includes(evaluation.priceEvaluation as PriceEval)
              ? (evaluation.priceEvaluation as PriceEval)
              : "適正"),
        jobType: evaluation.jobType,
        description: scraped.description || "詳細は案件ページをご確認ください",
        beginnerRating: evaluation.isSuspicious ? 1 : evaluation.beginnerRating,
        comment: evaluation.isSuspicious
          ? "この案件は注意が必要です。コーチに相談してください"
          : evaluation.comment,
        requirements: scraped.requirements,
        clientInfo: scraped.clientInfo,
      };
    });

    const MIN_RATING = 3;
    const filteredJobs = jobs.filter((job) => job.beginnerRating >= MIN_RATING);
    const removedCount = jobs.length - filteredJobs.length;

    if (removedCount > 0) {
      console.log(`Filtered out ${removedCount} jobs with rating < ${MIN_RATING}`);
    }

    const finalJobs = filteredJobs.map((job, i) => ({
      ...job,
      id: String(i + 1),
    }));

    console.log(`Final result: ${finalJobs.length} jobs (${removedCount} removed due to low skill match)`);

    if (finalJobs.length === 0 && jobs.length > 0) {
      searchSummary = `${mainSkill}関連の案件を${jobs.length}件見つけましたが、いずれもスキルとの適合度が低いため除外しました。スキル選択を変えて再検索してみてください。`;
    }

    return NextResponse.json({ jobs: finalJobs, searchSummary, tips });
  } catch (error) {
    console.error("Job research error:", error);
    return NextResponse.json(
      { error: "案件リサーチに失敗しました。もう一度お試しください。" },
      { status: 500 }
    );
  }
}
