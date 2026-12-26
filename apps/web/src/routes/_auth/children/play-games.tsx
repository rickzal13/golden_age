import {
  MEMORY_DECK_ITEMS,
  type MemoryItem,
  SOUND_GAME_ITEMS,
  type SoundCategory,
  type SoundGameItem,
} from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Bird,
  Bus,
  Car,
  Cat,
  CheckCircle2,
  Cloud,
  Dog,
  Drum,
  Fish,
  Heart,
  Leaf,
  Lock,
  Moon,
  Music,
  Plane,
  Radio,
  RotateCcw,
  Sparkles,
  Star,
  Sun,
  TrainFront,
  Volume2,
} from "lucide-react";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { Modal } from "../../../components/ui/Modal";
import { ParentGateModal } from "../../../components/ui/ParentGateModal";
import {
  createPlayLogApi,
  getFamilyPlayBankApi,
  getPlayOverviewApi,
} from "../../../features/play/api";

function playSoundWithFallback(url: string | null | undefined, fallback: () => void) {
  if (!url) {
    fallback();
    return;
  }
  try {
    const audio = new Audio(url);
    audio.volume = 0.6;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => fallback());
    }
  } catch {
    fallback();
  }
}

function playGentleTone(freq: number, durationSec = 0.35) {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec);
  } catch {
    // Audio playback optional on restricted browsers
  }
}

function speakWord(text: string, isId: boolean) {
  try {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = isId ? "id-ID" : "en-US";
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  } catch {
    // TTS optional
  }
}

function renderSoundIcon(key: SoundGameItem["iconKey"]): ReactNode {
  const cls = "h-10 w-10";
  switch (key) {
    case "cat":
      return <Cat className={cls} aria-hidden="true" />;
    case "dog":
      return <Dog className={cls} aria-hidden="true" />;
    case "bird":
      return <Bird className={cls} aria-hidden="true" />;
    case "fish":
      return <Fish className={cls} aria-hidden="true" />;
    case "music":
      return <Music className={cls} aria-hidden="true" />;
    case "drum":
      return <Drum className={cls} aria-hidden="true" />;
    case "bell":
      return <Bell className={cls} aria-hidden="true" />;
    case "radio":
      return <Radio className={cls} aria-hidden="true" />;
    case "car":
      return <Car className={cls} aria-hidden="true" />;
    case "bus":
      return <Bus className={cls} aria-hidden="true" />;
    case "train":
      return <TrainFront className={cls} aria-hidden="true" />;
    case "plane":
      return <Plane className={cls} aria-hidden="true" />;
  }
}

function renderMemoryIcon(key: MemoryItem["iconKey"]): ReactNode {
  const cls = "h-9 w-9";
  switch (key) {
    case "sun":
      return <Sun className={cls} aria-hidden="true" />;
    case "moon":
      return <Moon className={cls} aria-hidden="true" />;
    case "star":
      return <Star className={cls} aria-hidden="true" />;
    case "leaf":
      return <Leaf className={cls} aria-hidden="true" />;
    case "heart":
      return <Heart className={cls} aria-hidden="true" />;
    case "cloud":
      return <Cloud className={cls} aria-hidden="true" />;
  }
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j] as T;
    copy[j] = tmp as T;
  }
  return copy;
}

type PlayableSoundItem = Omit<SoundGameItem, "imageUrl" | "audioUrl"> & {
  imageUrl: string | null;
  audioUrl: string | null;
};

function SoundQuizGame({
  isId,
  customItems,
  onSaveRound,
}: {
  isId: boolean;
  customItems: PlayableSoundItem[];
  onSaveRound: (title: string) => void;
}) {
  const [category, setCategory] = useState<SoundCategory>("animals");
  const [roundSeed, setRoundSeed] = useState(0);
  const [selectedItem, setSelectedItem] = useState<PlayableSoundItem | null>(null);
  const [imageError, setImageError] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  const pool = useMemo(() => {
    const combined: PlayableSoundItem[] = [...SOUND_GAME_ITEMS, ...customItems];
    return combined.filter((item) => item.category === category);
  }, [category, customItems]);

  const round = useMemo(() => {
    void roundSeed;
    const shuffled = shuffle(pool);
    const options = shuffled.slice(0, 3);
    const target = options[Math.floor(Math.random() * options.length)] ?? pool[0]!;
    return { target, options };
  }, [pool, roundSeed]);

  const playItemSound = useCallback(
    (item: PlayableSoundItem, speakLabel: boolean) => {
      playSoundWithFallback(item.audioUrl, () => {
        playGentleTone(item.frequencyHz, 0.45);
        speakWord(
          speakLabel
            ? isId
              ? item.labelId
              : item.labelEn
            : isId
              ? item.soundCueId
              : item.soundCueEn,
          isId,
        );
      });
    },
    [isId],
  );

  const handlePlayCue = useCallback(() => {
    playItemSound(round.target, false);
  }, [playItemSound, round.target]);

  const handlePick = (item: PlayableSoundItem) => {
    setImageError(false);
    setSelectedItem(item);
    playItemSound(item, true);
    if (item.id === round.target.id) {
      setCorrectCount((c) => c + 1);
    }
  };

  const isCorrect = selectedItem?.id === round.target.id;

  return (
    <Card className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "animals", label: isId ? "Hewan" : "Animals" },
              { id: "instruments", label: isId ? "Alat Musik" : "Instruments" },
              { id: "vehicles", label: isId ? "Kendaraan" : "Vehicles" },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.id);
                setSelectedItem(null);
                setRoundSeed((s) => s + 1);
              }}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                category === cat.id
                  ? "border-teal-600 bg-teal-600 text-white"
                  : "border-line bg-surface-warm text-ink-muted hover:text-ink"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <Badge variant="teal">{correctCount} ✓</Badge>
      </div>

      <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface-warm p-6 text-center">
        <button
          type="button"
          onClick={handlePlayCue}
          className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-teal-600 text-white shadow-md transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          aria-label={isId ? "Putar petunjuk suara" : "Play sound clue"}
        >
          <Volume2 className="h-8 w-8" aria-hidden="true" />
        </button>
        <p className="text-lg font-bold text-ink">
          “{isId ? round.target.soundCueId : round.target.soundCueEn}”
        </p>
        <p className="text-xs text-ink-muted">
          {isId
            ? "Ketuk tombol suara, lalu pilih kartu untuk melihat gambar dan faktanya."
            : "Tap to hear the clue, then pick a card to reveal its illustration and fun fact."}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {round.options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => handlePick(opt)}
            className={`flex flex-col items-center justify-center gap-2 rounded-2xl border p-4 transition-all hover:scale-[1.02] sm:p-6 ${opt.toneClass}`}
          >
            {renderSoundIcon(opt.iconKey)}
            <span className="text-sm font-bold">{isId ? opt.labelId : opt.labelEn}</span>
            <span className="text-[11px] opacity-75">{isId ? opt.labelEn : opt.labelId}</span>
          </button>
        ))}
      </div>

      {/* Big Calm Reveal Card */}
      {selectedItem && (
        <Modal
          title={isId ? selectedItem.labelId : selectedItem.labelEn}
          description={isId ? selectedItem.labelEn : selectedItem.labelId}
          onClose={() => setSelectedItem(null)}
        >
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-56 w-56 items-center justify-center overflow-hidden rounded-3xl border border-line bg-canvas p-3 shadow-inner">
              {selectedItem.imageUrl && !imageError ? (
                <img
                  src={selectedItem.imageUrl}
                  alt={isId ? selectedItem.labelId : selectedItem.labelEn}
                  onError={() => setImageError(true)}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className={`flex h-24 w-24 items-center justify-center rounded-2xl ${selectedItem.toneClass}`}>
                  {renderSoundIcon(selectedItem.iconKey)}
                </div>
              )}
            </div>

            <div className="flex justify-center">
              <Badge variant={isCorrect ? "success" : "warning"}>
                {isCorrect
                  ? isId
                    ? "Hebat! Tebakanmu tepat"
                    : "Great job! Exact match"
                  : isId
                    ? "Bagus sudah mencoba! Yuk dengar lagi"
                    : "Nice try! Listen again gently"}
              </Badge>
            </div>

            <p className="rounded-2xl bg-surface-warm px-4 py-3 text-sm leading-relaxed text-ink-muted">
              {isId ? selectedItem.funFactId : selectedItem.funFactEn}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => playItemSound(selectedItem, true)}
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                {isId ? "Putar Suara" : "Play Sound"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  onSaveRound(isId ? "Tebak & Kenal Suara" : "Sound Recognition Quiz");
                  setSelectedItem(null);
                }}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {isId ? "Simpan Sesi" : "Save Session"}
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setSelectedItem(null);
                  if (isCorrect) {
                    setRoundSeed((s) => s + 1);
                  }
                }}
              >
                {isCorrect
                  ? isId
                    ? "Soal Berikutnya"
                    : "Next Round"
                  : isId
                    ? "Coba Lagi"
                    : "Try Again"}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </Card>
  );
}

interface DeckCard {
  uid: string;
  item: MemoryItem;
}

function MemoryMatchGame({
  isId,
  onSaveSession,
}: {
  isId: boolean;
  onSaveSession: (title: string) => void;
}) {
  const [pairCount, setPairCount] = useState<2 | 3 | 6>(2);
  const [seed, setSeed] = useState(0);
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);

  const deck = useMemo<DeckCard[]>(() => {
    void seed;
    const chosen = MEMORY_DECK_ITEMS.slice(0, pairCount);
    const doubled = chosen.flatMap((item) => [
      { uid: `${item.id}-a`, item },
      { uid: `${item.id}-b`, item },
    ]);
    return shuffle(doubled);
  }, [pairCount, seed]);

  const allMatched = matched.length === pairCount;

  const resetBoard = (nextPairs = pairCount) => {
    setPairCount(nextPairs);
    setFlipped([]);
    setMatched([]);
    setSeed((s) => s + 1);
  };

  const handleFlip = (card: DeckCard) => {
    if (flipped.length === 2 || flipped.includes(card.uid) || matched.includes(card.item.id)) {
      return;
    }
    playGentleTone(440, 0.12);
    const nextFlipped = [...flipped, card.uid];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const first = deck.find((d) => d.uid === nextFlipped[0]);
      if (first && first.item.id === card.item.id) {
        playGentleTone(659.25, 0.28);
        speakWord(isId ? card.item.labelId : card.item.labelEn, isId);
        setMatched((m) => [...m, card.item.id]);
        setFlipped([]);
      } else {
        setTimeout(() => setFlipped([]), 850);
      }
    }
  };

  const gridClass = pairCount === 2 ? "grid-cols-2 max-w-sm mx-auto" : pairCount === 3 ? "grid-cols-3 max-w-md mx-auto" : "grid-cols-3 sm:grid-cols-4 max-w-xl mx-auto";

  return (
    <Card className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {([
            { count: 2 as const, label: isId ? "Mudah (2×2)" : "Easy (2×2)" },
            { count: 3 as const, label: isId ? "Sedang (2×3)" : "Medium (2×3)" },
            { count: 6 as const, label: isId ? "Klasik (3×4)" : "Classic (3×4)" },
          ]).map((lvl) => (
            <button
              key={lvl.count}
              type="button"
              onClick={() => resetBoard(lvl.count)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                pairCount === lvl.count
                  ? "border-teal-600 bg-teal-600 text-white"
                  : "border-line bg-surface-warm text-ink-muted hover:text-ink"
              }`}
            >
              {lvl.label}
            </button>
          ))}
        </div>
        <Button size="sm" variant="outline" onClick={() => resetBoard(pairCount)}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {isId ? "Ulang" : "Reset"}
        </Button>
      </div>

      <div className={`grid gap-3 ${gridClass}`}>
        {deck.map((card) => {
          const isOpen = flipped.includes(card.uid) || matched.includes(card.item.id);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(card)}
              aria-label={isOpen ? (isId ? card.item.labelId : card.item.labelEn) : "Hidden card"}
              className={`flex aspect-square flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 transition-all ${
                isOpen
                  ? card.item.colorClass
                  : "border-teal-200 bg-teal-50/70 text-teal-600 hover:bg-teal-100/70"
              }`}
            >
              {isOpen ? (
                <>
                  {renderMemoryIcon(card.item.iconKey)}
                  <span className="text-xs font-bold">
                    {isId ? card.item.labelId : card.item.labelEn}
                  </span>
                </>
              ) : (
                <Sparkles className="h-6 w-6 opacity-60" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {allMatched && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4">
          <p className="text-sm font-bold text-emerald-700">
            {isId
              ? "Hebat sekali! Semua pasangan berhasil ditemukan."
              : "Wonderful! Every pair matched calmly."}
          </p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => resetBoard(pairCount)}>
              {isId ? "Main Lagi" : "Play Again"}
            </Button>
            <Button
              size="sm"
              onClick={() =>
                onSaveSession(isId ? "Memory Match Tenang" : "Calm Memory Match")
              }
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {isId ? "Simpan Sesi" : "Save Session"}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

export default function PlayGamesPage() {
  const { childId } = useParams<{ childId: string }>();
  const navigate = useNavigate();
  const client = useQueryClient();
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";

  const [game, setGame] = useState<"sound" | "memory">("sound");
  const [gateAction, setGateAction] = useState<"exit" | "extend" | null>(null);
  const [savedNotice, setSavedNotice] = useState("");

  const playQuery = useQuery({
    queryKey: ["play", childId],
    queryFn: () => getPlayOverviewApi(childId ?? ""),
    enabled: !!childId,
  });

  const bankQuery = useQuery({
    queryKey: ["play-bank"],
    queryFn: getFamilyPlayBankApi,
  });

  const limitMinutes = playQuery.data?.data.preferences.screenTimeLimitMinutes ?? 10;
  const [secondsLeft, setSecondsLeft] = useState<number>(limitMinutes * 60);

  useEffect(() => {
    setSecondsLeft(limitMinutes * 60);
  }, [limitMinutes]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const logMutation = useMutation({
    mutationFn: (title: string) =>
      createPlayLogApi(childId ?? "", {
        activityId: null,
        customTitle: title,
        domain: game === "sound" ? "language" : "fine_motor",
        reaction: "loved",
        durationMinutes: Math.max(1, Math.round((limitMinutes * 60 - secondsLeft) / 60) || 5),
      }),
    onSuccess: (res) => {
      client.setQueryData(["play", childId], res);
      setSavedNotice(isId ? "Sesi main tersimpan!" : "Session saved!");
      setTimeout(() => setSavedNotice(""), 3000);
    },
  });

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  const timeUp = secondsLeft === 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      {/* Calm Kid Mode Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <Badge variant="teal">
            {isId ? "Mode Anak Tenang" : "Calm Kid Mode"}
          </Badge>
          <span className="text-sm font-bold tabular-nums text-ink-muted">
            {formattedTime}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {savedNotice && <Badge variant="success">{savedNotice}</Badge>}
          <Button size="sm" variant="outline" onClick={() => setGateAction("exit")}>
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            {isId ? "Keluar (Orang Tua)" : "Parent Exit"}
          </Button>
        </div>
      </header>

      {timeUp ? (
        <Card className="space-y-4 py-12 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <Moon className="h-8 w-8" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-bold text-ink">
            {isId ? "Waktunya istirahat mata!" : "Time to rest our eyes!"}
          </h1>
          <p className="mx-auto max-w-md text-sm text-ink-muted">
            {isId
              ? "Hebat sekali sudah bermain dengan tenang. Yuk lanjut bermain di dunia nyata bersama orang tua."
              : "Wonderful calm playtime. Let's stretch and play in the real world together."}
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Button onClick={() => setGateAction("exit")}>
              {isId ? "Kembali ke Playbook" : "Back to Playbook"}
            </Button>
            <Button variant="outline" onClick={() => setGateAction("extend")}>
              {isId ? "+5 Menit (Orang Tua)" : "+5 Min (Parent)"}
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <div className="flex gap-1 rounded-xl border border-line bg-surface-warm p-1">
            <button
              type="button"
              onClick={() => setGame("sound")}
              className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                game === "sound"
                  ? "bg-surface text-teal-800 shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {isId ? "Tebak & Kenal Suara" : "Sound Quiz"}
            </button>
            <button
              type="button"
              onClick={() => setGame("memory")}
              className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                game === "memory"
                  ? "bg-surface text-teal-800 shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {isId ? "Cocokkan Pasangan" : "Memory Match"}
            </button>
          </div>

          {game === "sound" ? (
            <SoundQuizGame
              isId={isId}
              customItems={bankQuery.data?.data.soundItems ?? []}
              onSaveRound={(t) => logMutation.mutate(t)}
            />
          ) : (
            <MemoryMatchGame isId={isId} onSaveSession={(t) => logMutation.mutate(t)} />
          )}
        </>
      )}

      {gateAction && (
        <ParentGateModal
          isId={isId}
          onClose={() => setGateAction(null)}
          onUnlock={() => {
            if (gateAction === "exit") {
              navigate(`/children/${childId}/play`);
            } else {
              setSecondsLeft(5 * 60);
            }
            setGateAction(null);
          }}
        />
      )}
    </div>
  );
}
