export interface JobSiteLink {
  name: string;
  url: string;
  description: string;
  color: string;
}

const SKILL_TO_KEYWORDS: Record<string, string[]> = {
  "SNS運用": ["SNS運用", "Instagram運用", "SNSマーケティング", "SNS投稿"],
  "デザイン": ["デザイン", "バナー作成", "画像制作", "Webデザイン"],
  "動画編集": ["動画編集", "YouTube編集", "ショート動画", "動画制作"],
  "ライティング": ["ライティング", "記事作成", "ブログ", "SEOライティング"],
  "オンライン秘書": ["オンライン秘書", "事務代行", "秘書", "アシスタント"],
  "事務・データ入力": ["データ入力", "事務", "リサーチ", "エクセル作業"],
  "Webサイト制作": ["WordPress", "HP制作", "Web制作", "コーディング"],
  "マーケティング": ["マーケティング", "広告運用", "リスティング", "分析"],
};

export function getSearchKeywords(skills: string[]): string[] {
  const keywords = new Set<string>();
  for (const skill of skills) {
    const related = SKILL_TO_KEYWORDS[skill];
    if (related) {
      related.forEach((kw) => keywords.add(kw));
    }
  }
  if (keywords.size === 0) {
    keywords.add("在宅ワーク");
    keywords.add("初心者歓迎");
  }
  return Array.from(keywords);
}

export function generateSiteLinks(skills: string[]): JobSiteLink[] {
  const keywords = getSearchKeywords(skills);
  const query = encodeURIComponent(keywords.slice(0, 3).join(" "));

  return [
    {
      name: "CrowdWorks",
      url: `https://crowdworks.jp/public/jobs/search?keep_search_criteria=true&order=score&hide_expired=true&search%5Bkeywords%5D=${query}`,
      description:
        "国内最大級のクラウドソーシング。初心者向け案件が豊富で、タスク形式から始められる。",
      color: "#F5A623",
    },
    {
      name: "Lancers",
      url: `https://www.lancers.jp/work/search?keyword=${query}&sort=best&open=1`,
      description:
        "幅広いジャンルの案件が揃う。プロフィール充実度で検索上位に表示されやすい。",
      color: "#00A4E4",
    },
    {
      name: "ココナラ",
      url: `https://coconala.com/search?keyword=${query}`,
      description:
        "自分のスキルを出品する形式。得意を活かしてサービスを作れる。",
      color: "#50BFC5",
    },
    {
      name: "ママワークス",
      url: "https://mamaworks.jp/",
      description:
        "主婦・ママ向け在宅ワーク専門。時短・扶養内OKの案件が多数。",
      color: "#E91E8C",
    },
    {
      name: "シュフティ",
      url: `https://app.shufti.jp/jobs/search?keyword=${query}`,
      description:
        "主婦向けの在宅ワークサイト。データ入力や簡単作業から始められる。",
      color: "#FF6B6B",
    },
  ];
}
