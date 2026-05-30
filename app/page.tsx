"use client";

import { useEffect, useMemo, useState } from "react";

type Language = {
  code: string;
  label: string;
  note: string;
};

type TranslationStep = {
  fromCode: string;
  toCode: string;
  fromLabel: string;
  toLabel: string;
  text: string;
};

type TranslationPayload = {
  finalText: string;
  routeSummary: string;
  steps: TranslationStep[];
};

const languages: Language[] = [
  { code: "ja", label: "日本語", note: "戻ると楽しい" },
  { code: "en", label: "英語", note: "中継の定番" },
  { code: "fr", label: "フランス語", note: "気分が少し上品" },
  { code: "de", label: "ドイツ語", note: "硬質で重い" },
  { code: "es", label: "スペイン語", note: "熱量が増す" },
  { code: "it", label: "イタリア語", note: "やや歌う" },
  { code: "ko", label: "韓国語", note: "勢いをつける" },
  { code: "zh", label: "中国語", note: "圧縮感が出る" },
  { code: "pt", label: "ポルトガル語", note: "少し波がある" },
  { code: "nl", label: "オランダ語", note: "妙に落ち着く" },
  { code: "sv", label: "スウェーデン語", note: "北国感" },
  { code: "pl", label: "ポーランド語", note: "ねじれやすい" },
];

const languageMap = new Map(
  languages.map((language) => [language.code, language]),
);

const defaultIntermediaries = ["en", "fr", "de"];

function getLanguageLabel(code: string) {
  return languageMap.get(code)?.label ?? code.toUpperCase();
}

function createEmptyDraft(intermediaries: string[]) {
  return intermediaries.slice(0, 10);
}

export default function Home() {
  const [inputText, setInputText] = useState(
    "今日は世界をちょっとだけ意味不明にしたい。",
  );
  const [sourceLanguage, setSourceLanguage] = useState("ja");
  const [targetLanguage, setTargetLanguage] = useState("ja");
  const [intermediaries, setIntermediaries] = useState(defaultIntermediaries);
  const [draftIntermediaries, setDraftIntermediaries] = useState(
    defaultIntermediaries,
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isStepsModalOpen, setIsStepsModalOpen] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<TranslationPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [requested, setRequested] = useState(false);

  const routeSummary = useMemo(() => {
    const route = [sourceLanguage, ...intermediaries, targetLanguage];
    return route.map(getLanguageLabel).join(" → ");
  }, [intermediaries, sourceLanguage, targetLanguage]);

  const targetLanguageLabel = getLanguageLabel(targetLanguage);

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsModalOpen(false);
        setDraftIntermediaries(createEmptyDraft(intermediaries));
      }
    };

    window.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [intermediaries, isModalOpen]);

  const addIntermediateLanguage = () => {
    if (draftIntermediaries.length >= 10) {
      return;
    }

    setDraftIntermediaries((current) => [...current, "en"]);
  };

  const updateDraftIntermediate = (index: number, nextCode: string) => {
    setDraftIntermediaries((current) =>
      current.map((code, currentIndex) =>
        currentIndex === index ? nextCode : code,
      ),
    );
  };

  const removeDraftIntermediate = (index: number) => {
    setDraftIntermediaries((current) =>
      current.filter((_, currentIndex) => currentIndex !== index),
    );
  };

  const moveDraftIntermediate = (index: number, direction: -1 | 1) => {
    setDraftIntermediaries((current) => {
      const nextIndex = index + direction;

      if (nextIndex < 0 || nextIndex >= current.length) {
        return current;
      }

      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  };

  const openModal = () => {
    setDraftIntermediaries(createEmptyDraft(intermediaries));
    setIsModalOpen(true);
  };

  const saveIntermediaries = () => {
    setIntermediaries(draftIntermediaries.slice(0, 10));
    setIsModalOpen(false);
  };

  const runTranslation = async () => {
    setIsRunning(true);
    setError(null);
    setRequested(true);

    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sourceText: inputText,
          sourceLanguage,
          targetLanguage,
          intermediaries,
        }),
      });

      if (!response.ok) {
        const fallback = await response.text();
        throw new Error(fallback || "翻訳に失敗しました");
      }

      const data = (await response.json()) as TranslationPayload;
      setResult(data);
    } catch (thrownError) {
      setError(
        thrownError instanceof Error
          ? thrownError.message
          : "翻訳に失敗しました",
      );
    } finally {
      setIsRunning(false);
    }
  };

  const canRun = inputText.trim().length > 0 && !isRunning;

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-7xl flex-col gap-6">
        <section className="translate-panel relative overflow-hidden rounded-[32px] px-5 py-6 sm:px-8 sm:py-8">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent opacity-80" />
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/70 px-3 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-[var(--muted)] backdrop-blur dark:bg-white/5">
                Mirage Translate
                <span className="translate-accent">DeepL API</span>
              </div>
              <div className="space-y-3">
                <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
                  言葉を、仲介させて、
                  <span className="translate-accent">わざと</span>壊す。
                </h1>
                <p className="max-w-2xl text-sm leading-7 text-[var(--muted)] sm:text-base">
                  DeepL風のレイアウトで、入力した文章を最大10言語まで中継して翻訳します。
                  日本語へ戻したときにちょっと意味不明になる流れを楽しむネタアプリです。
                </p>
              </div>
            </div>
            <div className="grid gap-3 rounded-[24px] border border-black/10 bg-white/60 p-4 text-sm backdrop-blur dark:bg-white/5 sm:min-w-[260px]">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-[var(--muted)]">
                  翻訳先
                </p>
                <p className="mt-1 text-2xl font-semibold">
                  {targetLanguageLabel}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="rounded-2xl bg-black/5 px-3 py-2 dark:bg-white/5">
                  <p className="text-[var(--muted)]">仲介言語</p>
                  <p className="mt-1 font-semibold">
                    {intermediaries.length} / 10
                  </p>
                </div>
                <div className="rounded-2xl bg-black/5 px-3 py-2 dark:bg-white/5">
                  <p className="text-[var(--muted)]">経路</p>
                  <p className="mt-1 font-semibold">
                    {intermediaries.length + 1} hop
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.75fr)]">
          <form
            className="translate-panel flex flex-col gap-5 rounded-[32px] p-5 sm:p-7"
            onSubmit={(event) => {
              event.preventDefault();
              void runTranslation();
            }}
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-[var(--muted)]">
                  入力
                </p>
                <h2 className="mt-2 text-xl font-semibold">翻訳したい言葉</h2>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <label className="flex items-center gap-2 rounded-full border border-black/10 bg-white/75 px-4 py-2 backdrop-blur dark:bg-white/5">
                  <span className="text-[var(--muted)]">元言語</span>
                  <select
                    className="bg-transparent text-sm font-medium outline-none"
                    value={sourceLanguage}
                    onChange={(event) => setSourceLanguage(event.target.value)}
                  >
                    {languages.map((language) => (
                      <option key={language.code} value={language.code}>
                        {language.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-2 rounded-full border border-black/10 bg-white/75 px-4 py-2 backdrop-blur dark:bg-white/5">
                  <span className="text-[var(--muted)]">翻訳先</span>
                  <select
                    className="bg-transparent text-sm font-medium outline-none"
                    value={targetLanguage}
                    onChange={(event) => setTargetLanguage(event.target.value)}
                  >
                    {languages.map((language) => (
                      <option key={language.code} value={language.code}>
                        {language.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <label className="flex min-h-[260px] flex-1 flex-col rounded-[28px] translate-input p-4 shadow-[0_18px_40px_rgba(20,17,14,0.04)] transition focus-within:shadow-[0_24px_52px_rgba(20,17,14,0.08)]">
              <span className="mb-3 text-xs uppercase tracking-[0.28em] text-[var(--muted)]">
                テキスト
              </span>
              <textarea
                className="min-h-[210px] flex-1 resize-none bg-transparent text-[17px] leading-8 outline-none placeholder:text-[var(--muted)]"
                placeholder="ここに言葉を入れると、中継を経て戻ってきます。"
                value={inputText}
                onChange={(event) => setInputText(event.target.value)}
              />
            </label>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1 text-sm text-[var(--muted)] min-w-0">
                <p className="truncate" title={routeSummary}>
                  {routeSummary}
                </p>
                <p>中継先はモーダルから最大10言語まで追加できます。</p>
              </div>
              <div className="flex gap-3 flex-shrink-0">
                <button
                  type="button"
                  className="rounded-full border border-black/10 bg-white/80 px-5 py-3 text-sm font-semibold transition hover:-translate-y-0.5 hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white/5"
                  onClick={openModal}
                >
                  仲介言語を設定
                </button>
                <button
                  type="submit"
                  disabled={!canRun}
                  className="rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_32px_rgba(180,95,24,0.28)] transition hover:-translate-y-0.5 hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isRunning ? "翻訳中…" : "翻訳を実行"}
                </button>
              </div>
            </div>
          </form>

          <aside className="translate-panel flex flex-col gap-4 rounded-[32px] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-[var(--muted)]">
                  結果
                </p>
                <h2 className="mt-2 text-xl font-semibold">
                  {targetLanguageLabel}
                </h2>
              </div>
              <div className="rounded-full border border-black/10 bg-white/70 px-3 py-1 text-xs font-semibold text-[var(--muted)] dark:bg-white/5">
                {requested ? (isRunning ? "実行中" : "更新済み") : "待機中"}
              </div>
            </div>

            <div className="min-h-[180px] rounded-[28px] border border-dashed border-black/10 bg-white/50 p-4 dark:bg-white/5">
              {error ? (
                <div className="space-y-2 text-sm text-red-600 dark:text-red-300">
                  <p className="font-semibold">翻訳に失敗しました</p>
                  <p>{error}</p>
                </div>
              ) : result ? (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.28em] text-[var(--muted)]">
                      最終結果
                    </p>
                    <p className="mt-3 whitespace-pre-wrap text-[17px] leading-8">
                      {result.finalText}
                    </p>
                  </div>
                  <div className="rounded-[24px] bg-black/5 p-4 text-sm dark:bg-white/5">
                    <p className="text-xs uppercase tracking-[0.28em] text-[var(--muted)]">
                      中継経路
                    </p>
                    <p className="mt-2 leading-7 text-balance">
                      {result.routeSummary}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex h-full items-center justify-center text-center text-sm leading-7 text-[var(--muted)]">
                  <div className="max-w-xs space-y-2">
                    <p className="font-medium text-[var(--foreground)]">
                      まだ翻訳していません
                    </p>
                    <p>
                      ボタンを押すと、ここに最終結果と中継の流れが表示されます。
                    </p>
                  </div>
                </div>
              )}
            </div>

            {result ? (
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  className="rounded-full border border-black/10 bg-white/75 px-4 py-2 text-sm font-semibold dark:bg-white/5"
                  onClick={() => setIsStepsModalOpen(true)}
                >
                  中継の詳細を見る
                </button>
              </div>
            ) : null}
          </aside>
        </section>
      </div>

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-8 backdrop-blur-sm">
          <div className="translate-panel fade-pop w-full max-w-3xl rounded-[32px] p-5 sm:p-7 flex flex-col max-h-[80vh]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-[var(--muted)]">
                  中継設定
                </p>
                <h2 className="mt-2 text-2xl font-semibold">
                  仲介言語を編集する
                </h2>
                <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
                  最大10言語まで中継できます。順番がそのまま翻訳の経路になります。
                </p>
              </div>
              <button
                type="button"
                className="rounded-full border border-black/10 bg-white/75 px-4 py-2 text-sm font-semibold dark:bg-white/5"
                onClick={() => {
                  setIsModalOpen(false);
                  setDraftIntermediaries(createEmptyDraft(intermediaries));
                }}
              >
                閉じる
              </button>
            </div>

            <div className="mt-6 flex-1 overflow-y-auto grid gap-3">
              {draftIntermediaries.length === 0 ? (
                <div className="rounded-[24px] border border-dashed border-black/10 bg-white/50 p-5 text-sm text-[var(--muted)] dark:bg-white/5">
                  仲介言語はまだありません。直接翻訳にもできます。
                </div>
              ) : null}

              {draftIntermediaries.map((languageCode, index) => {
                const selectableLanguages = languages; // allow duplicates and include source/target

                return (
                  <div
                    key={`${languageCode}-${index}`}
                    className="grid gap-3 rounded-[24px] border border-black/10 bg-white/70 p-4 dark:bg-white/5 sm:grid-cols-[minmax(0,1fr)_auto]"
                  >
                    <label className="flex flex-col gap-2 text-sm">
                      <span className="text-xs uppercase tracking-[0.28em] text-[var(--muted)]">
                        仲介言語 {index + 1}
                      </span>
                      <select
                        className="translate-input rounded-2xl px-4 py-3 text-sm outline-none"
                        value={languageCode}
                        onChange={(event) =>
                          updateDraftIntermediate(index, event.target.value)
                        }
                      >
                        {selectableLanguages.map((language) => (
                          <option key={language.code} value={language.code}>
                            {language.label} - {language.note}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="flex items-center gap-2 sm:justify-end">
                      <button
                        type="button"
                        className="rounded-full border border-black/10 bg-white/80 px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white/5"
                        onClick={() => moveDraftIntermediate(index, -1)}
                        disabled={index === 0}
                      >
                        上へ
                      </button>
                      <button
                        type="button"
                        className="rounded-full border border-black/10 bg-white/80 px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white/5"
                        onClick={() => moveDraftIntermediate(index, 1)}
                        disabled={index === draftIntermediaries.length - 1}
                      >
                        下へ
                      </button>
                      <button
                        type="button"
                        className="rounded-full border border-black/10 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-200"
                        onClick={() => removeDraftIntermediate(index)}
                      >
                        削除
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-col gap-3 border-t border-black/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-[var(--muted)]">
                <p>現在 {draftIntermediaries.length} / 10</p>
                <p>中継の順番で意味の崩れ方が変わります。</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  className="rounded-full border border-black/10 bg-white/75 px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white/5"
                  onClick={addIntermediateLanguage}
                  disabled={draftIntermediaries.length >= 10}
                >
                  追加する
                </button>
                <button
                  type="button"
                  className="rounded-full bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-white shadow-[0_18px_32px_rgba(180,95,24,0.28)] transition hover:bg-[var(--accent-strong)]"
                  onClick={saveIntermediaries}
                >
                  保存する
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
      {isStepsModalOpen && result ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8">
          <div className="translate-panel fade-pop w-full max-w-4xl rounded-[24px] p-5 sm:p-7 flex flex-col max-h-[80vh]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-[var(--muted)]">
                  中継詳細
                </p>
                <h2 className="mt-2 text-2xl font-semibold">翻訳ステップ</h2>
              </div>
              <button
                type="button"
                className="rounded-full border border-black/10 bg-white/75 px-4 py-2 text-sm font-semibold dark:bg-white/5"
                onClick={() => setIsStepsModalOpen(false)}
              >
                閉じる
              </button>
            </div>
            <div className="mt-6 overflow-y-auto grid gap-3">
              {result.steps.map((step, index) => (
                <article
                  key={`${step.fromCode}-${step.toCode}-${index}`}
                  className="rounded-[16px] border border-black/10 bg-white/65 p-4 text-sm dark:bg-white/5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {index + 1}. {step.fromLabel} → {step.toLabel}
                      </p>
                      <p className="mt-1 text-xs uppercase tracking-[0.22em] text-[var(--muted)]">
                        hop {index + 1}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap leading-7 text-[var(--foreground)]/90">
                    {step.text}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
