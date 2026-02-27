import { NextRequest, NextResponse } from "next/server";
import { generateWithSearch, generateText, extractJSON } from "@/lib/gemini";
import type { UserProfile } from "@/lib/gemini";
import { REPORT_CONTEXT, SUSPICIOUS_JOB_CRITERIA } from "@/lib/reportData";
import type { JobListing } from "@/lib/reportData";
import { generateSiteLinks } from "@/lib/jobSites";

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

/** スクレイピング不可（botブロック等）の場合、リンクのみの案件として表示するためのスタブ */
function createStubJob(url: string): ScrapedJob {
  const platform = detectPlatform(url);
  const idMatch = url.match(/\/(\d+)\/?$/);
  const shortId = idMatch ? idMatch[1] : "";
  return {
    url,
    title: `${platform}の案件${shortId ? ` (ID:${shortId})` : ""}`,
    platform,
    price: "詳細はリンク先でご確認ください",
    description: "サーバーからページを取得できないため、内容は表示できません。下のリンクから直接サイトでご確認ください。",
    requirements: "",
    clientInfo: "",
  };
}

function isCrowdWorksOrLancers(url: string): boolean {
  return url.includes("crowdworks.jp") || url.includes("lancers.jp");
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
  const normalized = normalizeJobUrl(url);
  const validPatterns = [
    /^https:\/\/crowdworks\.jp\/public\/jobs\/\d+/,
    /^https:\/\/(?:www\.)?lancers\.jp\/work\/detail\/\d+/,
    /^https:\/\/coconala\.com\/requests\/\d+/,
    /^https:\/\/coconala\.com\/services\/\d+/,
  ];
  if (!normalized || !validPatterns.some((p) => p.test(normalized))) return null;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(normalized, {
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

    const platform = detectPlatform(normalized);

    let platformInfo: Partial<ScrapedJob> = {};
    if (platform === "クラウドワークス") {
      platformInfo = extractCrowdWorksInfo(html);
    } else if (platform === "ランサーズ") {
      platformInfo = extractLancersInfo(html);
    } else if (platform === "ココナラ") {
      platformInfo = extractCoconalaInfo(html);
    }

    return {
      url: normalized,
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

async function scrapeCrowdWorksSearch(keywords: string[]): Promise<string[]> {
  const urls: string[] = [];
  const searchQueries = [
    ...keywords.slice(0, 3),
    ...keywords.slice(0, 2).map((kw) => `${kw} 初心者`),
  ];
  const seen = new Set<string>();

  for (const query of searchQueries) {
    if (urls.length >= 30) break;
    try {
      const searchUrl = `https://crowdworks.jp/public/jobs/search?keep_search_criteria=true&order=new&hide_expired=true&search%5Bkeywords%5D=${encodeURIComponent(query)}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(searchUrl, {
        headers: FETCH_HEADERS,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const html = await res.text();
        const matches = html.match(/\/public\/jobs\/\d+/g) || [];
        for (const m of matches) {
          if (seen.has(m)) continue;
          seen.add(m);
          urls.push(`https://crowdworks.jp${m}`);
        }
      }
    } catch { /* ignore */ }
  }

  return urls;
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

/** 案件URLを正規化（lancers.jp→www付き、末尾スラッシュ除去など） */
function normalizeJobUrl(url: string): string {
  let u = url.trim().split("?")[0].replace(/\/+$/, "");
  if (u.includes("lancers.jp") && !u.includes("www.")) {
    u = u.replace("https://lancers.jp", "https://www.lancers.jp");
  }
  return u;
}

function extractUrlsFromResponse(text: string): string[] {
  const urlPattern =
    /https:\/\/(?:(?:www\.)?lancers\.jp\/work\/detail\/\d+|crowdworks\.jp\/public\/jobs\/\d+|coconala\.com\/(?:requests|services)\/\d+)[^\s"'\)\]>]*/gi;
  const matches = text.match(urlPattern) || [];
  return [...new Set(matches.map((m) => normalizeJobUrl(m)))];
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

  return urls
    .map(normalizeJobUrl)
    .filter(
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

    // STEP 1a: 3サイトの検索ページを直接スクレイピング
    console.log("STEP 1a: Scraping CrowdWorks, Lancers & Coconala search pages...");
    const [crowdWorksUrls, lancersUrls, coconalaUrls] = await Promise.all([
      scrapeCrowdWorksSearch(searchKeywords),
      scrapeLancersSearch(searchKeywords),
      scrapeCoconalaSearch(searchKeywords),
    ]);
    console.log(`  CrowdWorks: ${crowdWorksUrls.length} URLs`);
    console.log(`  Lancers: ${lancersUrls.length} URLs`);
    console.log(`  Coconala: ${coconalaUrls.length} URLs`);

    // STEP 1b: クラウドワークス・ランサーズが取得できなかった場合、AI検索で補完
    const needCW = crowdWorksUrls.length < 3;
    const needLancers = lancersUrls.length < 3;

    async function runAiSearch(prompt: string): Promise<string[]> {
      let searchResult: string;
      try {
        searchResult = await generateWithSearch(prompt);
      } catch {
        console.log("  generateWithSearch failed, trying generateText fallback...");
        try {
          searchResult = await generateText(
            `「${mainSkill}」で募集中の案件URLを5件以上、以下の形式で列挙してください。実在するURL形式の例のみ出力。JSON: {"urls":["https://crowdworks.jp/public/jobs/12345","https://www.lancers.jp/work/detail/12345",...]}`
          );
        } catch (fallbackErr) {
          console.log(`  generateText fallback failed: ${fallbackErr instanceof Error ? fallbackErr.message : "unknown"}`);
          return [];
        }
      }
      let parsed: string[] = [];
      try {
        const data = extractJSON(searchResult);
        parsed = parseUrlData(data, searchResult);
      } catch {
        parsed = extractUrlsFromResponse(searchResult);
      }
      return parsed;
    }

    if (needCW || needLancers) {
      const missingSites: string[] = [];
      if (needCW) missingSites.push("クラウドワークス");
      if (needLancers) missingSites.push("ランサーズ");

      console.log(`STEP 1b: AI search for ${missingSites.join(", ")}...`);
      const searchPrompt = `Google検索で「${mainSkill}」関連の案件ページURLを探し、以下2形式のURLのみをJSONのurls配列で出力してください。検索結果ページ・一覧ページのURLは含めないでください。

形式例:
- https://crowdworks.jp/public/jobs/12622468
- https://www.lancers.jp/work/detail/12345678

必ず {"urls":["URL1","URL2",...]} の形式で出力。`;

      let parsed = await runAiSearch(searchPrompt);
      const aiCW0 = parsed.filter((u) => u.includes("crowdworks.jp"));
      const aiL0 = parsed.filter((u) => u.includes("lancers.jp"));

      if ((needCW && aiCW0.length === 0) || (needLancers && aiL0.length === 0)) {
        console.log("  AI returned 0 CW/Lancers URLs, retrying with simpler prompt...");
        const retryPrompt = `${mainSkill} クラウドワークス ランサーズ 案件URLを5件、{"urls":["https://crowdworks.jp/public/jobs/数字","https://www.lancers.jp/work/detail/数字",...]}形式で出力`;
        parsed = await runAiSearch(retryPrompt);
      }

      const aiCW = parsed.filter((u) => u.includes("crowdworks.jp"));
      const aiLancers = parsed.filter((u) => u.includes("lancers.jp"));
      console.log(`  AI found: CrowdWorks ${aiCW.length}, Lancers ${aiLancers.length}`);

      if (needCW) crowdWorksUrls.push(...aiCW);
      if (needLancers) lancersUrls.push(...aiLancers);
    }

    const maxCW = Math.min(crowdWorksUrls.length, 10);
    const maxLancers = Math.min(lancersUrls.length, 10);
    const maxCoconala = Math.min(coconalaUrls.length, 10);
    let cwi = 0, li = 0, ci = 0;
    while (cwi < maxCW || li < maxLancers || ci < maxCoconala) {
      if (cwi < maxCW) addUrls([crowdWorksUrls[cwi++]]);
      if (li < maxLancers) addUrls([lancersUrls[li++]]);
      if (ci < maxCoconala) addUrls([coconalaUrls[ci++]]);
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
          if (result) {
            console.log(`  OK: ${url} → ${result.title.slice(0, 40)}...`);
            return result;
          }
          if (isCrowdWorksOrLancers(url)) {
            console.log(`  STUB: ${url} (スクレイピング不可のためリンクのみ)`);
            return createStubJob(url);
          }
          console.log(`  NG: ${url}`);
          return null;
        })
      );
      allResults.push(...batchResults);

      const validSoFar = allResults.filter((r) => r !== null).length;
      if (validSoFar >= 15) break;
    }

    const scrapedJobs = allResults.filter(
      (r): r is ScrapedJob => r !== null
    );
    const stubCount = scrapedJobs.filter((j) =>
      j.description.includes("サーバーからページを取得できません")
    ).length;
    console.log(`STEP 2 done: ${scrapedJobs.length} jobs (うちリンクのみ: ${stubCount}件)`);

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

      const experienceLevelLabel = {
        first: "初めての案件応募",
        few: "2〜3件の案件経験あり",
        experienced: "5件以上の案件経験あり",
        "level-up": "単価・スキルアップを目指している",
      }[profile.experienceLevel] || "不明";

      const evalPrompt = `あなたは在宅ワークのコーチです。
以下は実際に${TODAY}時点で募集中の案件です。
ユーザーのスキル・経験レベルと照らし合わせて、各案件を評価してください。

【ユーザー情報】
- 経験レベル: ${experienceLevelLabel}
- 興味のある仕事ジャンル: ${profile.skills.join("、")}
- できること: ${profile.abilities?.join("、") || "未入力"}
- 挑戦したい分野: ${profile.challengeAreas?.join("、") || "未入力"}
- 使えるツール: ${profile.tools?.join("、") || "未入力"}
- 過去の経験ジャンル: ${profile.experienceGenres?.join("、") || "未入力"}
- 経験した業務: ${profile.workTasks?.join("、") || "未入力"}
- 経歴詳細: ${profile.experience || "未入力"}
- パーソナリティ: ${profile.personality?.join("、") || "未入力"}
- 強み: ${profile.strengths?.join("、") || "未入力"}
- 目標月収: ${profile.desiredIncome}

${REPORT_CONTEXT}

${SUSPICIOUS_JOB_CRITERIA}

【案件一覧（実際のページから取得した情報）】
${jobSummaries}

【評価ルール】
- 「サーバーからページを取得できません」とある案件はクラウドワークス・ランサーズのリンクのみ表示。contentは「リンク先で詳細を確認してください」、beginnerRatingは3、priceEvaluationは「適正」にすること
- 怪しい案件の判定基準に該当するものはisSuspicious: trueにすること
- テスト案件で1,000円など極端に安いものは要注意とすること
- テキスト内に**や*のマークダウン記号は使わないこと
- ユーザーのスキル（興味のある仕事ジャンル、できること、使えるツール）と明らかに合わない案件はbeginnerRatingを1にすること
- スキル適合度が最も重要な評価基準である。ユーザーの持つスキルで対応できない案件は、たとえ報酬が良くても低評価にすること
- ユーザーの「経験レベル」に応じた案件選定を行うこと:
  - 初めての案件応募 → 低単価でも実績になる案件、参入障壁の低い案件を高評価に
  - 2〜3件の経験あり → やや難度が上がるが成長につながる案件も推薦
  - 5件以上の経験あり → 中〜高単価の案件、継続案件を積極的に推薦
  - 単価・スキルアップ → 高単価案件、専門性が求められる案件を推薦
- ユーザーの「できること」「過去の経験」に合致する案件は高評価にすること
- ユーザーの「挑戦したい分野」に合致する案件もポジティブに評価すること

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

    const isStubJob = (j: ScrapedJob) =>
      j.description.includes("サーバーからページを取得できません");

    let jobs: JobListing[] = scrapedJobs.map((scraped, i) => {
      const evaluation = evaluations.find((e) => e.index === i + 1) || {
        priceEvaluation: "適正",
        jobType: scraped.platform,
        beginnerRating: 3,
        comment: "案件の詳細はページをご確認ください",
        isSuspicious: false,
      };

      const stub = isStubJob(scraped);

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
        jobType: evaluation.jobType || scraped.platform,
        description: scraped.description || "詳細は案件ページをご確認ください",
        beginnerRating: stub
          ? 3
          : evaluation.isSuspicious
            ? 1
            : evaluation.beginnerRating,
        comment: evaluation.isSuspicious
          ? "この案件は注意が必要です。コーチに相談してください"
          : stub
            ? "リンク先で詳細を確認してください"
            : evaluation.comment,
        requirements: scraped.requirements,
        clientInfo: scraped.clientInfo,
      };
    });

    // 検索リンクフォールバック: CW・ランサーズが0件のとき検索ページへのリンクを追加
    const hasCW = jobs.some((j) => j.platform === "クラウドワークス");
    const hasLancers = jobs.some((j) => j.platform === "ランサーズ");
    if (!hasCW || !hasLancers) {
      const siteLinks = generateSiteLinks(skills);
      const baseId = jobs.length + 1;
      const linkJobs: JobListing[] = [];
      if (!hasCW) {
        const cw = siteLinks.find((s) => s.name === "CrowdWorks");
        if (cw) {
          linkJobs.push({
            id: String(baseId),
            title: `クラウドワークスで「${mainSkill}」を検索`,
            platform: "クラウドワークス",
            url: cw.url,
            price: "-",
            priceEvaluation: "適正",
            jobType: mainSkill,
            description: "こちらから案件を検索できます",
            beginnerRating: 3,
            comment: "リンク先で詳細を確認してください",
            requirements: "",
            clientInfo: "",
          });
        }
      }
      if (!hasLancers) {
        const lancers = siteLinks.find((s) => s.name === "Lancers");
        if (lancers) {
          linkJobs.push({
            id: String(baseId + linkJobs.length),
            title: `ランサーズで「${mainSkill}」を検索`,
            platform: "ランサーズ",
            url: lancers.url,
            price: "-",
            priceEvaluation: "適正",
            jobType: mainSkill,
            description: "こちらから案件を検索できます",
            beginnerRating: 3,
            comment: "リンク先で詳細を確認してください",
            requirements: "",
            clientInfo: "",
          });
        }
      }
      if (linkJobs.length > 0) {
        jobs = [...linkJobs, ...jobs];
        console.log(`STEP 3.5: Added ${linkJobs.length} search link(s) for CW/Lancers`);
      }
    }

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
