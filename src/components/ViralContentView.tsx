import { useState } from "react";
import { Check, Copy, Loader2, Plus, Trash2 } from "lucide-react";
import type { ContentPost, SocialChannel, WalletState } from "../types/app";
import { formatShortDate, makeId } from "../lib/format";
import { generateAiText } from "../lib/api";

interface ViralContentViewProps {
  posts: ContentPost[];
  defaultChariowUrl: string;
  onChangePosts: (posts: ContentPost[]) => void;
  onWalletUpdate: (w: WalletState) => void;
}

const CHANNEL_LABELS: Record<SocialChannel, string> = {
  whatsapp: "WhatsApp Statut",
  facebook: "Facebook",
  tiktok: "TikTok",
  instagram: "Instagram",
};

const FRAMEWORKS: Record<string, string> = {
  PAS: "Problème → Agitation → Solution (+ lien Chariow)",
  AIDA: "Attention → Intérêt → Désir → Action",
  Storytelling: "Situation initiale → Déclic → Méthode → Offre",
  "Preuve sociale": "Résultat client → Ce qui a changé → Appel à l'action",
};

export default function ViralContentView({
  posts,
  defaultChariowUrl,
  onChangePosts,
  onWalletUpdate,
}: ViralContentViewProps) {
  const [filterChannel, setFilterChannel] = useState<SocialChannel | "all">("all");
  const [channel, setChannel] = useState<SocialChannel>("whatsapp");
  const [framework, setFramework] = useState("PAS");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [chariowLink, setChariowLink] = useState(defaultChariowUrl);
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().slice(0, 10));
  const [topic, setTopic] = useState("");
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visiblePosts =
    filterChannel === "all" ? posts : posts.filter((p) => p.channel === filterChannel);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const finalBody =
      chariowLink.trim() && !body.includes(chariowLink.trim())
        ? `${body.trim()}\n\nCommander ici : ${chariowLink.trim()}`
        : body.trim();
    const item: ContentPost = {
      id: makeId("post"),
      channel,
      framework,
      title: title.trim(),
      body: finalBody,
      chariowLink: chariowLink.trim(),
      scheduledDate,
      status: "pret",
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onChangePosts([item, ...posts]);
    setTitle("");
    setBody("");
    setTopic("");
  };

  const handleGenerateAi = async () => {
    if (!topic.trim() || loadingAi) return;
    setLoadingAi(true);
    setAiError(null);
    try {
      const res = await generateAiText({
        module: "viral_content",
        action: `post_${channel}`,
        weight: "light",
        prompt: `Rédige un contenu pour ${CHANNEL_LABELS[channel]} utilisant la structure ${framework} (${FRAMEWORKS[framework]}). Sujet / produit : "${topic}". Lien Chariow à inclure à la fin : ${chariowLink || "non précisé"}. Ton naturel, direct, adapté au public francophone d'Afrique de l'Ouest.`,
      });
      onWalletUpdate(res.wallet);
      setBody(res.text);
      if (!title.trim()) setTitle(topic.trim().slice(0, 60));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Échec de génération.");
      const maybeWallet = (err as { wallet?: WalletState }).wallet;
      if (maybeWallet) onWalletUpdate(maybeWallet);
    } finally {
      setLoadingAi(false);
    }
  };

  const handleCopy = (post: ContentPost) => {
    navigator.clipboard.writeText(post.body).catch(() => {});
    setCopiedId(post.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleApplyTemplate = (fw: string) => {
    setFramework(fw);
    if (!body.trim()) {
      setBody(
        `[Accroche courte]\n\n[Problème vécu par votre audience]\n\n[Votre solution concrète en une phrase]\n\nDisponible sur ma boutique : ${chariowLink}`
      );
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Composer */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[17px] font-semibold text-[#101828]">Nouveau contenu</h2>
            <span className="text-[12px] text-[#667085] tabular-nums">
              {body.length} caractères
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[13px]">
            <label className="space-y-1">
              <span className="text-[#475467]">Canal</span>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as SocialChannel)}
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] bg-white"
              >
                {Object.entries(CHANNEL_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[#475467]">Structure</span>
              <select
                value={framework}
                onChange={(e) => setFramework(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] bg-white"
              >
                {Object.keys(FRAMEWORKS).map((fw) => (
                  <option key={fw} value={fw}>
                    {fw}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[#475467]">Date prévue</span>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD]"
              />
            </label>
          </div>

          <div className="p-3.5 rounded-lg bg-[#F7F8FA] border border-[#E4E7EC] space-y-2.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-[#101828]">Aide à la rédaction IA (optionnel)</span>
              <span className="text-[#667085]">1 crédit texte</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ex. : Promouvoir mon ebook WhatsApp à 3 500 FCFA"
                className="flex-1 h-10 px-3 rounded-lg border border-[#D0D5DD] bg-white text-[13.5px]"
              />
              <button
                type="button"
                onClick={handleGenerateAi}
                disabled={loadingAi || !topic.trim()}
                className="h-10 px-4 rounded-lg bg-[#0F766E] hover:bg-[#0D9488] disabled:opacity-45 text-white text-[13px] font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                {loadingAi && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Rédiger</span>
              </button>
            </div>
            {aiError && <p className="text-[12.5px] text-[#B91C1C]">{aiError}</p>}
          </div>

          <label className="block space-y-1 text-[13px]">
            <span className="text-[#475467]">Titre interne</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. : Script TikTok lancement vendredi"
              className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-[14px]"
            />
          </label>

          <label className="block space-y-1 text-[13px]">
            <span className="text-[#475467]">Texte du post / script</span>
            <textarea
              rows={6}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Écrivez votre publication ici ou utilisez un modèle à droite..."
              className="w-full p-3 rounded-lg border border-[#D0D5DD] text-[14px] leading-relaxed"
            />
          </label>

          <label className="block space-y-1 text-[13px]">
            <span className="text-[#475467]">Lien produit Chariow (ajouté automatiquement)</span>
            <input
              type="url"
              value={chariowLink}
              onChange={(e) => setChariowLink(e.target.value)}
              placeholder="https://votre-boutique.chariow.com"
              className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-[13.5px]"
            />
          </label>

          <button
            type="submit"
            disabled={!title.trim() || !body.trim()}
            className="h-10 px-5 rounded-lg bg-[#101828] hover:bg-[#1D2939] disabled:opacity-45 text-white text-[13px] font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Enregistrer dans le calendrier</span>
          </button>
        </form>

        {/* Deterministic Structures */}
        <aside className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] font-semibold text-[#101828]">Structures prêtes</h3>
            <span className="text-[12px] text-[#667085]">0 crédit</span>
          </div>
          <div className="divide-y divide-[#E4E7EC]">
            {Object.entries(FRAMEWORKS).map(([fw, desc]) => (
              <div key={fw} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                <div>
                  <p className="text-[14px] font-semibold text-[#101828]">{fw}</p>
                  <p className="text-[12.5px] text-[#475467] mt-0.5">{desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleApplyTemplate(fw)}
                  className="text-[12.5px] font-medium text-[#0F766E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Appliquer
                </button>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* Editorial Calendar List */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-[16px] font-semibold text-[#101828]">
            Calendrier éditorial ({visiblePosts.length})
          </h3>
          <div className="flex items-center gap-1 p-1 bg-[#EFF1F5] rounded-lg overflow-x-auto no-scrollbar">
            {(["all", "whatsapp", "facebook", "tiktok", "instagram"] as const).map((ch) => (
              <button
                key={ch}
                onClick={() => setFilterChannel(ch)}
                className={`px-3 py-1.5 rounded-md text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filterChannel === ch
                    ? "bg-white text-[#101828] shadow-sm"
                    : "text-[#475467] hover:text-[#101828]"
                }`}
              >
                {ch === "all" ? "Tous" : CHANNEL_LABELS[ch]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visiblePosts.map((post) => (
            <article
              key={post.id}
              className="bg-white border border-[#E4E7EC] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-[12px] text-[#667085]">
                  {CHANNEL_LABELS[post.channel]} · {post.framework} · {formatShortDate(post.scheduledDate)}
                </p>
                <h4 className="mt-1 text-[15px] font-semibold text-[#101828]">{post.title}</h4>
                <p className="mt-2 text-[13.5px] text-[#475467] whitespace-pre-wrap line-clamp-5">
                  {post.body}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[#E4E7EC]">
                <button
                  onClick={() => handleCopy(post)}
                  className="text-[12.5px] font-medium text-[#0F766E] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedId === post.id ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Texte copié
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copier pour publier
                    </>
                  )}
                </button>
                <button
                  onClick={() => onChangePosts(posts.filter((p) => p.id !== post.id))}
                  aria-label="Supprimer le contenu"
                  className="p-1.5 text-[#667085] hover:text-[#B91C1C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
