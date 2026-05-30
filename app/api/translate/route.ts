import { NextResponse } from "next/server";

type Language = {
  code: string;
  label: string;
};

type TranslateRequest = {
  sourceText?: string;
  sourceLanguage?: string;
  targetLanguage?: string;
  intermediaries?: string[];
};

type TranslationStep = {
  fromCode: string;
  toCode: string;
  fromLabel: string;
  toLabel: string;
  text: string;
};

type DeepLTranslationResponse = {
  translations: Array<{
    detected_source_language: string;
    text: string;
  }>;
};

const languages: Language[] = [
  { code: "ja", label: "日本語" },
  { code: "en", label: "英語" },
  { code: "fr", label: "フランス語" },
  { code: "de", label: "ドイツ語" },
  { code: "es", label: "スペイン語" },
  { code: "it", label: "イタリア語" },
  { code: "ko", label: "韓国語" },
  { code: "zh", label: "中国語" },
  { code: "pt", label: "ポルトガル語" },
  { code: "nl", label: "オランダ語" },
  { code: "sv", label: "スウェーデン語" },
  { code: "pl", label: "ポーランド語" },
];

const languageMap = new Map(
  languages.map((language) => [language.code, language]),
);

const deeplLanguageMap: Record<string, string> = {
  ja: "JA",
  en: "EN",
  fr: "FR",
  de: "DE",
  es: "ES",
  it: "IT",
  ko: "KO",
  zh: "ZH",
  pt: "PT-PT",
  nl: "NL",
  sv: "SV",
  pl: "PL",
};

function getLabel(code: string) {
  return languageMap.get(code)?.label ?? code.toUpperCase();
}

function getDeepLCode(code: string) {
  return deeplLanguageMap[code] ?? code.toUpperCase();
}

function getDeepLBaseUrl(apiKey: string) {
  const override = process.env.DEEPL_API_BASE_URL;

  if (override) {
    return override.replace(/\/$/u, "");
  }

  return apiKey.endsWith(":fx")
    ? "https://api-free.deepl.com"
    : "https://api.deepl.com";
}

async function translateViaDeepL(
  text: string,
  fromCode: string,
  toCode: string,
  apiKey: string,
) {
  const response = await fetch(`${getDeepLBaseUrl(apiKey)}/v2/translate`, {
    method: "POST",
    headers: {
      Authorization: `DeepL-Auth-Key ${apiKey}`,
      "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
    },
    body: new URLSearchParams({
      text,
      source_lang: getDeepLCode(fromCode),
      target_lang: getDeepLCode(toCode),
      preserve_formatting: "1",
      split_sentences: "1",
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(
      details || `DeepL への翻訳に失敗しました (${response.status})`,
    );
  }

  const data = (await response.json()) as DeepLTranslationResponse;
  const translatedText = data.translations[0]?.text;

  if (!translatedText) {
    throw new Error("DeepL の応答から翻訳結果を取得できませんでした");
  }

  return translatedText;
}

export async function POST(request: Request) {
  const body = (await request.json()) as TranslateRequest;
  const sourceText = body.sourceText?.trim() ?? "";
  const sourceLanguage = body.sourceLanguage ?? "ja";
  const targetLanguage = body.targetLanguage ?? "ja";
  const intermediaries = Array.isArray(body.intermediaries)
    ? body.intermediaries.filter((code) => typeof code === "string")
    : [];

  if (!sourceText) {
    return NextResponse.json(
      { message: "翻訳したいテキストが空です" },
      { status: 400 },
    );
  }

  const apiKey = process.env.DEEPL_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      {
        message:
          "DEEPL_API_KEY が設定されていません。DeepL API のキーを .env.local に設定してください。",
      },
      { status: 500 },
    );
  }

  const sanitizedIntermediaries = intermediaries
    .filter((code) => code !== sourceLanguage && code !== targetLanguage)
    .slice(0, 10);

  if (
    sanitizedIntermediaries.length === 0 &&
    sourceLanguage === targetLanguage
  ) {
    return NextResponse.json({
      finalText: sourceText,
      routeSummary: [sourceLanguage].map(getLabel).join(" → "),
      steps: [],
    });
  }

  const chain = [sourceLanguage, ...sanitizedIntermediaries, targetLanguage];
  const steps: TranslationStep[] = [];
  let currentText = sourceText;

  for (let index = 0; index < chain.length - 1; index += 1) {
    const fromCode = chain[index];
    const toCode = chain[index + 1];
    currentText = await translateViaDeepL(
      currentText,
      fromCode,
      toCode,
      apiKey,
    );

    steps.push({
      fromCode,
      toCode,
      fromLabel: getLabel(fromCode),
      toLabel: getLabel(toCode),
      text: currentText,
    });
  }

  return NextResponse.json({
    finalText: currentText,
    routeSummary: chain.map(getLabel).join(" → "),
    steps,
  });
}
