"use client";

import { useState, useMemo, useEffect } from "react";
import {
  calculateMinSalePriceWithLoans,
  calculateSaleProceeds,
} from "@/lib/calculator";
import { T, DEFAULT_LOAN, DEFAULT_VALUES } from "@/lib/config";

const inputClass =
  "mt-1 block w-full rounded-lg border border-zinc-700/60 bg-zinc-800/60 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 shadow-sm transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500";

const labelClass = "block text-xs font-medium text-zinc-400 uppercase tracking-wide";

function formatEuro(value) {
  if (value == null || isNaN(value)) return "-";
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value);
}

// Deducted amounts read as "- 1 234 €", but a zero deduction stays plain "0 €".
function formatDeduction(value) {
  if (!value || Math.round(value) === 0) return formatEuro(0);
  return `- ${formatEuro(value)}`;
}

function SectionHeader({ label }) {
  return (
    <h2 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-zinc-400">
      <span className="h-px flex-1 bg-zinc-800" />
      {label}
      <span className="h-px flex-1 bg-zinc-800" />
    </h2>
  );
}

function StatRow({ label, value }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-sm text-zinc-400">{label}</span>
      <span className="text-sm font-semibold tabular-nums text-zinc-100">{value}</span>
    </div>
  );
}

function ResultPanel({ result, t }) {
  if (!result) {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-zinc-800/30 p-8">
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800 text-zinc-500">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M9 7h6m0 10v-3m-3 3v-6m-5 9h10a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
        <p className="text-center text-sm text-zinc-500">{t.emptyResult}</p>
      </div>
    );
  }

  const { minSalePrice, remainingLoan, totalInterestPaid, agentFees, loansBreakdown } = result;
  const capitalRepaid = loansBreakdown.reduce((sum, l) => sum + (l.amount - l.remaining), 0);
  const netRecovered = minSalePrice - agentFees - remainingLoan;

  const pctRemaining = (remainingLoan / minSalePrice) * 100;
  const pctAgent = (agentFees / minSalePrice) * 100;
  const pctNet = (netRecovered / minSalePrice) * 100;

  return (
    <div className="flex h-full flex-col gap-5">
      <div className="rounded-xl bg-gradient-to-br from-indigo-500/10 to-violet-500/10 p-4 ring-1 ring-indigo-500/20">
        <p className="text-xs font-medium uppercase tracking-wider text-indigo-400">
          {t.minSalePrice}
        </p>
        <p className="mt-1 text-3xl font-bold tracking-tight text-white">
          {formatEuro(minSalePrice)}
        </p>
      </div>

      <div className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          {t.breakdown}
        </p>
        <div className="flex h-7 overflow-hidden rounded-lg">
          <div
            className="flex shrink-0 items-center justify-center bg-amber-500/70 text-[10px] font-semibold text-amber-100 transition-all"
            style={{ width: `${pctRemaining}%` }}
            title={t.tooltipRemaining(formatEuro(remainingLoan))}
          >
            {pctRemaining > 14 && t.barMortgage}
          </div>
          <div
            className="flex shrink-0 items-center justify-center bg-rose-500/70 text-[10px] font-semibold text-rose-100 transition-all"
            style={{ width: `${pctAgent}%` }}
            title={t.tooltipAgent(formatEuro(agentFees))}
          >
            {pctAgent > 14 && t.barAgent}
          </div>
          <div
            className="flex shrink-0 items-center justify-center bg-emerald-500/70 text-[10px] font-semibold text-emerald-100 transition-all"
            style={{ width: `${pctNet}%` }}
            title={t.tooltipNet(formatEuro(netRecovered))}
          >
            {pctNet > 14 && t.barYou}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-1">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="inline-block h-2 w-2 shrink-0 rounded-sm bg-amber-500/70" />
            <span>{t.remainingMortgage}</span>
            <span className="ml-auto font-medium text-zinc-300">{formatEuro(remainingLoan)}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="inline-block h-2 w-2 shrink-0 rounded-sm bg-rose-500/70" />
            <span>{t.agentFees}</span>
            <span className="ml-auto font-medium text-zinc-300">{formatEuro(agentFees)}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="inline-block h-2 w-2 shrink-0 rounded-sm bg-emerald-500/70" />
            <span>{t.netRecovered}</span>
            <span className="ml-auto font-medium text-zinc-300">{formatEuro(netRecovered)}</span>
          </div>
        </div>
      </div>

      <div className="space-y-0.5 border-t border-zinc-800 pt-4">
        <StatRow label={t.interestPaid} value={formatEuro(totalInterestPaid)} />
        <StatRow label={t.capitalRepaid} value={formatEuro(capitalRepaid)} />
      </div>
    </div>
  );
}

function SaleSimulatorCard({ result, salePrice, outcome, onChange, onUseBreakEven, t }) {
  // Compare on displayed (whole euro) values so a rounding cent doesn't read as a loss.
  const roundedGain = outcome ? Math.round(outcome.netGain) : 0;
  const isShortfall = outcome ? outcome.netProceeds < 0 : false;

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <SectionHeader label={t.ifISellAt} />

      <label className="block">
        <span className={labelClass}>{t.salePriceLabel}</span>
        <input
          type="number"
          min="0"
          step="1000"
          value={salePrice ?? ""}
          onChange={onChange}
          placeholder={result ? String(Math.round(result.minSalePrice)) : ""}
          className={inputClass}
        />
      </label>

      {result && (
        <button
          type="button"
          onClick={onUseBreakEven}
          className="mt-2 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-300 transition hover:border-indigo-500/50 hover:bg-zinc-700 hover:text-white"
        >
          {t.useBreakEven}
        </button>
      )}

      {!outcome ? (
        <p className="mt-4 text-sm text-zinc-500">{t.saleHint}</p>
      ) : (
        <div className="mt-4 space-y-4">
          <div
            className={`rounded-xl p-4 ring-1 ${
              isShortfall
                ? "bg-gradient-to-br from-rose-500/10 to-orange-500/10 ring-rose-500/20"
                : "bg-gradient-to-br from-emerald-500/10 to-teal-500/10 ring-emerald-500/20"
            }`}
          >
            <p
              className={`text-xs font-medium uppercase tracking-wider ${
                isShortfall ? "text-rose-400" : "text-emerald-400"
              }`}
            >
              {t.inYourAccount}
            </p>
            <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums text-white">
              {formatEuro(outcome.netProceeds)}
            </p>
            {isShortfall && (
              <p className="mt-1 text-xs text-rose-300">
                {t.saleShortfall(formatEuro(-outcome.netProceeds))}
              </p>
            )}
          </div>

          <div className="space-y-0.5">
            <StatRow label={t.salePriceLabel} value={formatEuro(salePrice)} />
            <StatRow label={t.agentFees} value={formatDeduction(outcome.agentFees)} />
            <StatRow
              label={t.remainingMortgage}
              value={formatDeduction(result.remainingLoan)}
            />
            <div className="border-t border-zinc-800 pt-1.5">
              <StatRow label={t.inYourAccount} value={formatEuro(outcome.netProceeds)} />
            </div>
          </div>

          <div className="space-y-2 border-t border-zinc-800 pt-4">
            <StatRow label={t.cashPutIn} value={formatEuro(outcome.cashPutIn)} />
            <span
              className={`inline-block rounded-lg px-2.5 py-1 text-xs font-semibold ${
                roundedGain === 0
                  ? "bg-zinc-500/10 text-zinc-400"
                  : roundedGain > 0
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-rose-500/10 text-rose-400"
              }`}
            >
              {roundedGain === 0
                ? t.atBreakEven
                : roundedGain > 0
                  ? t.gainVsBreakEven(formatEuro(roundedGain))
                  : t.lossVsBreakEven(formatEuro(-roundedGain))}
            </span>
          </div>

          <p className="text-[11px] leading-snug text-zinc-500">{t.saleDisclaimer}</p>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem("minimum-sale-price-lang") || "en";
    } catch {
      return "en";
    }
  });

  const t = T[lang];

  const [values, setValues] = useState(() => {
    try {
      const saved = localStorage.getItem("minimum-sale-price-values");
      return saved ? JSON.parse(saved) : DEFAULT_VALUES;
    } catch {
      return DEFAULT_VALUES;
    }
  });

  useEffect(() => {
    localStorage.setItem("minimum-sale-price-values", JSON.stringify(values));
  }, [values]);

  useEffect(() => {
    localStorage.setItem("minimum-sale-price-lang", lang);
  }, [lang]);

  const update = (key) => (e) => {
    const raw = e.target.value;
    const num = raw === "" ? "" : parseFloat(raw);
    setValues((prev) => ({ ...prev, [key]: num }));
  };

  const updateLoan = (index, field) => (e) => {
    const raw = e.target.value;
    const num = raw === "" ? "" : parseFloat(raw);
    setValues((prev) => ({
      ...prev,
      loans: prev.loans.map((loan, i) =>
        i === index ? { ...loan, [field]: num } : loan
      ),
    }));
  };

  const addLoan = () => {
    setValues((prev) => ({
      ...prev,
      loans: [...prev.loans, { ...DEFAULT_LOAN }],
    }));
  };

  const removeLoan = (index) => {
    setValues((prev) => ({
      ...prev,
      loans: prev.loans.filter((_, i) => i !== index),
    }));
  };

  const result = useMemo(() => {
    const {
      initialContribution,
      loans,
      notaryFees,
      notaryFeesIncludedInContribution,
      yearsOwned,
      agentFeeRate,
    } = values;

    const hasValidLoans =
      loans?.length > 0 &&
      loans.some(
        (l) =>
          typeof l.amount === "number" &&
          l.amount > 0 &&
          typeof l.durationYears === "number" &&
          l.durationYears > 0
      );
    const valid =
      hasValidLoans &&
      typeof yearsOwned === "number" &&
      yearsOwned >= 0 &&
      typeof agentFeeRate === "number" &&
      agentFeeRate >= 0 &&
      agentFeeRate < 100;

    if (!valid) return null;

    const effectiveNotaryFees = notaryFeesIncludedInContribution ? 0 : (notaryFees || 0);

    return calculateMinSalePriceWithLoans(
      initialContribution || 0,
      loans.map((l) => ({
        amount: l.amount || 0,
        durationYears: l.durationYears || 0,
        annualRate: l.annualRate ?? 0,
      })),
      effectiveNotaryFees,
      yearsOwned,
      agentFeeRate ?? 5
    );
  }, [values]);

  const saleOutcome = useMemo(() => {
    const { salePrice, agentFeeRate } = values;
    if (!result) return null;
    if (typeof salePrice !== "number" || !(salePrice > 0)) return null;

    return calculateSaleProceeds(
      salePrice,
      result.remainingLoan,
      agentFeeRate ?? 5,
      result.totalInvested
    );
  }, [values, result]);

  const useBreakEvenPrice = () => {
    if (!result) return;
    setValues((prev) => ({ ...prev, salePrice: Math.round(result.minSalePrice) }));
  };

  const maxYearsOwned = useMemo(() => {
    const durations = values.loans
      ?.map((l) => (typeof l.durationYears === "number" ? l.durationYears : 0))
      .filter((d) => d > 0);
    return durations?.length ? Math.max(...durations) : 35;
  }, [values.loans]);

  return (
    <div className="flex flex-1 flex-col bg-zinc-950 font-sans text-zinc-100">
      <main className="mx-auto max-w-5xl px-4 py-8 lg:px-6 flex-1">
        <header className="mb-8 flex items-start justify-between gap-4">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-indigo-400">
              {t.category}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {t.title}
            </h1>
            <p className="mt-2 text-sm text-zinc-400">{t.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={() => setLang((l) => (l === "en" ? "fr" : "en"))}
            className="mt-1 flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/60 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-indigo-500/50 hover:bg-zinc-700 hover:text-white"
          >
            <span className={lang === "en" ? "text-white" : "text-zinc-500"}>EN</span>
            <span className="text-zinc-600">/</span>
            <span className={lang === "fr" ? "text-white" : "text-zinc-500"}>FR</span>
          </button>
        </header>

        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <form className="min-w-0 flex-1 space-y-4">

            <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
              <SectionHeader label={t.atPurchase} />
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className={labelClass}>{t.downPayment}</span>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={values.initialContribution ?? ""}
                    onChange={update("initialContribution")}
                    className={inputClass}
                  />
                </label>
                <div className="block">
                  <span className={labelClass}>{t.notaryFees}</span>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={values.notaryFees ?? ""}
                    onChange={update("notaryFees")}
                    className={inputClass}
                  />
                  <label className="mt-2 flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={values.notaryFeesIncludedInContribution ?? true}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          notaryFeesIncludedInContribution: e.target.checked,
                        }))
                      }
                      className="h-3.5 w-3.5 rounded border-zinc-600 accent-indigo-500"
                    />
                    <span className="text-xs text-zinc-500">{t.notaryIncluded}</span>
                  </label>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
              <div className="mb-4 flex items-center gap-2">
                <span className="h-px flex-1 bg-zinc-800" />
                <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
                  {t.loans}
                </h2>
                <span className="h-px flex-1 bg-zinc-800" />
                <button
                  type="button"
                  onClick={addLoan}
                  className="ml-2 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-300 transition hover:border-indigo-500/50 hover:bg-zinc-700 hover:text-white"
                >
                  {t.addLoan}
                </button>
              </div>
              <div className="space-y-3">
                {values.loans?.map((loan, index) => (
                  <div
                    key={index}
                    className="rounded-lg border border-zinc-800 bg-zinc-800/40 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                        {t.loanN(index + 1)}
                      </span>
                      {values.loans.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeLoan(index)}
                          className="rounded px-2 py-0.5 text-xs text-rose-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                        >
                          {t.remove}
                        </button>
                      )}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <label className="block">
                        <span className={labelClass}>{t.amount}</span>
                        <input
                          type="number"
                          min="0"
                          step="1000"
                          value={loan.amount ?? ""}
                          onChange={updateLoan(index, "amount")}
                          className={inputClass}
                        />
                      </label>
                      <label className="block">
                        <span className={labelClass}>{t.duration}</span>
                        <input
                          type="number"
                          min="1"
                          max="35"
                          step="1"
                          value={loan.durationYears ?? ""}
                          onChange={updateLoan(index, "durationYears")}
                          className={inputClass}
                        />
                      </label>
                      <label className="block">
                        <span className={labelClass}>{t.rate}</span>
                        <input
                          type="number"
                          min="0"
                          max="20"
                          step="0.1"
                          value={loan.annualRate ?? ""}
                          onChange={updateLoan(index, "annualRate")}
                          className={inputClass}
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
              <SectionHeader label={t.atSale} />
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className={labelClass}>{t.yearsOwned}</span>
                  <input
                    type="number"
                    min="0"
                    max={Math.max(maxYearsOwned, 50)}
                    step="0.5"
                    value={values.yearsOwned ?? ""}
                    onChange={update("yearsOwned")}
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className={labelClass}>{t.agentFee}</span>
                  <input
                    type="number"
                    min="0"
                    max="15"
                    step="0.5"
                    value={values.agentFeeRate ?? ""}
                    onChange={update("agentFeeRate")}
                    className={inputClass}
                  />
                </label>
              </div>
            </section>
          </form>

          <aside className="w-full shrink-0 space-y-4 sm:sticky sm:top-8 sm:w-80">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 sm:min-h-[300px]">
              <SectionHeader label={t.result} />
              <ResultPanel result={result} t={t} />
            </div>
            <SaleSimulatorCard
              result={result}
              salePrice={values.salePrice}
              outcome={saleOutcome}
              onChange={update("salePrice")}
              onUseBreakEven={useBreakEvenPrice}
              t={t}
            />
          </aside>
        </div>
      </main>
    </div>
  );
}
