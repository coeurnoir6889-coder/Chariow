import { useState } from "react";
import { ArrowRight, Loader2, Plus, Trash2 } from "lucide-react";
import type { CountryCode, ProductIdea, WalletState } from "../types/app";
import { COUNTRY_LABELS, calculateIdeaScore, formatXof, makeId } from "../lib/format";
import { generateAiText } from "../lib/api";

interface ProductGeniusViewProps {
  ideas: ProductIdea[];
  onChangeIdeas: (ideas: ProductIdea[]) => void;
  onConvertToEbook: (idea: ProductIdea) => void;
  onConvertToCourse: (idea: ProductIdea) => void;
  onWalletUpdate: (w: WalletState) => void;
}

export default function ProductGeniusView({
  ideas,
  onChangeIdeas,
  onConvertToEbook,
  onConvertToCourse,
  onWalletUpdate,
}: ProductGeniusViewProps) {
  const [nicheQuery, setNicheQuery] = useState("");
  const [targetCountry, setTargetCountry] = useState<CountryCode>("BJ");
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newNiche, setNewNiche] = useState("");
  const [newFormat, setNewFormat] = useState<"ebook" | "course" | "template">("ebook");
  const [newPrice, setNewPrice] = useState(3500);
  const [newAdBudget, setNewAdBudget] = useState(15000);

  // Calculateur déterministe de seuil de rentabilité (0 crédit)
  const [calcPrice, setCalcPrice] = useState(5000);
  const [calcFeePct, setCalcFeePct] = useState(5);
  const [calcAdBudget, setCalcAdBudget] = useState(20000);
  const [calcTargetProfit, setCalcTargetProfit] = useState(100000);

  const netUnit = Math.max(1, calcPrice * (1 - calcFeePct / 100));
  const breakEvenSales = Math.ceil(calcAdBudget / netUnit);
  const targetSales = Math.ceil((calcAdBudget + calcTargetProfit) / netUnit);

  const handleAddIdea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: ProductIdea = {
      id: makeId("idea"),
      title: newTitle.trim(),
      niche: newNiche.trim() || "Général",
      targetCountry,
      format: newFormat,
      priceXof: Math.max(500, Number(newPrice) || 3000),
      adBudgetXof: Math.max(0, Number(newAdBudget) || 0),
      demandScore: 4,
      easeScore: 4,
      marginScore: 4,
      competitionScore: 3,
      angle: "",
      notes: "",
      status: "exploration",
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onChangeIdeas([item, ...ideas]);
    setNewTitle("");
    setNewNiche("");
  };

  const handleUpdateIdea = (id: string, patch: Partial<ProductIdea>) => {
    onChangeIdeas(ideas.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleDeleteIdea = (id: string) => {
    onChangeIdeas(ideas.filter((item) => item.id !== id));
  };

  const handleGenerateIdeas = async () => {
    if (!nicheQuery.trim() || loadingAi) return;
    setLoadingAi(true);
    setAiError(null);
    setAiResult(null);
    try {
      const res = await generateAiText({
        module: "product_genius",
        action: "ideation_produits",
        weight: "medium",
        prompt: `Propose 3 idées concrètes de produits numériques faciles à vendre sur Chariow en ${COUNTRY_LABELS[targetCountry]} dans la niche : "${nicheQuery}". Pour chaque idée, donne : titre accrocheur, format (ebook/formation/template), prix conseillé en FCFA, promesse principale et principale objection client à lever.`,
      });
      onWalletUpdate(res.wallet);
      setAiResult(res.text);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Échec de la génération.");
      const maybeWallet = (err as { wallet?: WalletState }).wallet;
      if (maybeWallet) onWalletUpdate(maybeWallet);
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top 2-col: AI brainstorm + Deterministic Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-[17px] font-semibold text-[#101828]">
              Recherche d'idées rentables
            </h2>
            <p className="mt-1 text-[13.5px] text-[#475467]">
              Décrivez une compétence ou une audience locale pour obtenir 3 concepts calibrés en FCFA.
            </p>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={nicheQuery}
                onChange={(e) => setNicheQuery(e.target.value)}
                placeholder="Ex. : cuisine maison, couture, Canva, élevage..."
                className="sm:col-span-2 h-11 px-3.5 rounded-lg border border-[#D0D5DD] text-[14px]"
              />
              <select
                value={targetCountry}
                onChange={(e) => setTargetCountry(e.target.value as CountryCode)}
                className="h-11 px-3 rounded-lg border border-[#D0D5DD] text-[14px] bg-white"
              >
                {Object.entries(COUNTRY_LABELS).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[12px] text-[#667085]">Coût : 2 crédits texte</span>
              <button
                onClick={handleGenerateIdeas}
                disabled={loadingAi || !nicheQuery.trim()}
                className="h-10 px-4 rounded-lg bg-[#0F766E] hover:bg-[#0D9488] disabled:opacity-45 text-white text-[13px] font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                {loadingAi && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Générer 3 idées</span>
              </button>
            </div>

            {aiError && (
              <p className="mt-4 text-[13px] text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3">
                {aiError}
              </p>
            )}
            {aiResult && (
              <div className="mt-4 bg-[#F7F8FA] border border-[#E4E7EC] rounded-lg p-4 text-[13.5px] text-[#101828] whitespace-pre-wrap leading-relaxed max-h-[260px] overflow-y-auto">
                {aiResult}
              </div>
            )}
          </div>
        </section>

        {/* Calculateur déterministe (0 crédit) */}
        <section className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-xl p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[17px] font-semibold text-[#101828]">Seuil de rentabilité</h2>
            <span className="text-[12px] text-[#667085]">0 crédit</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
            <label className="space-y-1">
              <span className="text-[#475467]">Prix de vente (FCFA)</span>
              <input
                type="number"
                value={calcPrice}
                onChange={(e) => setCalcPrice(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#475467]">Frais totaux (%)</span>
              <input
                type="number"
                value={calcFeePct}
                min={0}
                max={40}
                onChange={(e) => setCalcFeePct(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#475467]">Budget pub (FCFA)</span>
              <input
                type="number"
                value={calcAdBudget}
                onChange={(e) => setCalcAdBudget(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#475467]">Objectif bénéfice</span>
              <input
                type="number"
                value={calcTargetProfit}
                onChange={(e) => setCalcTargetProfit(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] font-mono tabular-nums"
              />
            </label>
          </div>
          <div className="mt-5 pt-4 border-t border-[#E4E7EC] grid grid-cols-3 gap-3">
            <div>
              <p className="text-[11.5px] text-[#667085]">Net / vente</p>
              <p className="mt-0.5 text-[14px] font-semibold font-mono tabular-nums text-[#101828]">
                {formatXof(netUnit)}
              </p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#667085]">Point mort</p>
              <p className="mt-0.5 text-[14px] font-semibold font-mono tabular-nums text-[#101828]">
                {breakEvenSales} ventes
              </p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#667085]">Pour l'objectif</p>
              <p className="mt-0.5 text-[14px] font-semibold font-mono tabular-nums text-[#0F766E]">
                {targetSales} ventes
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Add new idea form */}
      <form
        onSubmit={handleAddIdea}
        className="bg-white border border-[#E4E7EC] rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
      >
        <label className="md:col-span-4 space-y-1 text-[12.5px]">
          <span className="text-[#475467]">Nouvelle idée de produit</span>
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Titre du produit"
            className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-[13.5px]"
          />
        </label>
        <label className="md:col-span-2 space-y-1 text-[12.5px]">
          <span className="text-[#475467]">Niche</span>
          <input
            type="text"
            value={newNiche}
            onChange={(e) => setNewNiche(e.target.value)}
            placeholder="Ex. : Beauté"
            className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-[13.5px]"
          />
        </label>
        <label className="md:col-span-2 space-y-1 text-[12.5px]">
          <span className="text-[#475467]">Format</span>
          <select
            value={newFormat}
            onChange={(e) => setNewFormat(e.target.value as "ebook" | "course" | "template")}
            className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-[13.5px] bg-white"
          >
            <option value="ebook">Ebook</option>
            <option value="course">Formation</option>
            <option value="template">Modèles / Pack</option>
          </select>
        </label>
        <label className="md:col-span-2 space-y-1 text-[12.5px]">
          <span className="text-[#475467]">Prix (FCFA)</span>
          <input
            type="number"
            value={newPrice}
            onChange={(e) => setNewPrice(Number(e.target.value))}
            className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] font-mono tabular-nums text-[13.5px]"
          />
        </label>
        <button
          type="submit"
          className="md:col-span-2 h-10 px-4 rounded-lg bg-[#101828] hover:bg-[#1D2939] text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter</span>
        </button>
      </form>

      {/* Weighted Scoring Backlog */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[16px] font-semibold text-[#101828]">
            Matrice d'évaluation ({ideas.length})
          </h3>
          <span className="text-[12px] text-[#667085]">
            Pondération locale : demande 35 % · marge 25 % · facilité 25 % · concurrence 15 %
          </span>
        </div>

        {ideas.length === 0 ? (
          <div className="bg-white border border-[#E4E7EC] rounded-xl p-10 text-center text-[14px] text-[#667085]">
            Aucune idée enregistrée. Ajoutez votre première idée ci-dessus ou lancez une recherche IA.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {ideas.map((idea) => {
              const score = calculateIdeaScore(idea);
              return (
                <div
                  key={idea.id}
                  className="bg-white border border-[#E4E7EC] rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <p className="text-[12px] text-[#667085]">
                        {idea.format === "ebook"
                          ? "Ebook"
                          : idea.format === "course"
                          ? "Formation"
                          : "Pack modèles"}
                        {" · "}
                        {idea.niche}
                        {" · "}
                        {COUNTRY_LABELS[idea.targetCountry]}
                        {" · "}
                        <span className="font-mono tabular-nums">{formatXof(idea.priceXof)}</span>
                      </p>
                      <h4 className="mt-1 text-[16px] font-semibold text-[#101828]">
                        {idea.title}
                      </h4>
                      {idea.angle && (
                        <p className="mt-1 text-[13.5px] text-[#475467]">{idea.angle}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p className="text-[11px] text-[#667085]">Indice pondéré</p>
                        <p className="text-[20px] font-bold font-mono tabular-nums text-[#0F766E]">
                          {score}/100
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteIdea(idea.id)}
                        aria-label="Supprimer l'idée"
                        className="p-2 text-[#667085] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Interactive score selectors */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[#E4E7EC] text-[12.5px]">
                    {[
                      { key: "demandScore" as const, label: "Demande" },
                      { key: "marginScore" as const, label: "Marge" },
                      { key: "easeScore" as const, label: "Facilité" },
                      { key: "competitionScore" as const, label: "Concurrence (5=faible)" },
                    ].map((metric) => (
                      <label key={metric.key} className="space-y-1">
                        <span className="text-[#667085]">{metric.label}</span>
                        <select
                          value={idea[metric.key]}
                          onChange={(e) =>
                            handleUpdateIdea(idea.id, {
                              [metric.key]: Number(e.target.value),
                            })
                          }
                          className="w-full h-9 px-2.5 rounded-md border border-[#D0D5DD] bg-white font-mono tabular-nums"
                        >
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              {n} / 5
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      onClick={() => onConvertToEbook(idea)}
                      className="h-9 px-3.5 rounded-lg bg-[#F0FDFA] hover:bg-[#CCFBF1]/70 text-[#0F766E] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Créer dans EbookForge</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onConvertToCourse(idea)}
                      className="h-9 px-3.5 rounded-lg bg-[#F7F8FA] hover:bg-[#EFF1F5] border border-[#E4E7EC] text-[#101828] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Créer dans CourseBuilder</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
