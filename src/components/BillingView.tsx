import { useState } from "react";
import { Download, RefreshCw, ShieldAlert, Upload } from "lucide-react";
import type { AppData, CountryCode, WalletState } from "../types/app";
import {
  COUNTRY_LABELS,
  downloadTextFile,
  formatDateTime,
  formatShortDate,
  formatXof,
} from "../lib/format";
import {
  runExpirationCheck,
  simulateCancelSubscription,
  simulateLateGrace,
  simulatePackPurchase,
  simulatePlanRenewal,
} from "../lib/api";

interface BillingViewProps {
  data: AppData;
  wallet: WalletState | null;
  onWalletUpdate: (w: WalletState) => void;
  onChangeProfile: (profile: AppData["profile"]) => void;
  onRestoreData: (data: AppData) => void;
  onResetWorkspace: () => void;
}

const TEXT_PACKS = [
  { id: "text_50", label: "50 crédits texte", priceXof: 600, type: "Lot séparé · valable 12 mois (FEFO)" },
  { id: "text_100", label: "100 crédits texte", priceXof: 1000, type: "Lot séparé · valable 12 mois (FEFO)" },
  { id: "text_300", label: "300 crédits texte", priceXof: 2500, type: "Lot séparé · valable 12 mois (FEFO)" },
];

const STATUS_LABELS: Record<WalletState["subscriptionStatus"], string> = {
  active: "Actif",
  grace_period: "Retard de paiement (grâce 7 j)",
  cancelled: "Annulé (crédits inclus gelés 30 j)",
  read_only: "Lecture seule (grâce expirée)",
  expired: "Expiré (conservation 30 j terminée)",
};

export default function BillingView({
  data,
  wallet,
  onWalletUpdate,
  onChangeProfile,
  onRestoreData,
  onResetWorkspace,
}: BillingViewProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleRenew = async (planCode: "standard" | "premium") => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await simulatePlanRenewal(planCode);
      onWalletUpdate(res.wallet);
      const cap = planCode === "standard" ? 200 : 500;
      const alloc = planCode === "standard" ? 100 : 250;
      setNotice(
        `Renouvellement ${planCode === "standard" ? "Standard" : "Premium"} simulé : MIN(${res.kept ?? 0} + ${alloc}, ${cap}) = ${res.newBalance ?? res.wallet.text.subscription}` +
          (res.clipped ? ` · Surplus écrêté : ${res.clipped} crédit(s).` : ".")
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Erreur de simulation.");
    } finally {
      setBusy(false);
    }
  };

  const handleBuyPack = async (packId: string) => {
    setBusy(true);
    setNotice(null);
    try {
      const updated = await simulatePackPurchase(packId);
      onWalletUpdate(updated);
      setNotice("Lot texte ajouté dans la sous-poche « Achetés » (validité 12 mois, consommé en FEFO).");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Erreur de simulation.");
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const updated = await simulateCancelSubscription();
      onWalletUpdate(updated);
      setNotice(
        "Annulation volontaire simulée : vos crédits inclus sont gelés dès aujourd'hui et conservés 30 jours. Vos lots achetés restent utilisables."
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Erreur.");
    } finally {
      setBusy(false);
    }
  };

  const handleLateGrace = async (expiredGrace: boolean) => {
    setBusy(true);
    setNotice(null);
    try {
      const updated = await simulateLateGrace(expiredGrace);
      onWalletUpdate(updated);
      setNotice(
        expiredGrace
          ? "Simulation J+8 impayé : le compte passe en lecture seule (données et exports conservés)."
          : "Simulation retard de paiement : 7 jours de grâce d'accès accordés (distinct des 30 jours de conservation des crédits inclus)."
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Erreur.");
    } finally {
      setBusy(false);
    }
  };

  const handleExpireCheck = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await runExpirationCheck();
      onWalletUpdate(res.wallet);
      setNotice(
        `Contrôle d'expiration exécuté : ${res.expiredLots} lot(s) 12 mois expiré(s), ${res.expiredSubCredits} crédit(s) inclus expiré(s)` +
          (res.movedToReadOnly ? ", passage en lecture seule effectué." : ".")
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Erreur.");
    } finally {
      setBusy(false);
    }
  };

  const handleExportJson = () => {
    downloadTextFile(
      `atelier-createur-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(data, null, 2),
      "application/json;charset=utf-8"
    );
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as AppData;
      if (parsed && Array.isArray(parsed.ideas) && Array.isArray(parsed.contacts)) {
        onRestoreData(parsed);
        setNotice("Sauvegarde JSON restaurée avec succès.");
      } else {
        setNotice("Structure de fichier JSON non reconnue.");
      }
    } catch {
      setNotice("Lecture du fichier JSON impossible.");
    }
    e.target.value = "";
  };

  const totalCostXof = wallet
    ? wallet.usageLogs.reduce((s, l) => s + l.costXofEst, 0)
    : 0;

  const dailyUserPct = wallet ? Math.min(100, Math.round((wallet.dailyTextUsed / Math.max(1, wallet.dailyTextCap)) * 100)) : 0;
  const dailyGlobalPct = wallet ? Math.min(100, Math.round((wallet.dailyBudgetMicroUsdUsed / Math.max(1, wallet.dailyBudgetMicroUsdCap)) * 100)) : 0;
  const monthlyGlobalPct = wallet ? Math.min(100, Math.round((wallet.monthlyBudgetMicroUsdUsed / Math.max(1, wallet.monthlyBudgetMicroUsdCap)) * 100)) : 0;

  return (
    <div className="space-y-8">
      {/* Separate Wallets */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E4E7EC] rounded-xl p-6">
          <p className="text-[12.5px] text-[#667085]">Portefeuille TEXTE (indépendant)</p>
          <p className="mt-2 text-[28px] font-bold font-mono tabular-nums text-[#101828]">
            {wallet ? wallet.text.totalUsable : "—"} crédits utilisables
          </p>
          <div className="mt-4 pt-4 border-t border-[#E4E7EC] grid grid-cols-2 gap-4 text-[13px]">
            <div>
              <p className="text-[#667085]">Inclus abonnement</p>
              <p className="mt-0.5 font-semibold font-mono tabular-nums text-[#101828]">
                {wallet ? wallet.text.subscription : 0}
                {wallet?.subCreditsFrozen ? " (gelés)" : ""}
              </p>
              <p className="text-[11.5px] text-[#667085]">
                Plafond total : {wallet ? wallet.rolloverCap : 200}
              </p>
            </div>
            <div>
              <p className="text-[#667085]">Lots achetés (12 mois)</p>
              <p className="mt-0.5 font-semibold font-mono tabular-nums text-[#0F766E]">
                {wallet ? wallet.text.purchased : 0}
              </p>
              <p className="text-[11.5px] text-[#667085]">Priorité FEFO après abo</p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E4E7EC] rounded-xl p-6">
          <p className="text-[12.5px] text-[#667085]">Portefeuille IMAGE IA (séparé)</p>
          <p className="mt-2 text-[28px] font-bold font-mono tabular-nums text-[#101828]">
            {wallet?.imageAiEnabled ? `${wallet.image.total} crédits` : "Désactivé"}
          </p>
          <div className="mt-4 pt-4 border-t border-[#E4E7EC] grid grid-cols-2 gap-4 text-[13px]">
            <div>
              <p className="text-[#667085]">Inclus abonnement</p>
              <p className="mt-0.5 font-semibold font-mono tabular-nums text-[#101828]">0</p>
              <p className="text-[11.5px] text-[#667085]">Aucun crédit gratuit</p>
            </div>
            <div>
              <p className="text-[#667085]">Tarifs packs image</p>
              <p className="mt-0.5 font-semibold text-[#475467]">À définir</p>
              <p className="text-[11.5px] text-[#667085]">Après benchmark réel</p>
            </div>
          </div>
        </div>
      </section>

      {notice && (
        <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-xl p-4 text-[13px] text-[#0F766E]">
          {notice}
        </div>
      )}

      {/* Subscription Lifecycle: clear separation between 7d grace vs 30d retention */}
      {wallet && (
        <section className="bg-white border border-[#E4E7EC] rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-[#101828]">
                État de l'abonnement : {STATUS_LABELS[wallet.subscriptionStatus]}
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#667085]">
                Fournisseur IA actif : {wallet.aiProvider} · Les simulations ci-dessous restent locales avant connexion Chariow / Supabase.
              </p>
            </div>
            <span className="text-[12px] text-[#667085] font-mono tabular-nums">
              Fin de période : {formatShortDate(wallet.currentPeriodEnd)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
            <div className="rounded-lg border border-[#E4E7EC] bg-[#F7F8FA] p-4">
              <p className="font-semibold text-[#101828]">Retard de paiement · Grâce 7 jours</p>
              <p className="mt-1 text-[#475467]">
                En cas d'échéance impayée, l'accès reste maintenu 7 jours, puis bascule en <strong>lecture seule</strong> (consultation et exports conservés).
              </p>
              {wallet.accessGraceEnd && (
                <p className="mt-2 text-[12px] text-[#667085] font-mono tabular-nums">
                  Échéance grâce : {formatShortDate(wallet.accessGraceEnd)}
                </p>
              )}
            </div>
            <div className="rounded-lg border border-[#E4E7EC] bg-[#F7F8FA] p-4">
              <p className="font-semibold text-[#101828]">Annulation volontaire · Conservation 30 jours</p>
              <p className="mt-1 text-[#475467]">
                Dès la résiliation volontaire, les crédits inclus sont <strong>gelés immédiatement</strong> et conservés 30 jours pour une éventuelle réactivation.
              </p>
              {wallet.creditsRetentionEnd && (
                <p className="mt-2 text-[12px] text-[#667085] font-mono tabular-nums">
                  Fin de conservation : {formatShortDate(wallet.creditsRetentionEnd)}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleCancel}
              disabled={busy}
              className="h-9 px-3.5 rounded-lg border border-[#E4E7EC] bg-white hover:bg-[#F7F8FA] text-[12.5px] font-medium text-[#101828] disabled:opacity-45 cursor-pointer"
            >
              Simuler annulation (gel 30 j)
            </button>
            <button
              onClick={() => handleLateGrace(false)}
              disabled={busy}
              className="h-9 px-3.5 rounded-lg border border-[#E4E7EC] bg-white hover:bg-[#F7F8FA] text-[12.5px] font-medium text-[#101828] disabled:opacity-45 cursor-pointer"
            >
              Simuler impayé (grâce 7 j)
            </button>
            <button
              onClick={() => handleLateGrace(true)}
              disabled={busy}
              className="h-9 px-3.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[12.5px] font-medium text-[#991B1B] disabled:opacity-45 cursor-pointer"
            >
              Simuler J+8 (lecture seule)
            </button>
            <button
              onClick={handleExpireCheck}
              disabled={busy}
              className="h-9 px-3.5 rounded-lg border border-[#E4E7EC] bg-[#F7F8FA] hover:bg-[#EFF1F5] text-[12.5px] font-medium text-[#344054] disabled:opacity-45 cursor-pointer"
            >
              Vérifier expirations
            </button>
          </div>
        </section>
      )}

      {/* Plans */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[17px] font-semibold text-[#101828]">Abonnements mensuels</h2>
          <span className="text-[12px] text-[#667085]">
            Formule stricte : MIN(solde actuel + allocation, plafond)
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              code: "standard" as const,
              name: "Standard",
              price: 3000,
              monthly: 100,
              cap: 200,
              formula: "MIN(solde + 100, 200)",
              storage: "200 Mo",
              desc: "Pour démarrer et vendre ses premiers ebooks et formations.",
            },
            {
              code: "premium" as const,
              name: "Premium",
              price: 5000,
              monthly: 250,
              cap: 500,
              formula: "MIN(solde + 250, 500)",
              storage: "1 Go",
              desc: "Pour publier régulièrement et piloter plusieurs produits.",
            },
          ].map((plan) => {
            const active = wallet?.planCode === plan.code;
            return (
              <div
                key={plan.code}
                className={`bg-white rounded-xl p-6 border ${
                  active ? "border-[#0F766E]" : "border-[#E4E7EC]"
                } flex flex-col justify-between gap-5`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-[18px] font-bold text-[#101828]">{plan.name}</h3>
                    {active && (
                      <span className="text-[12px] font-medium text-[#0F766E]">Plan actif</span>
                    )}
                  </div>
                  <p className="mt-2 text-[24px] font-bold font-mono tabular-nums text-[#101828]">
                    {formatXof(plan.price)}
                    <span className="text-[13px] font-sans font-normal text-[#667085]"> / mois</span>
                  </p>
                  <p className="mt-1.5 text-[13px] text-[#475467]">{plan.desc}</p>
                  <ul className="mt-4 space-y-1.5 text-[13px] text-[#475467] tabular-nums">
                    <li>{plan.monthly} crédits texte inclus / mois</li>
                    <li>
                      Plafond total après renouvellement : <strong>{plan.cap}</strong> ({plan.formula})
                    </li>
                    <li>Stockage cible : {plan.storage} (Supabase Storage / R2)</li>
                    <li>0 crédit image inclus (portefeuille prépayé séparé)</li>
                  </ul>
                </div>
                <button
                  onClick={() => handleRenew(plan.code)}
                  disabled={busy}
                  className="h-10 px-4 rounded-lg bg-[#0F766E] hover:bg-[#0D9488] disabled:opacity-45 text-white text-[13px] font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Simuler renouvellement {plan.name}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Top-up Packs (Text only while Image AI is disabled) */}
      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold text-[#101828]">Packs de recharge séparés (validité 12 mois)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {TEXT_PACKS.map((pack) => (
            <div
              key={pack.id}
              className="bg-white border border-[#E4E7EC] rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-[14.5px] font-semibold text-[#101828]">{pack.label}</p>
                <p className="text-[11.5px] text-[#667085] mt-0.5">{pack.type}</p>
                <p className="mt-2 text-[17px] font-bold font-mono tabular-nums text-[#0F766E]">
                  {formatXof(pack.priceXof)}
                </p>
              </div>
              <button
                onClick={() => handleBuyPack(pack.id)}
                disabled={busy}
                className="h-9 px-3 rounded-lg bg-[#101828] hover:bg-[#1D2939] disabled:opacity-45 text-white text-[12.5px] font-medium cursor-pointer"
              >
                Ajouter un lot (aperçu)
              </button>
            </div>
          ))}
          <div className="bg-[#F7F8FA] border border-dashed border-[#D0D5DD] rounded-xl p-4 flex flex-col justify-between gap-3">
            <div>
              <p className="text-[14.5px] font-semibold text-[#344054]">Packs image IA</p>
              <p className="text-[11.5px] text-[#667085] mt-0.5">
                Désactivés tant que le coût réel du fournisseur image n'est pas validé.
              </p>
              <p className="mt-2 text-[13px] font-medium text-[#667085]">
                Tarifs à définir après benchmark réel
              </p>
            </div>
            <div className="h-9 px-3 rounded-lg border border-[#E4E7EC] bg-white text-[#667085] text-[12px] flex items-center justify-center">
              Éditeur classique actif (0 F)
            </div>
          </div>
        </div>
      </section>

      {/* Triple Budget Cap */}
      {wallet && (
        <section className="bg-white border border-[#E4E7EC] rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[16px] font-semibold text-[#101828]">Plafonds de dépenses IA (triple garde-fou)</h2>
            {wallet.monthlyAlertLevel !== "none" && (
              <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#B45309]">
                <ShieldAlert className="w-3.5 h-3.5" />
                {wallet.monthlyAlertLevel === "cap_100"
                  ? "Plafond mensuel atteint (100 %)"
                  : wallet.monthlyAlertLevel === "warn_80"
                  ? "Alerte budget mensuel (≥ 80 %)"
                  : "Suivi budget mensuel (≥ 50 %)"}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[12.5px]">
            {[
              {
                label: "Quota individuel texte / jour",
                value: `${wallet.dailyTextUsed} / ${wallet.dailyTextCap} crédits`,
                pct: dailyUserPct,
              },
              {
                label: "Plafond global / jour",
                value: `${(wallet.dailyBudgetMicroUsdUsed / 1_000_000).toFixed(4)} / ${(wallet.dailyBudgetMicroUsdCap / 1_000_000).toFixed(2)} $`,
                pct: dailyGlobalPct,
              },
              {
                label: "Plafond global / mois",
                value: `${(wallet.monthlyBudgetMicroUsdUsed / 1_000_000).toFixed(4)} / ${(wallet.monthlyBudgetMicroUsdCap / 1_000_000).toFixed(2)} $`,
                pct: monthlyGlobalPct,
              },
            ].map((bar) => (
              <div key={bar.label} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#475467]">{bar.label}</span>
                  <span className="font-mono tabular-nums text-[#101828]">{bar.value}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#EFF1F5] overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      bar.pct >= 100
                        ? "bg-[#B91C1C]"
                        : bar.pct >= 80
                        ? "bg-[#D97706]"
                        : "bg-[#0F766E]"
                    }`}
                    style={{ width: `${bar.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Credit Lots (FEFO 12 months) */}
      <section className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC] flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[15px] font-semibold text-[#101828]">
            Lots de crédits achetés (ordre FEFO · 12 mois)
          </h3>
          <span className="text-[12px] text-[#667085]">
            Les plus proches de l'expiration sont consommés en premier
          </span>
        </div>
        {!wallet || wallet.lots.length === 0 ? (
          <p className="p-6 text-[13.5px] text-[#667085]">Aucun lot acheté actif.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px] min-w-[560px]">
              <thead className="bg-[#F7F8FA] text-[#475467] text-left">
                <tr>
                  <th className="py-2.5 px-5 font-medium">Lot</th>
                  <th className="py-2.5 px-3 font-medium">Type</th>
                  <th className="py-2.5 px-3 font-medium text-right">Restant / Initial</th>
                  <th className="py-2.5 px-3 font-medium">Expiration</th>
                  <th className="py-2.5 px-4 font-medium text-right">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {wallet.lots.map((lot) => (
                  <tr key={lot.id}>
                    <td className="py-2.5 px-5 text-[#101828]">
                      <span className="font-medium">{lot.label}</span>
                      <span className="ml-2 text-[11px] text-[#667085] font-mono">{lot.id}</span>
                    </td>
                    <td className="py-2.5 px-3 text-[#475467]">
                      {lot.creditType === "text" ? "Texte" : "Image"}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#101828]">
                      {lot.remainingAmount} / {lot.initialAmount}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-[#475467]">
                      {formatShortDate(lot.expiresAt)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-[#475467]">
                      {lot.status === "active"
                        ? "Actif"
                        : lot.status === "exhausted"
                        ? "Épuisé"
                        : "Expiré"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Profile & Backup */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#E4E7EC] rounded-xl p-6 space-y-3 text-[13px]">
          <h3 className="text-[16px] font-semibold text-[#101828]">Profil créateur</h3>
          <label className="block space-y-1">
            <span className="text-[#475467]">Nom affiché</span>
            <input
              type="text"
              value={data.profile.displayName}
              onChange={(e) =>
                onChangeProfile({ ...data.profile, displayName: e.target.value })
              }
              className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD]"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-[#475467]">Pays principal</span>
              <select
                value={data.profile.country}
                onChange={(e) =>
                  onChangeProfile({ ...data.profile, country: e.target.value as CountryCode })
                }
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] bg-white"
              >
                {Object.entries(COUNTRY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[#475467]">Boutique Chariow</span>
              <input
                type="url"
                value={data.profile.chariowStoreUrl}
                onChange={(e) =>
                  onChangeProfile({ ...data.profile, chariowStoreUrl: e.target.value })
                }
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD]"
              />
            </label>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#E4E7EC] rounded-xl p-6 flex flex-col justify-between gap-4 text-[13px]">
          <div>
            <h3 className="text-[16px] font-semibold text-[#101828]">Sauvegarde & export</h3>
            <p className="mt-1 text-[#475467]">
              Exportez l'intégralité de vos idées, ebooks, formations, contacts et finances en JSON local à tout moment.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleExportJson}
              className="h-10 px-4 rounded-lg bg-[#0F766E] text-white font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Exporter JSON</span>
            </button>
            <label className="h-10 px-4 rounded-lg border border-[#E4E7EC] bg-[#F7F8FA] text-[#101828] font-medium inline-flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Restaurer</span>
              <input type="file" accept="application/json" className="hidden" onChange={handleImportJson} />
            </label>
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="h-10 px-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] font-medium cursor-pointer"
              >
                Réinitialiser
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    onResetWorkspace();
                    setConfirmReset(false);
                    setNotice("Données locales réinitialisées.");
                  }}
                  className="h-10 px-3 rounded-lg bg-[#B91C1C] text-white font-medium cursor-pointer"
                >
                  Confirmer la suppression
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="h-10 px-3 rounded-lg border border-[#E4E7EC] bg-white text-[#344054] font-medium cursor-pointer"
                >
                  Annuler
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* AI Cost Logs */}
      <section className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC] flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[15px] font-semibold text-[#101828]">
            Suivi des coûts IA ({wallet?.usageLogs.length ?? 0} appels)
          </h3>
          <span className="text-[12.5px] text-[#667085] font-mono tabular-nums">
            Coût cumulé estimé : {totalCostXof.toFixed(2)} FCFA
          </span>
        </div>
        {!wallet || wallet.usageLogs.length === 0 ? (
          <p className="p-6 text-[13.5px] text-[#667085]">
            Aucun appel IA effectué durant cette session. Les générations réelles apparaîtront ici avec leur consommation exacte.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px] min-w-[580px]">
              <thead className="bg-[#F7F8FA] text-[#475467] text-left">
                <tr>
                  <th className="py-2.5 px-5 font-medium">Date</th>
                  <th className="py-2.5 px-3 font-medium">Module</th>
                  <th className="py-2.5 px-3 font-medium">Modèle</th>
                  <th className="py-2.5 px-3 font-medium text-right">Tokens (E/S)</th>
                  <th className="py-2.5 px-3 font-medium text-right">Coût est.</th>
                  <th className="py-2.5 px-4 font-medium text-right">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {wallet.usageLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 px-5 text-[#667085] whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-[#101828]">{log.module}</td>
                    <td className="py-2.5 px-3 text-[#475467] font-mono">{log.model}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#475467]">
                      {log.inputTokens}/{log.outputTokens}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#101828]">
                      {log.costXofEst.toFixed(2)} F
                    </td>
                    <td className="py-2.5 px-4 text-right text-[#475467]">
                      {log.status === "succeeded" ? "Facturé" : "Remboursé"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Credit Ledger */}
      <section className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC]">
          <h3 className="text-[15px] font-semibold text-[#101828]">
            Grand livre des crédits (journal immuable)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[12.5px] min-w-[540px]">
            <thead className="bg-[#F7F8FA] text-[#475467] text-left">
              <tr>
                <th className="py-2.5 px-5 font-medium">Date</th>
                <th className="py-2.5 px-3 font-medium">Portefeuille</th>
                <th className="py-2.5 px-3 font-medium">Sous-poche</th>
                <th className="py-2.5 px-3 font-medium">Opération</th>
                <th className="py-2.5 px-4 font-medium text-right">Variation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {(wallet?.ledger ?? []).map((row) => (
                <tr key={row.id}>
                  <td className="py-2.5 px-5 text-[#667085] whitespace-nowrap">
                    {formatDateTime(row.createdAt)}
                  </td>
                  <td className="py-2.5 px-3 text-[#101828]">
                    {row.creditType === "text" ? "Texte" : "Image"}
                  </td>
                  <td className="py-2.5 px-3 text-[#475467]">
                    {row.bucket === "subscription" ? "Abonnement" : "Achetés"}
                  </td>
                  <td className="py-2.5 px-3 text-[#475467]">{row.note}</td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono tabular-nums font-medium ${
                      row.delta >= 0 ? "text-[#15803D]" : "text-[#B91C1C]"
                    }`}
                  >
                    {row.delta >= 0 ? "+" : ""}
                    {row.delta}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
