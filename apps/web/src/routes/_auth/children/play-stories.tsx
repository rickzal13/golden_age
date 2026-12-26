import { INTERACTIVE_STORIES, type InteractiveStory, type StoryPage } from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Apple,
  ArrowLeft,
  ArrowRight,
  Bird,
  BookOpen,
  CheckCircle2,
  Cloud,
  Heart,
  Leaf,
  Moon,
  Star,
  Sun,
  Volume2,
} from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { createPlayLogApi, getFamilyPlayBankApi } from "../../../features/play/api";

function renderStoryIcon(key: StoryPage["iconKey"]): ReactNode {
  const cls = "h-16 w-16";
  switch (key) {
    case "sun":
      return <Sun className={cls} aria-hidden="true" />;
    case "cloud":
      return <Cloud className={cls} aria-hidden="true" />;
    case "leaf":
      return <Leaf className={cls} aria-hidden="true" />;
    case "heart":
      return <Heart className={cls} aria-hidden="true" />;
    case "star":
      return <Star className={cls} aria-hidden="true" />;
    case "moon":
      return <Moon className={cls} aria-hidden="true" />;
    case "bird":
      return <Bird className={cls} aria-hidden="true" />;
    case "apple":
      return <Apple className={cls} aria-hidden="true" />;
  }
}

function speakText(text: string, isId: boolean) {
  try {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = isId ? "id-ID" : "en-US";
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  } catch {
    // Optional TTS
  }
}

export default function PlayStoriesPage() {
  const { childId } = useParams<{ childId: string }>();
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const client = useQueryClient();

  const [activeStory, setActiveStory] = useState<InteractiveStory | null>(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [choiceId, setChoiceId] = useState<string | null>(null);
  const [logged, setLogged] = useState(false);

  const bankQuery = useQuery({
    queryKey: ["play-bank"],
    queryFn: getFamilyPlayBankApi,
  });

  const customStories = bankQuery.data?.data.stories ?? [];
  const allStories: Array<InteractiveStory & { isCustom?: boolean }> = [
    ...customStories,
    ...INTERACTIVE_STORIES,
  ];

  const logMutation = useMutation({
    mutationFn: (story: InteractiveStory) =>
      createPlayLogApi(childId ?? "", {
        activityId: null,
        customTitle: isId ? story.titleId : story.titleEn,
        domain: story.domain,
        reaction: "loved",
        durationMinutes: 8,
      }),
    onSuccess: (res) => {
      client.setQueryData(["play", childId], res);
      setLogged(true);
    },
  });

  const openStory = (story: InteractiveStory) => {
    setActiveStory(story);
    setPageIdx(0);
    setChoiceId(null);
    setLogged(false);
  };

  if (activeStory) {
    const page = activeStory.pages[pageIdx]!;
    const isLast = pageIdx === activeStory.pages.length - 1;
    const text = isId ? page.textId : page.textEn;
    const chosenOption = page.choice?.options.find((o) => o.id === choiceId);

    return (
      <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-6 lg:p-8">
        <div className="flex items-center justify-between gap-2 text-sm">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && "speechSynthesis" in window) {
                window.speechSynthesis.cancel();
              }
              setActiveStory(null);
            }}
            className="inline-flex items-center gap-1.5 font-medium text-ink-muted hover:text-teal-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {isId ? "Daftar cerita" : "All stories"}
          </button>
          <span className="text-xs font-semibold tabular-nums text-ink-subtle">
            {pageIdx + 1} / {activeStory.pages.length}
          </span>
        </div>

        <Card className="space-y-6 p-6 sm:p-8">
          <div className="text-center">
            <h1 className="text-lg font-bold text-ink">
              {isId ? activeStory.titleId : activeStory.titleEn}
            </h1>
          </div>

          <div
            className={`mx-auto flex h-44 w-full max-w-sm items-center justify-center rounded-3xl ${page.toneClass}`}
          >
            {renderStoryIcon(page.iconKey)}
          </div>

          <p className="text-center text-lg font-medium leading-relaxed text-ink">{text}</p>

          <div className="flex justify-center">
            <Button variant="secondary" size="sm" onClick={() => speakText(text, isId)}>
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              {isId ? "Bacakan" : "Read aloud"}
            </Button>
          </div>

          {page.choice && (
            <div className="space-y-3 rounded-2xl border border-line bg-surface-warm p-4">
              <p className="text-center text-sm font-semibold text-ink">
                {isId ? page.choice.promptId : page.choice.promptEn}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {page.choice.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setChoiceId(opt.id)}
                    className={`rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                      choiceId === opt.id
                        ? "border-teal-600 bg-teal-600 text-white"
                        : "border-line bg-surface text-ink hover:border-teal-300"
                    }`}
                  >
                    {isId ? opt.labelId : opt.labelEn}
                  </button>
                ))}
              </div>
              {chosenOption && (
                <p className="text-center text-xs font-medium text-teal-800">
                  {isId ? chosenOption.replyId : chosenOption.replyEn}
                </p>
              )}
            </div>
          )}

          {isLast && (
            <div className="space-y-3 rounded-2xl border border-teal-200/70 bg-teal-50/50 p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                {isId ? "Obrolan Orang Tua & Anak" : "Parent-Child Chat"}
              </p>
              <p className="text-sm text-ink">
                {isId ? activeStory.discussionId : activeStory.discussionEn}
              </p>
              {logged ? (
                <Badge variant="success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId ? "Sesi membaca tersimpan!" : "Reading session logged!"}
                </Badge>
              ) : (
                <Button
                  size="sm"
                  loading={logMutation.isPending}
                  onClick={() => logMutation.mutate(activeStory)}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId ? "Catat Sesi Membaca" : "Log Reading Session"}
                </Button>
              )}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-line pt-4">
            <Button
              variant="outline"
              size="sm"
              disabled={pageIdx === 0}
              onClick={() => {
                setPageIdx((p) => Math.max(0, p - 1));
                setChoiceId(null);
              }}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {isId ? "Sebelumnya" : "Prev"}
            </Button>
            {!isLast && (
              <Button
                size="sm"
                onClick={() => {
                  setPageIdx((p) => Math.min(activeStory.pages.length - 1, p + 1));
                  setChoiceId(null);
                }}
              >
                {isId ? "Lanjut" : "Next"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <Link
        to={`/children/${childId}/play`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-teal-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {isId ? "Kembali ke Play & Learn" : "Back to Play & Learn"}
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            {isId ? "Cerita Tenang Dwibahasa" : "Calm Bilingual Reading"}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {isId ? "Cerita Interaktif Pendek" : "Interactive Short Stories"}
          </h1>
        </div>
        <Link
          to={`/children/${childId}/play/bank`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-4 py-2 text-xs font-semibold text-ink hover:border-teal-300 hover:bg-surface-warm"
        >
          {isId ? "Buat Cerita / AI" : "Create / AI Story"}
        </Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {allStories.map((story) => (
          <Card key={story.id} className="flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <BookOpen className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="flex items-center gap-1.5">
                  {story.isCustom && (
                    <Badge variant="teal">{isId ? "Keluarga" : "Family"}</Badge>
                  )}
                  <Badge variant="neutral">{isId ? story.ageLabelId : story.ageLabelEn}</Badge>
                </div>
              </div>
              <h2 className="text-base font-bold text-ink">
                {isId ? story.titleId : story.titleEn}
              </h2>
              <p className="text-xs leading-relaxed text-ink-muted">
                {isId ? story.summaryId : story.summaryEn}
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => openStory(story)}>
              {isId ? "Baca Cerita" : "Read Story"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
