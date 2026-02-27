import { NextResponse } from "next/server";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  ImageRun,
} from "docx";
import type { ApplySupport, JobListing } from "@/lib/reportData";

interface ExportRequest {
  job: JobListing;
  support: ApplySupport;
  userName: string;
  /** リサーチで出てきた案件一覧（案件名・リンクのみでドキュメントに記載） */
  allJobs?: { title: string; url: string }[];
}

function createGradientLine(): Buffer {
  const width = 800;
  const height = 6;
  const pixels: number[] = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = x / (width - 1);
      let r: number, g: number, b: number;
      if (t < 0.5) {
        const p = t * 2;
        r = Math.round(216 + (252 - 216) * p);
        g = Math.round(83 + (224 - 83) * p);
        b = Math.round(47 + (115 - 47) * p);
      } else {
        const p = (t - 0.5) * 2;
        r = Math.round(252 + (174 - 252) * p);
        g = Math.round(224 + (213 - 224) * p);
        b = Math.round(115 + (225 - 115) * p);
      }
      pixels.push(r, g, b, 255);
    }
  }

  const rawData = Buffer.from(pixels);
  const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  function crc32(buf: Buffer): number {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c ^= buf[i];
      for (let j = 0; j < 8; j++) {
        c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
      }
    }
    return c ^ 0xffffffff;
  }

  function pngChunk(type: string, data: Buffer): Buffer {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const typeB = Buffer.from(type);
    const crcInput = Buffer.concat([typeB, data]);
    const crcB = Buffer.alloc(4);
    crcB.writeUInt32BE(crc32(crcInput) >>> 0);
    return Buffer.concat([len, typeB, data, crcB]);
  }

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // RGBA
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;

  const scanlines: Buffer[] = [];
  for (let y = 0; y < height; y++) {
    const filter = Buffer.from([0]);
    const row = rawData.subarray(y * width * 4, (y + 1) * width * 4);
    scanlines.push(Buffer.concat([filter, row]));
  }
  const rawScanlines = Buffer.concat(scanlines);

  const { deflateSync } = require("zlib");
  const compressed = deflateSync(rawScanlines);

  const iend = pngChunk("IEND", Buffer.alloc(0));

  return Buffer.concat([
    pngSignature,
    pngChunk("IHDR", ihdrData),
    pngChunk("IDAT", compressed),
    iend,
  ]);
}

function stripBold(text: string): string {
  return text.replace(/\*\*/g, "").replace(/\*/g, "");
}

function thinDivider() {
  return new Paragraph({
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 1, color: "DDDDDD" },
    },
    spacing: { after: 200, before: 200 },
  });
}

function sectionHeading(text: string) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 360, after: 120 },
    children: [
      new TextRun({
        text: stripBold(text),
        font: "Yu Gothic",
        color: "d8532f",
        size: 24,
      }),
    ],
  });
}

function subHeading(text: string) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 240, after: 80 },
    children: [
      new TextRun({
        text: stripBold(text),
        font: "Yu Gothic",
        color: "4e78b4",
        size: 21,
      }),
    ],
  });
}

function body(text: string, opts?: { color?: string; indent?: boolean }) {
  return new Paragraph({
    spacing: { after: 60 },
    indent: opts?.indent ? { left: 360 } : undefined,
    children: [
      new TextRun({
        text: stripBold(text),
        font: "Yu Gothic",
        size: 20,
        color: opts?.color || "202020",
      }),
    ],
  });
}

function labelValue(label: string, value: string) {
  return new Paragraph({
    spacing: { after: 60 },
    indent: { left: 360 },
    children: [
      new TextRun({ text: `${label}：`, font: "Yu Gothic", size: 20, color: "646563" }),
      new TextRun({ text: stripBold(value), font: "Yu Gothic", size: 20, color: "202020" }),
    ],
  });
}

function bullet(text: string) {
  return new Paragraph({
    spacing: { after: 60 },
    indent: { left: 360 },
    children: [
      new TextRun({
        text: `・${stripBold(text)}`,
        font: "Yu Gothic",
        size: 20,
        color: "202020",
      }),
    ],
  });
}

function checkbox(text: string) {
  return new Paragraph({
    spacing: { after: 60 },
    indent: { left: 360 },
    children: [
      new TextRun({
        text: `□ ${stripBold(text)}`,
        font: "Yu Gothic",
        size: 20,
        color: "202020",
      }),
    ],
  });
}

export async function POST(request: Request) {
  try {
    const { job, support, userName, allJobs = [] }: ExportRequest = await request.json();
    const gradientPng = createGradientLine();

    const doc = new Document({
      styles: {
        default: {
          document: {
            run: { font: "Yu Gothic", size: 20 },
          },
        },
      },
      sections: [
        {
          properties: {},
          children: [
            // Gradient line at top
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 300 },
              children: [
                new ImageRun({
                  data: gradientPng,
                  transformation: { width: 600, height: 4 },
                  type: "png",
                }),
              ],
            }),

            // Title
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 80 },
              children: [
                new TextRun({
                  text: "お仕事獲得サポート資料",
                  font: "Yu Gothic",
                  size: 32,
                  color: "d8532f",
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 40 },
              children: [
                new TextRun({
                  text: `${userName}さん ｜ ${new Date().toLocaleDateString("ja-JP")}`,
                  font: "Yu Gothic",
                  size: 20,
                  color: "646563",
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 200 },
              children: [
                new TextRun({
                  text: "リモラボ",
                  font: "Yu Gothic",
                  size: 18,
                  color: "999999",
                }),
              ],
            }),

            thinDivider(),

            // Research results list (all jobs from search)
            ...(allJobs.length > 0
              ? [
                  sectionHeading("リサーチで出てきた案件一覧"),
                  body("案件名とリンクです。気になる案件はリンクから詳細を確認できます。", { color: "646563" }),
                  body(""),
                  ...allJobs.flatMap((j, i) => [
                    new Paragraph({
                      spacing: { after: 80 },
                      indent: { left: 360 },
                      children: [
                        new TextRun({
                          text: `${i + 1}. ${stripBold(j.title)}`,
                          font: "Yu Gothic",
                          size: 20,
                          color: "202020",
                        }),
                      ],
                    }),
                    ...(j.url
                      ? [
                          new Paragraph({
                            spacing: { after: 60 },
                            indent: { left: 720 },
                            children: [
                              new TextRun({
                                text: j.url,
                                font: "Yu Gothic",
                                size: 18,
                                color: "4e78b4",
                                underline: { type: "single" },
                              }),
                            ],
                          }),
                        ]
                      : []),
                  ]),
                  thinDivider(),
                ]
              : []),

            // Job Info (selected job)
            sectionHeading("応募する案件"),
            body(""),
            labelValue("案件名", job.title),
            labelValue("プラットフォーム", job.platform),
            labelValue("業務種別", job.jobType),
            labelValue("報酬", job.price),
            ...(job.url ? [labelValue("URL", job.url)] : []),
            ...(job.requirements ? [labelValue("条件", job.requirements)] : []),
            body(""),
            body(stripBold(job.description), { indent: true }),

            thinDivider(),

            // Motivation Points
            sectionHeading("この案件に応募する理由"),
            ...support.motivationPoints.map((p) => bullet(p)),

            thinDivider(),

            // Application Message
            sectionHeading("応募メッセージ"),
            body("以下のメッセージをコピーしてご活用ください。", { color: "646563" }),
            body(""),
            ...support.applicationMessage.split("\n").map((line) =>
              body(line, { indent: true })
            ),

            thinDivider(),

            // Profile Advice
            sectionHeading("プロフィールで強調するポイント"),
            ...support.profileAdvice.map((item) => bullet(item)),

            thinDivider(),

            // Chat Tips
            sectionHeading("チャットのコツ"),

            subHeading("応募時に送るチャット"),
            ...support.chatTips.messageOnApply.split("\n").map((line) =>
              body(line, { indent: true })
            ),

            subHeading("案件に関して質問がある時のチャット"),
            ...support.chatTips.messageOnQuestion.split("\n").map((line) =>
              body(line, { indent: true })
            ),

            subHeading("面談直後に送るチャット"),
            ...support.chatTips.messageAfterInterview.split("\n").map((line) =>
              body(line, { indent: true })
            ),

            subHeading("採用決まった時に送るチャット"),
            ...support.chatTips.messageOnHired.split("\n").map((line) =>
              body(line, { indent: true })
            ),

            subHeading("返信のコツ"),
            ...support.chatTips.replyTips.map((tip) => bullet(tip)),

            subHeading("NG例（やってはいけないこと）"),
            ...support.chatTips.ngExamples.map((ng) =>
              new Paragraph({
                spacing: { after: 60 },
                indent: { left: 360 },
                children: [
                  new TextRun({
                    text: `× ${stripBold(ng)}`,
                    font: "Yu Gothic",
                    size: 20,
                    color: "CC0000",
                  }),
                ],
              })
            ),

            thinDivider(),

            // Interview Prep
            sectionHeading("面談準備"),

            subHeading("想定される質問と回答例"),
            ...support.interviewPrep.commonQuestions.flatMap((qa) => [
              new Paragraph({
                spacing: { after: 40 },
                indent: { left: 360 },
                children: [
                  new TextRun({ text: "Q：", font: "Yu Gothic", size: 20, color: "4e78b4" }),
                  new TextRun({ text: stripBold(qa.question), font: "Yu Gothic", size: 20, color: "202020" }),
                ],
              }),
              new Paragraph({
                spacing: { after: 120 },
                indent: { left: 360 },
                children: [
                  new TextRun({ text: "A：", font: "Yu Gothic", size: 20, color: "d8532f" }),
                  new TextRun({ text: stripBold(qa.answer), font: "Yu Gothic", size: 20, color: "202020" }),
                ],
              }),
            ]),

            subHeading("当日の環境チェック"),
            ...support.interviewPrep.environmentCheck.map((item) => checkbox(item)),

            subHeading("報酬交渉のポイント"),
            ...support.interviewPrep.negotiationTips.map((tip) => bullet(tip)),

            thinDivider(),

            // Final Checklist
            sectionHeading("応募までのチェックリスト"),
            ...support.finalChecklist.map((item, i) =>
              new Paragraph({
                spacing: { after: 80 },
                indent: { left: 360 },
                children: [
                  new TextRun({
                    text: `□ STEP ${i + 1}：${stripBold(item)}`,
                    font: "Yu Gothic",
                    size: 20,
                    color: "202020",
                  }),
                ],
              })
            ),

            thinDivider(),

            // Gradient line at bottom
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 200, after: 100 },
              children: [
                new ImageRun({
                  data: gradientPng,
                  transformation: { width: 600, height: 4 },
                  type: "png",
                }),
              ],
            }),

            // Footer
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 100 },
              children: [
                new TextRun({
                  text: "リモラボ  お仕事獲得サポートツール",
                  font: "Yu Gothic",
                  size: 16,
                  color: "999999",
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: "https://remolabo.co.jp/service/school/",
                  font: "Yu Gothic",
                  size: 16,
                  color: "999999",
                }),
              ],
            }),
          ],
        },
      ],
    });

    const buffer = await Packer.toBuffer(doc);
    const uint8 = new Uint8Array(buffer);

    return new NextResponse(uint8, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(
          `お仕事獲得サポート_${userName}_${new Date().toISOString().slice(0, 10)}.docx`
        )}"`,
      },
    });
  } catch (error) {
    console.error("Document export error:", error);
    return NextResponse.json(
      { error: "ドキュメント生成に失敗しました" },
      { status: 500 }
    );
  }
}
