import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  Image as ImageIcon,
  Lightbulb,
  LineChart,
  Megaphone,
  UserCheck,
  Users,
} from "lucide-react";
import type { AppData, ModuleId, WalletState } from "../types/app";
import { COUNTRY_LABELS, formatXof } from "../lib/format";

interface DashboardViewProps {
  data: AppData;
  wallet: WalletState | null;
  onNavigate: (m: ModuleId) => void;
}

const STUDIO_STAGE_URL = "/src/assets/images/mockup_desk_stage_1797706862556.jpg";

export default function DashboardView({
  data,
  wallet,
  onNavigate,
}: DashboardViewProps) {
  const grossIncome = data.financeEntries
    .filter((e) => e.entryType === "income")
    .reduce((sum, e) => sum + e.amountXof, 0);
  const totalFees = data.financeEntries.reduce((sum, e) => sum + e.feesXof, 0);
  const totalExpenses = data.financeEntries
    .filter((e) => e.entryType === "expense")
    .reduce((sum, e) => sum + e.amountXof, 0);
  const netProfit = grossIncome - totalFees - totalExpenses;

  const moduleShortcuts: Array<{
    id: ModuleId;
    title: string;
    desc: string;
    meta: string;
    icon: typeof Lightbulb;
  }> = [
    {
      id: "product_genius",
      title: "ProductGenius",
      desc: "Valider une idée et calculer son seuil de rentabilité.",
      meta: `${data.ideas.length} idées`,
      icon: Lightbulb,
    },
    {
      id: "viral_content",
      title: "ViralContent",
      desc: "Posts Facebook, TikTok, Instagram et statuts WhatsApp.",
      meta: `${data.posts.length} contenus`,
      icon: Megaphone,
    },
    {
      id: "ebook_forge",
      title: "EbookForge",
      desc: "Structurer un guide et exporter le PDF prêt pour Chariow.",
      meta: `${data.ebooks.length} livres`,
      icon: BookOpen,
    },
    {
      id: "course_builder",
      title: "CourseBuilder",
      desc: "Construire les modules, scripts et fiches de formation.",
      meta: `${data.courses.length} formations`,
      icon: GraduationCap,
    },
    {
      id: "image_studio",
      title: "Studio d'images & Mockups",
      desc: "Couvertures, badges FCFA et retouches IA séparées.",
      meta: `${data.studioAssets.length} créations`,
      icon: ImageIcon,
    },
    {
      id: "client_loop",
      title: "ClientLoop",
      desc: "Base clients unifiée et relances WhatsApp directes.",
      meta: `${data.contacts.length} contacts`,
      icon: Users,
    },
    {
      id: "student_track",
      title: "StudentTrack",
      desc: "Progression des élèves par module et accompagnement.",
      meta: `${data.enrollments.length} inscrits`,
      icon: UserCheck,
    },
    {
      id: "profit_board",
      title: "ProfitBoard",
      desc: "Revenus, frais Chariow, publicités et marge nette.",
      meta: formatXof(netProfit),
      icon: LineChart,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Banner Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-xl p-6 lg:p-8 flex flex-col justify-between">
          <div>
            <p className="text-[12.5px] text-[#667085]">
              {COUNTRY_LABELS[data.profile.country]} · Compagnon Chariow
            </p>
            <h2 className="mt-2 text-[24px] lg:text-[30px] font-bold tracking-tight text-[#101828] leading-tight">
              Bonjour {data.profile.displayName.split(" ")[0]}, pilotez vos produits numériques.
            </h2>
            <p className="mt-3 text-[15px] text-[#475467] leading-relaxed max-w-[54ch]">
              De l'idée jusqu'au bénéfice net en FCFA : préparez vos ebooks, formations et visuels avant la mise en ligne sur Chariow, puis suivez vos clients et élèves.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate("ebook_forge")}
              className="h-10 px-5 rounded-lg bg-[#0F766E] hover:bg-[#0D9488] text-white text-[13.5px] font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Ouvrir EbookForge</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate("image_studio")}
              className="h-10 px-5 rounded-lg bg-[#F7F8FA] hover:bg-[#EFF1F5] border border-[#E4E7EC] text-[#101828] text-[13.5px] font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Créer un visuel</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-xl overflow-hidden border border-[#E4E7EC] min-h-[210px] bg-[#E8ECE9]">
          <img
            src={STUDIO_STAGE_URL}
            alt="Espace de création de produits numériques"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101828]/80 via-[#101828]/35 to-transparent flex flex-col justify-end p-6">
            <p className="text-[12px] text-white/80">Éditeur sans IA inclus</p>
            <p className="mt-1 text-[18px] font-semibold text-white">
              Studio d'images & Mockups Chariow
            </p>
            <button
              onClick={() => onNavigate("image_studio")}
              className="mt-3 self-start text-[13px] font-medium text-white underline underline-offset-4 hover:text-[#CCFBF1] transition-colors cursor-pointer"
            >
              Créer une couverture (0 crédit)
            </button>
          </div>
        </div>
      </section>

      {/* 4-column KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4E7EC] rounded-xl p-5">
          <p className="text-[12.5px] text-[#667085]">Bénéfice net estimé</p>
          <p className={`mt-2 text-[22px] font-bold font-mono tabular-nums ${netProfit >= 0 ? "text-[#101828]" : "text-[#B91C1C]"}`}>
            {formatXof(netProfit)}
          </p>
          <p className="mt-1 text-[12px] text-[#667085] tabular-nums">
            CA brut : {formatXof(grossIncome)}
          </p>
        </div>

        <button
          onClick={() => onNavigate("billing")}
          className="text-left bg-white border border-[#E4E7EC] rounded-xl p-5 hover:border-[#0F766E]/40 transition-colors cursor-pointer"
        >
          <p className="text-[12.5px] text-[#667085]">Crédits texte utilisables</p>
          <p className="mt-2 text-[22px] font-bold font-mono tabular-nums text-[#101828]">
            {wallet ? wallet.text.totalUsable : "—"}
          </p>
          <p className="mt-1 text-[12px] text-[#667085] tabular-nums">
            {wallet
              ? wallet.subCreditsFrozen
                ? `${wallet.text.purchased} achetés · ${wallet.text.subscription} gelés`
                : `${wallet.text.usableSubscription} abo · ${wallet.text.purchased} achetés`
              : "Chargement"}
          </p>
        </button>

        <button
          onClick={() => onNavigate("billing")}
          className="text-left bg-white border border-[#E4E7EC] rounded-xl p-5 hover:border-[#0F766E]/40 transition-colors cursor-pointer"
        >
          <p className="text-[12.5px] text-[#667085]">Images IA (séparé)</p>
          <p className="mt-2 text-[22px] font-bold font-mono tabular-nums text-[#101828]">
            {wallet ? (wallet.imageAiEnabled ? wallet.image.total : "Désactivé") : "—"}
          </p>
          <p className="mt-1 text-[12px] text-[#667085]">
            {wallet?.imageAiEnabled ? "Portefeuille prépayé" : "0 inclus · éditeur actif"}
          </p>
        </button>

        <button
          onClick={() => onNavigate("student_track")}
          className="text-left bg-white border border-[#E4E7EC] rounded-xl p-5 hover:border-[#0F766E]/40 transition-colors cursor-pointer"
        >
          <p className="text-[12.5px] text-[#667085]">Contacts & élèves</p>
          <p className="mt-2 text-[22px] font-bold font-mono tabular-nums text-[#101828]">
            {data.contacts.length}
          </p>
          <p className="mt-1 text-[12px] text-[#667085] tabular-nums">
            {data.enrollments.length} inscriptions actives
          </p>
        </button>
      </section>

      {/* 8 Modules Grid */}
      <section>
        <div className="flex items-end justify-between mb-4">
          <h3 className="text-[18px] font-semibold text-[#101828]">Vos huit modules</h3>
          <span className="text-[12.5px] text-[#667085]">Calculs et exports locaux · 0 crédit</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {moduleShortcuts.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                onClick={() => onNavigate(mod.id)}
                className="text-left bg-white border border-[#E4E7EC] rounded-xl p-5 hover:border-[#0F766E]/50 transition-colors flex flex-col justify-between min-h-[144px] cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Icon className="w-5 h-5 text-[#0F766E]" strokeWidth={1.85} />
                    <span className="text-[12px] text-[#667085] tabular-nums">{mod.meta}</span>
                  </div>
                  <h4 className="mt-3.5 text-[15px] font-semibold text-[#101828]">
                    {mod.title}
                  </h4>
                  <p className="mt-1 text-[13px] text-[#475467] leading-snug">
                    {mod.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Companion Workflow strip */}
      <section className="bg-white border border-[#E4E7EC] rounded-xl p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-[#E4E7EC]">
          <div className="pt-0">
            <p className="text-[12px] font-medium text-[#0F766E]">01. Avant la vente</p>
            <p className="mt-1 text-[14px] font-semibold text-[#101828]">
              Créer des produits prêts à publier
            </p>
            <p className="mt-1 text-[13px] text-[#475467]">
              Idées validées, ebooks PDF, programmes de formation et couvertures optimisées pour mobile.
            </p>
          </div>
          <div className="pt-4 md:pt-0 md:pl-6">
            <p className="text-[12px] font-medium text-[#0F766E]">02. Encaissement via Chariow</p>
            <p className="mt-1 text-[14px] font-semibold text-[#101828]">
              Conservez votre boutique actuelle
            </p>
            <p className="mt-1 text-[13px] text-[#475467]">
              Atelier Créateur ne remplace pas Chariow : vous gardez vos paiements Mobile Money et livraisons automatiques.
            </p>
          </div>
          <div className="pt-4 md:pt-0 md:pl-6">
            <p className="text-[12px] font-medium text-[#0F766E]">03. Après la vente</p>
            <p className="mt-1 text-[14px] font-semibold text-[#101828]">
              Fidéliser et mesurer la vraie marge
            </p>
            <p className="mt-1 text-[13px] text-[#475467]">
              Importez vos ventes CSV, relancez sur WhatsApp et suivez votre bénéfice net réel en FCFA.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
