/**
 * French Real Estate Profitability Calculator
 * Formulas based on French mortgage amortization (prêt amortissable)
 */

/**
 * Calculate monthly payment for a French mortgage
 * M = C × [t × (1+t)^n] / [(1+t)^n - 1]
 * @param {number} loanAmount - Capital emprunté (€)
 * @param {number} annualRate - Taux annuel (e.g. 3.5 for 3.5%)
 * @param {number} durationYears - Durée du prêt en années
 * @returns {number} Mensualité (€)
 */
export function calculateMonthlyPayment(loanAmount, annualRate, durationYears) {
  if (loanAmount <= 0 || durationYears <= 0) return 0;
  const monthlyRate = annualRate / 100 / 12;
  const numPayments = durationYears * 12;
  if (monthlyRate === 0) return loanAmount / numPayments;
  const factor = Math.pow(1 + monthlyRate, numPayments);
  return (loanAmount * monthlyRate * factor) / (factor - 1);
}

/**
 * Calculate remaining balance (capital restant dû) after p payments
 * CRD = C × [(1+t)^n - (1+t)^p] / [(1+t)^n - 1]
 * @param {number} loanAmount - Capital emprunté (€)
 * @param {number} annualRate - Taux annuel (e.g. 3.5 for 3.5%)
 * @param {number} durationYears - Durée du prêt en années
 * @param {number} yearsOwned - Années de détention
 * @returns {number} Capital restant dû (€)
 */
export function calculateRemainingBalance(
  loanAmount,
  annualRate,
  durationYears,
  yearsOwned
) {
  if (loanAmount <= 0 || durationYears <= 0) return loanAmount;
  const monthsOwned = Math.min(yearsOwned * 12, durationYears * 12);
  const monthlyRate = annualRate / 100 / 12;
  const numPayments = durationYears * 12;
  const paymentsMade = Math.floor(monthsOwned);

  if (paymentsMade >= numPayments) return 0;
  if (monthlyRate === 0) return loanAmount * (1 - paymentsMade / numPayments);

  const factorN = Math.pow(1 + monthlyRate, numPayments);
  const factorP = Math.pow(1 + monthlyRate, paymentsMade);
  return (loanAmount * (factorN - factorP)) / (factorN - 1);
}

/**
 * Calculate total interest paid over the ownership period
 * @param {number} loanAmount - Capital emprunté (€)
 * @param {number} annualRate - Taux annuel (e.g. 3.5 for 3.5%)
 * @param {number} durationYears - Durée du prêt en années
 * @param {number} yearsOwned - Années de détention
 * @returns {number} Total intérêts payés (€)
 */
export function calculateTotalInterestPaid(
  loanAmount,
  annualRate,
  durationYears,
  yearsOwned
) {
  if (loanAmount <= 0 || durationYears <= 0 || yearsOwned <= 0) return 0;
  const monthlyPayment = calculateMonthlyPayment(
    loanAmount,
    annualRate,
    durationYears
  );
  const monthsOwned = Math.min(
    Math.floor(yearsOwned * 12),
    durationYears * 12
  );
  const totalPaid = monthlyPayment * monthsOwned;
  const principalPaid =
    loanAmount -
    calculateRemainingBalance(
      loanAmount,
      annualRate,
      durationYears,
      yearsOwned
    );
  return totalPaid - principalPaid;
}

/**
 * @typedef {Object} Loan
 * @property {number} amount - Montant emprunté (€)
 * @property {number} durationYears - Durée du prêt (années)
 * @property {number} annualRate - Taux annuel (e.g. 3.5 for 3.5%)
 */

/**
 * Calculate minimum sale price to break even (profitable) with multiple loans
 * Min sale price = (Initial contribution + Notary fees + Sum(loan amounts) + Total interest paid) / (1 - Agent fee rate)
 * @param {number} initialContribution - Apport initial (€)
 * @param {Loan[]} loans - Array of loans
 * @param {number} notaryFees - Frais de notaire (€)
 * @param {number} yearsOwned - Années de détention
 * @param {number} agentFeeRate - Frais d'agence en % (e.g. 5 for 5%)
 * @returns {{ minSalePrice: number, remainingLoan: number, totalInterestPaid: number, agentFees: number, totalInvested: number, loansBreakdown: Array } | null}
 */
export function calculateMinSalePriceWithLoans(
  initialContribution,
  loans,
  notaryFees,
  yearsOwned,
  agentFeeRate = 5
) {
  if (!loans?.length || agentFeeRate >= 100) return null;
  if (typeof yearsOwned !== "number" || yearsOwned < 0) return null;

  let totalRemainingLoan = 0;
  let totalInterestPaid = 0;
  let totalLoanAmount = 0;
  const loansBreakdown = [];

  for (const loan of loans) {
    const amount = loan.amount || 0;
    const durationYears = loan.durationYears || 0;
    const annualRate = loan.annualRate ?? 0;

    if (amount <= 0 || durationYears <= 0) continue;

    const interestPaid = calculateTotalInterestPaid(
      amount,
      annualRate,
      durationYears,
      yearsOwned
    );
    const remaining = calculateRemainingBalance(
      amount,
      annualRate,
      durationYears,
      yearsOwned
    );

    totalRemainingLoan += remaining;
    totalInterestPaid += interestPaid;
    totalLoanAmount += amount;

    loansBreakdown.push({
      amount,
      remaining,
      interestPaid,
    });
  }

  if (totalLoanAmount <= 0) return null;

  const totalInvested =
    (initialContribution || 0) +
    (notaryFees || 0) +
    totalLoanAmount +
    totalInterestPaid;

  const netMultiplier = 1 - agentFeeRate / 100;
  if (netMultiplier <= 0) return null;

  const minSalePrice = totalInvested / netMultiplier;
  const agentFees = minSalePrice * (agentFeeRate / 100);

  return {
    minSalePrice,
    remainingLoan: totalRemainingLoan,
    totalInterestPaid,
    agentFees,
    totalInvested,
    loansBreakdown,
  };
}

/**
 * Calculate the cash actually received at closing for a given sale price
 * Net proceeds = Sale price - Agent fees - Capital restant dû
 * Excludes capital gains tax (plus-value) and early repayment penalties (IRA).
 * @param {number} salePrice - Prix de vente (€)
 * @param {number} remainingLoan - Capital restant dû (€)
 * @param {number} agentFeeRate - Frais d'agence en % (e.g. 5 for 5%)
 * @param {number} totalInvested - Total investi, cf. calculateMinSalePriceWithLoans (€)
 * @returns {{ agentFees: number, netProceeds: number, cashPutIn: number, netGain: number } | null}
 */
export function calculateSaleProceeds(
  salePrice,
  remainingLoan,
  agentFeeRate,
  totalInvested
) {
  if (typeof salePrice !== "number" || !isFinite(salePrice) || salePrice < 0) {
    return null;
  }
  if (
    typeof agentFeeRate !== "number" ||
    agentFeeRate < 0 ||
    agentFeeRate >= 100
  ) {
    return null;
  }

  const agentFees = salePrice * (agentFeeRate / 100);
  // Can be negative: the sale may not cover the outstanding mortgage.
  const netProceeds = salePrice - agentFees - (remainingLoan || 0);
  // Out of pocket so far = apport + notaire + capital remboursé + intérêts payés
  const cashPutIn = (totalInvested || 0) - (remainingLoan || 0);
  const netGain = netProceeds - cashPutIn;

  return { agentFees, netProceeds, cashPutIn, netGain };
}

/**
 * Calculate minimum sale price (single loan) - convenience wrapper
 * @deprecated Use calculateMinSalePriceWithLoans with a single loan
 */
export function calculateMinSalePrice(
  initialContribution,
  loanAmount,
  notaryFees,
  annualRate,
  durationYears,
  yearsOwned,
  agentFeeRate = 5
) {
  return calculateMinSalePriceWithLoans(
    initialContribution,
    [{ amount: loanAmount, durationYears, annualRate }],
    notaryFees,
    yearsOwned,
    agentFeeRate
  );
}
