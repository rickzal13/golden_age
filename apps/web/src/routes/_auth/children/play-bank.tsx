import {
  type CustomSoundItem,
  type CustomSoundItemInput,
  type CustomStory,
  type CustomStoryInput,
  type SoundCategory,
  soundCategories,
  soundIconKeys,
} from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  Volume2,
  Wand2,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { ConfirmationDialog } from "../../../components/ui/ConfirmationDialog";
import { EmptyState } from "../../../components/ui/EmptyState";
import { Input } from "../../../components/ui/Input";
import { Modal } from "../../../components/ui/Modal";
import { CardSkeleton } from "../../../components/ui/Skeleton";
import { AiAccessGate } from "../../../features/ai-access/components/AiAccessGate";
import {
  createCustomSoundItemApi,
  createCustomStoryApi,
  deleteCustomSoundItemApi,
  deleteCustomStoryApi,
  generateAiSoundItemApi,
  generateAiStoryApi,
  getFamilyPlayBankApi,
  updateCustomSoundItemApi,
  updateCustomStoryApi,
} from "../../../features/play/api";

const EMPTY_SOUND: CustomSoundItemInput = {
  category: "animals",
  labelId: "",
  labelEn: "",
  soundCueId: "",
  soundCueEn: "",
  funFactId: "",
  funFactEn: "",
  imageUrl: "",
  audioUrl: "",
  iconKey: "cat",
};

const EMPTY_STORY: CustomStoryInput = {
  ageLabelId: "2–5 Tahun",
  ageLabelEn: "2–5 Years",
  domain: "language",
  titleId: "",
  titleEn: "",
  summaryId: "",
  summaryEn: "",
  pages: [
    { textId: "", textEn: "", toneClass: "bg-teal-50 text-teal-700", iconKey: "sun" },
    { textId: "", textEn: "", toneClass: "bg-amber-50 text-amber-600", iconKey: "heart" },
    { textId: "", textEn: "", toneClass: "bg-emerald-50 text-emerald-700", iconKey: "leaf" },
  ],
  discussionId: "",
  discussionEn: "",
};

export default function PlayBankPage() {
  const { childId } = useParams<{ childId: string }>();
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const client = useQueryClient();

  const [tab, setTab] = useState<"sound" | "stories">("sound");
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Sound item modal state
  const [soundModalOpen, setSoundModalOpen] = useState(false);
  const [editingSoundId, setEditingSoundId] = useState<string | null>(null);
  const [soundForm, setSoundForm] = useState<CustomSoundItemInput>(EMPTY_SOUND);
  const [aiSoundName, setAiSoundName] = useState("");
  const [deleteSoundTarget, setDeleteSoundTarget] = useState<CustomSoundItem | null>(null);

  // Story modal state
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [editingStoryId, setEditingStoryId] = useState<string | null>(null);
  const [storyForm, setStoryForm] = useState<CustomStoryInput>(EMPTY_STORY);
  const [aiTheme, setAiTheme] = useState("");
  const [aiChildName, setAiChildName] = useState("");
  const [aiMoral, setAiMoral] = useState("");
  const [deleteStoryTarget, setDeleteStoryTarget] = useState<CustomStory | null>(null);

  const bankKey = ["play-bank"];
  const bankQuery = useQuery({
    queryKey: bankKey,
    queryFn: getFamilyPlayBankApi,
  });

  const invalidate = () => client.invalidateQueries({ queryKey: bankKey });

  const saveSoundMutation = useMutation({
    mutationFn: () =>
      editingSoundId
        ? updateCustomSoundItemApi(editingSoundId, soundForm)
        : createCustomSoundItemApi(soundForm),
    onSuccess: async () => {
      await invalidate();
      setSoundModalOpen(false);
      setEditingSoundId(null);
      setErrorMsg("");
      setFeedback(isId ? "Soal Sound Quiz berhasil disimpan." : "Sound Quiz item saved.");
    },
    onError: () => setErrorMsg(isId ? "Gagal menyimpan soal." : "Failed to save sound item."),
  });

  const deleteSoundMutation = useMutation({
    mutationFn: deleteCustomSoundItemApi,
    onSuccess: async () => {
      await invalidate();
      setDeleteSoundTarget(null);
      setFeedback(isId ? "Soal dihapus." : "Sound item deleted.");
    },
  });

  const aiSoundMutation = useMutation({
    mutationFn: () =>
      generateAiSoundItemApi({ name: aiSoundName.trim(), category: soundForm.category }),
    onSuccess: (res) => {
      setSoundForm((prev) => ({
        ...res.data,
        imageUrl: prev.imageUrl || res.data.imageUrl || "",
        audioUrl: prev.audioUrl || res.data.audioUrl || "",
      }));
      setErrorMsg("");
      setFeedback(
        isId
          ? "Draft AI siap! Silakan review & edit sebelum disimpan."
          : "AI draft ready! Review and edit before saving.",
      );
    },
    onError: () =>
      setErrorMsg(isId ? "Gagal membuat draft soal AI." : "Failed to generate AI sound item."),
  });

  const saveStoryMutation = useMutation({
    mutationFn: () =>
      editingStoryId
        ? updateCustomStoryApi(editingStoryId, storyForm)
        : createCustomStoryApi(storyForm),
    onSuccess: async () => {
      await invalidate();
      setStoryModalOpen(false);
      setEditingStoryId(null);
      setErrorMsg("");
      setFeedback(isId ? "Cerita keluarga berhasil disimpan." : "Family story saved.");
    },
    onError: () => setErrorMsg(isId ? "Gagal menyimpan cerita." : "Failed to save story."),
  });

  const deleteStoryMutation = useMutation({
    mutationFn: deleteCustomStoryApi,
    onSuccess: async () => {
      await invalidate();
      setDeleteStoryTarget(null);
      setFeedback(isId ? "Cerita dihapus." : "Story deleted.");
    },
  });

  const aiStoryMutation = useMutation({
    mutationFn: () =>
      generateAiStoryApi({
        theme: aiTheme.trim(),
        childName: aiChildName.trim() || undefined,
        moralMessage: aiMoral.trim() || undefined,
        domain: storyForm.domain,
      }),
    onSuccess: (res) => {
      setStoryForm(res.data);
      setErrorMsg("");
      setFeedback(
        isId
          ? "Draft cerita 5 halaman siap! Silakan review & edit sebelum disimpan."
          : "5-page AI story draft ready! Review and edit before saving.",
      );
    },
    onError: () =>
      setErrorMsg(isId ? "Gagal membuat cerita AI." : "Failed to generate AI story."),
  });

  const soundItems = bankQuery.data?.data.soundItems ?? [];
  const stories = bankQuery.data?.data.stories ?? [];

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
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            {isId ? "Konten Keluarga" : "Family Content Bank"}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {isId ? "Kelola Soal & Cerita" : "Manage Sounds & Stories"}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isId
              ? "Buat sendiri atau gunakan AI — tersimpan untuk semua profil anak di akun ini."
              : "Create manually or draft with AI — shared across all children in your family."}
          </p>
        </div>
        {tab === "sound" ? (
          <Button
            onClick={() => {
              setEditingSoundId(null);
              setSoundForm(EMPTY_SOUND);
              setAiSoundName("");
              setErrorMsg("");
              setSoundModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {isId ? "Tambah Soal" : "Add Sound Item"}
          </Button>
        ) : (
          <Button
            onClick={() => {
              setEditingStoryId(null);
              setStoryForm(EMPTY_STORY);
              setAiTheme("");
              setAiChildName("");
              setAiMoral("");
              setErrorMsg("");
              setStoryModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {isId ? "Tambah Cerita" : "Add Story"}
          </Button>
        )}
      </header>

      {feedback && (
        <output className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {feedback}
        </output>
      )}
      {errorMsg && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {errorMsg}
        </p>
      )}

      <div className="flex gap-1 rounded-xl border border-line bg-surface-warm p-1">
        <button
          type="button"
          onClick={() => setTab("sound")}
          className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            tab === "sound" ? "bg-surface text-teal-800 shadow-sm" : "text-ink-muted hover:text-ink"
          }`}
        >
          Sound Quiz ({soundItems.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("stories")}
          className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            tab === "stories"
              ? "bg-surface text-teal-800 shadow-sm"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          {isId ? "Cerita Interaktif" : "Interactive Stories"} ({stories.length})
        </button>
      </div>

      {bankQuery.isPending ? (
        <CardSkeleton lines={3} />
      ) : tab === "sound" ? (
        soundItems.length === 0 ? (
          <EmptyState
            icon={<Volume2 className="h-6 w-6" />}
            title={isId ? "Belum ada soal kustom" : "No custom sound items yet"}
            description={
              isId
                ? "12 soal bawaan sudah aktif. Tambahkan soal baru (mis. Gajah, Gitar) secara manual atau lewat AI."
                : "12 built-in items are already active. Add custom ones manually or with AI."
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {soundItems.map((item) => (
              <Card key={item.id} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="teal">{item.category}</Badge>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSoundId(item.id);
                        setSoundForm({
                          category: item.category,
                          labelId: item.labelId,
                          labelEn: item.labelEn,
                          soundCueId: item.soundCueId,
                          soundCueEn: item.soundCueEn,
                          funFactId: item.funFactId,
                          funFactEn: item.funFactEn,
                          imageUrl: item.imageUrl ?? "",
                          audioUrl: item.audioUrl ?? "",
                          iconKey: item.iconKey,
                        });
                        setSoundModalOpen(true);
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-teal-50 hover:text-teal-700"
                      aria-label="Edit"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteSoundTarget(item)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <p className="text-base font-bold text-ink">
                  {item.labelId} <span className="text-xs font-normal text-ink-subtle">/ {item.labelEn}</span>
                </p>
                <p className="text-xs text-ink-muted">“{isId ? item.soundCueId : item.soundCueEn}”</p>
                <p className="text-xs text-ink-subtle">{isId ? item.funFactId : item.funFactEn}</p>
              </Card>
            ))}
          </div>
        )
      ) : stories.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title={isId ? "Belum ada cerita kustom" : "No custom stories yet"}
          description={
            isId
              ? "4 cerita bawaan sudah tersedia. Buat cerita 5 halaman baru bertema nama anak dengan AI atau manual."
              : "4 built-in stories are active. Draft a personalized 5-page bilingual story with AI or write one yourself."
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {stories.map((story) => (
            <Card key={story.id} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="warning">{story.pages.length} {isId ? "hal" : "pages"}</Badge>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingStoryId(story.id);
                      setStoryForm({
                        ageLabelId: story.ageLabelId,
                        ageLabelEn: story.ageLabelEn,
                        domain: story.domain,
                        titleId: story.titleId,
                        titleEn: story.titleEn,
                        summaryId: story.summaryId,
                        summaryEn: story.summaryEn,
                        pages: story.pages,
                        discussionId: story.discussionId,
                        discussionEn: story.discussionEn,
                      });
                      setStoryModalOpen(true);
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-teal-50 hover:text-teal-700"
                    aria-label="Edit"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteStoryTarget(story)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <p className="text-base font-bold text-ink">{isId ? story.titleId : story.titleEn}</p>
              <p className="text-xs text-ink-muted">{isId ? story.summaryId : story.summaryEn}</p>
            </Card>
          ))}
        </div>
      )}

      {/* Sound Item Add/Edit + AI Draft Modal */}
      {soundModalOpen && (
        <Modal
          title={editingSoundId ? (isId ? "Edit Soal Sound Quiz" : "Edit Sound Item") : (isId ? "Tambah Soal Sound Quiz" : "Add Sound Item")}
          description={isId ? "Isi manual atau bantu dengan AI lalu review sebelum disimpan." : "Fill manually or draft with AI, then review before saving."}
          busy={saveSoundMutation.isPending || aiSoundMutation.isPending}
          onClose={() => setSoundModalOpen(false)}
        >
          <AiAccessGate feature="play_ai" compact>
            <div className="space-y-2 rounded-2xl border border-teal-200/70 bg-teal-50/40 p-3">
              <p className="text-xs font-semibold text-teal-800">
                {isId ? "Bantu Isi dengan AI" : "Quick AI Draft"}
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiSoundName}
                  onChange={(e) => setAiSoundName(e.target.value)}
                  placeholder={isId ? "Contoh: Gajah, Gitar, Kapal" : "e.g. Elephant, Guitar, Boat"}
                  className="flex-1 rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink"
                />
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!aiSoundName.trim()}
                  loading={aiSoundMutation.isPending}
                  onClick={() => aiSoundMutation.mutate()}
                >
                  <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                  AI
                </Button>
              </div>
            </div>
          </AiAccessGate>

          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              saveSoundMutation.mutate();
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="s-cat" className="text-xs font-medium text-ink">
                  {isId ? "Kategori" : "Category"}
                </label>
                <select
                  id="s-cat"
                  value={soundForm.category}
                  onChange={(e) =>
                    setSoundForm((f) => ({ ...f, category: e.target.value as SoundCategory }))
                  }
                  className="w-full rounded-xl border border-line bg-surface-warm px-3 py-2 text-xs text-ink"
                >
                  {soundCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="s-icon" className="text-xs font-medium text-ink">
                  {isId ? "Ikon Fallback" : "Fallback Icon"}
                </label>
                <select
                  id="s-icon"
                  value={soundForm.iconKey}
                  onChange={(e) =>
                    setSoundForm((f) => ({
                      ...f,
                      iconKey: e.target.value as CustomSoundItemInput["iconKey"],
                    }))
                  }
                  className="w-full rounded-xl border border-line bg-surface-warm px-3 py-2 text-xs text-ink"
                >
                  {soundIconKeys.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                id="s-label-id"
                label="Label (ID)"
                required
                value={soundForm.labelId}
                onChange={(e) => setSoundForm((f) => ({ ...f, labelId: e.target.value }))}
              />
              <Input
                id="s-label-en"
                label="Label (EN)"
                required
                value={soundForm.labelEn}
                onChange={(e) => setSoundForm((f) => ({ ...f, labelEn: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                id="s-cue-id"
                label="Suara/Petunjuk (ID)"
                required
                value={soundForm.soundCueId}
                onChange={(e) => setSoundForm((f) => ({ ...f, soundCueId: e.target.value }))}
              />
              <Input
                id="s-cue-en"
                label="Sound Cue (EN)"
                required
                value={soundForm.soundCueEn}
                onChange={(e) => setSoundForm((f) => ({ ...f, soundCueEn: e.target.value }))}
              />
            </div>

            <Input
              id="s-fact-id"
              label="Fakta Singkat (ID)"
              required
              value={soundForm.funFactId}
              onChange={(e) => setSoundForm((f) => ({ ...f, funFactId: e.target.value }))}
            />
            <Input
              id="s-fact-en"
              label="Fun Fact (EN)"
              required
              value={soundForm.funFactEn}
              onChange={(e) => setSoundForm((f) => ({ ...f, funFactEn: e.target.value }))}
            />
            <Input
              id="s-img"
              label={isId ? "URL Gambar (opsional)" : "Image URL (optional)"}
              type="url"
              placeholder="https://..."
              value={soundForm.imageUrl ?? ""}
              onChange={(e) => setSoundForm((f) => ({ ...f, imageUrl: e.target.value }))}
            />
            <Input
              id="s-aud"
              label={isId ? "URL Audio MP3 (opsional)" : "Audio MP3 URL (optional)"}
              type="url"
              placeholder="https://..."
              value={soundForm.audioUrl ?? ""}
              onChange={(e) => setSoundForm((f) => ({ ...f, audioUrl: e.target.value }))}
            />

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button variant="outline" onClick={() => setSoundModalOpen(false)}>
                {isId ? "Batal" : "Cancel"}
              </Button>
              <Button type="submit" loading={saveSoundMutation.isPending}>
                {isId ? "Simpan ke Bank" : "Save Item"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Story Add/Edit + AI Draft Modal */}
      {storyModalOpen && (
        <Modal
          title={editingStoryId ? (isId ? "Edit Cerita" : "Edit Story") : (isId ? "Buat Cerita Interaktif" : "Create Interactive Story")}
          description={isId ? "Review dan sunting hasil draft AI sebelum disimpan ke bank cerita keluarga." : "Review and edit the AI draft before saving to your family story bank."}
          busy={saveStoryMutation.isPending || aiStoryMutation.isPending}
          onClose={() => setStoryModalOpen(false)}
        >
          <AiAccessGate feature="play_ai" compact>
            <div className="space-y-2 rounded-2xl border border-teal-200/70 bg-teal-50/40 p-3">
              <p className="text-xs font-semibold text-teal-800">
                {isId ? "Generator Cerita 5 Halaman (AI)" : "5-Page AI Story Draft"}
              </p>
              <input
                type="text"
                value={aiTheme}
                onChange={(e) => setAiTheme(e.target.value)}
                placeholder={isId ? "Tema cerita (mis. belajar sikat gigi)" : "Theme (e.g. brushing teeth happily)"}
                className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={aiChildName}
                  onChange={(e) => setAiChildName(e.target.value)}
                  placeholder={isId ? "Nama tokoh (opsional)" : "Character name (optional)"}
                  className="rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink"
                />
                <input
                  type="text"
                  value={aiMoral}
                  onChange={(e) => setAiMoral(e.target.value)}
                  placeholder={isId ? "Pesan baik (opsional)" : "Gentle message (optional)"}
                  className="rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink"
                />
              </div>
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!aiTheme.trim()}
                  loading={aiStoryMutation.isPending}
                  onClick={() => aiStoryMutation.mutate()}
                >
                  <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId ? "Buat Draft Cerita" : "Generate Draft"}
                </Button>
              </div>
            </div>
          </AiAccessGate>

          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              saveStoryMutation.mutate();
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <Input
                id="st-title-id"
                label="Judul (ID)"
                required
                value={storyForm.titleId}
                onChange={(e) => setStoryForm((f) => ({ ...f, titleId: e.target.value }))}
              />
              <Input
                id="st-title-en"
                label="Title (EN)"
                required
                value={storyForm.titleEn}
                onChange={(e) => setStoryForm((f) => ({ ...f, titleEn: e.target.value }))}
              />
            </div>
            <Input
              id="st-sum-id"
              label="Ringkasan (ID)"
              required
              value={storyForm.summaryId}
              onChange={(e) => setStoryForm((f) => ({ ...f, summaryId: e.target.value }))}
            />
            <Input
              id="st-sum-en"
              label="Summary (EN)"
              required
              value={storyForm.summaryEn}
              onChange={(e) => setStoryForm((f) => ({ ...f, summaryEn: e.target.value }))}
            />

            <div className="space-y-2 border-t border-line pt-3">
              <p className="text-xs font-semibold text-ink">
                {isId ? "Halaman Cerita" : "Story Pages"} ({storyForm.pages.length})
              </p>
              {storyForm.pages.map((p, idx) => (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: ordered pages
                  key={idx}
                  className="space-y-2 rounded-xl bg-surface-warm p-3"
                >
                  <p className="text-[11px] font-bold text-teal-800">
                    {isId ? `Halaman ${idx + 1}` : `Page ${idx + 1}`}
                  </p>
                  <textarea
                    rows={2}
                    required
                    placeholder="Teks (ID)"
                    value={p.textId}
                    onChange={(e) =>
                      setStoryForm((f) => ({
                        ...f,
                        pages: f.pages.map((pg, i) =>
                          i === idx ? { ...pg, textId: e.target.value } : pg,
                        ),
                      }))
                    }
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink"
                  />
                  <textarea
                    rows={2}
                    required
                    placeholder="Text (EN)"
                    value={p.textEn}
                    onChange={(e) =>
                      setStoryForm((f) => ({
                        ...f,
                        pages: f.pages.map((pg, i) =>
                          i === idx ? { ...pg, textEn: e.target.value } : pg,
                        ),
                      }))
                    }
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
              ))}
            </div>

            <Input
              id="st-disc-id"
              label="Pertanyaan Diskusi (ID)"
              required
              value={storyForm.discussionId}
              onChange={(e) => setStoryForm((f) => ({ ...f, discussionId: e.target.value }))}
            />
            <Input
              id="st-disc-en"
              label="Discussion Prompt (EN)"
              required
              value={storyForm.discussionEn}
              onChange={(e) => setStoryForm((f) => ({ ...f, discussionEn: e.target.value }))}
            />

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button variant="outline" onClick={() => setStoryModalOpen(false)}>
                {isId ? "Batal" : "Cancel"}
              </Button>
              <Button type="submit" loading={saveStoryMutation.isPending}>
                {isId ? "Simpan Cerita" : "Save Story"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmationDialog
        open={!!deleteSoundTarget}
        title={isId ? "Hapus soal ini?" : "Delete this sound item?"}
        description={deleteSoundTarget?.labelId ?? ""}
        confirmLabel={isId ? "Hapus" : "Delete"}
        variant="danger"
        loading={deleteSoundMutation.isPending}
        onCancel={() => setDeleteSoundTarget(null)}
        onConfirm={() => {
          if (deleteSoundTarget) deleteSoundMutation.mutate(deleteSoundTarget.id);
        }}
      />

      <ConfirmationDialog
        open={!!deleteStoryTarget}
        title={isId ? "Hapus cerita ini?" : "Delete this story?"}
        description={deleteStoryTarget?.titleId ?? ""}
        confirmLabel={isId ? "Hapus" : "Delete"}
        variant="danger"
        loading={deleteStoryMutation.isPending}
        onCancel={() => setDeleteStoryTarget(null)}
        onConfirm={() => {
          if (deleteStoryTarget) deleteStoryMutation.mutate(deleteStoryTarget.id);
        }}
      />
    </div>
  );
}
