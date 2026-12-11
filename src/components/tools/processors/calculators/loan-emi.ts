/**
 * Loan EMI Calculator Engine
 *
 * Implements pure, typed calculation functions for:
 * - Reducing-balance Monthly EMI calculation
 * - Zero-interest loan calculation
 * - Full month-by-month amortization schedule generation
 * - Year-wise repayment summary aggregation
 * - Loan comparison (Scenario A vs Scenario B)
 * - CSV export generation
 * - Multi-currency formatting
 */

export type TenureUnit = "years" | "months";

export interface LoanInput {
  principal: number;
  annualRate: number; // e.g. 8.5 for 8.5%
  tenureValue: number;
  tenureUnit: TenureUnit;
  startDate?: string; // YYYY-MM-DD or YYYY-MM
  currency?: string;
}

export interface AmortizationPayment {
  paymentNumber: number;
  paymentDate?: string;
  openingBalance: number;
  emi: number;
  principalComponent: number;
  interestComponent: number;
  closingBalance: number;
}

export interface YearlySummary {
  yearNumber: number;
  yearLabel: string;
  openingBalance: number;
  totalEmiPaid: number;
  totalPrincipalPaid: number;
  totalInterestPaid: number;
  closingBalance: number;
}

export interface LoanCalculationResult {
  isValid: boolean;
  error?: string;
  principal: number;
  annualRate: number;
  tenureMonths: number;
  monthlyRate: number;
  monthlyEMI: number;
  totalRepayment: number;
  totalInterest: number;
  principalSharePercent: number;
  interestSharePercent: number;

  formattedMonthlyEMI: string;
  formattedPrincipal: string;
  formattedTotalInterest: string;
  formattedTotalRepayment: string;
  formattedAnnualRate: string;
  formattedTenure: string;

  formula: string;
  substitutedFormula: string;
  schedule: AmortizationPayment[];
  yearlySummary: YearlySummary[];
}

export interface LoanComparisonScenario {
  name: string;
  principal: number;
  annualRate: number;
  tenureMonths: number;
  monthlyEMI: number;
  totalInterest: number;
  totalRepayment: number;
  formattedMonthlyEMI: string;
  formattedTotalInterest: string;
  formattedTotalRepayment: string;
}

export interface LoanComparisonResult {
  scenarioA: LoanComparisonScenario;
  scenarioB: LoanComparisonScenario;
  emiDifference: number;
  totalInterestDifference: number;
  totalRepaymentDifference: number;
  formattedEmiDiff: string;
  formattedInterestDiff: string;
  formattedRepaymentDiff: string;
  lowerRepaymentScenario: "A" | "B" | "Equal";
  explanation: string;
}

// ---------------------------------------------------------------------------
// Currency Formatting
// ---------------------------------------------------------------------------

export const LOAN_CURRENCIES: { code: string; symbol: string; name: string }[] = [
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "AED", symbol: "AED", name: "UAE Dirham" },
  { code: "CAD", symbol: "CA$", name: "Canadian Dollar" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar" },
  { code: "SGD", symbol: "SG$", name: "Singapore Dollar" },
];

export function formatLoanCurrency(
  amount: number,
  currencyCode: string = "INR"
): string {
  if (!Number.isFinite(amount)) return "₹0";

  const locale = currencyCode === "INR" ? "en-IN" : "en-US";
  const decimals = 0; // EMI and loan totals are conventionally rounded to whole currency units

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(Math.round(amount));
  } catch {
    return `₹${Math.round(amount).toLocaleString("en-IN")}`;
  }
}

export function formatExactCurrency(
  amount: number,
  currencyCode: string = "INR"
): string {
  if (!Number.isFinite(amount)) return "₹0.00";

  const locale = currencyCode === "INR" ? "en-IN" : "en-US";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `₹${amount.toFixed(2)}`;
  }
}

// ---------------------------------------------------------------------------
// Date Helper for Schedule
// ---------------------------------------------------------------------------

function addMonthsToDate(baseDateStr: string, monthsToAdd: number): string {
  const match = baseDateStr.match(/^(\d{4})-(\d{2})/);
  if (!match) return `Month ${monthsToAdd + 1}`;

  const startYear = parseInt(match[1], 10);
  const startMonth = parseInt(match[2], 10) - 1; // 0-indexed

  const date = new Date(Date.UTC(startYear, startMonth + monthsToAdd, 1));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    year: "numeric",
  }).format(date);
}

// ---------------------------------------------------------------------------
// Main EMI Calculation
// ---------------------------------------------------------------------------

export function calculateLoanEMI(input: LoanInput): LoanCalculationResult {
  const {
    principal,
    annualRate,
    tenureValue,
    tenureUnit,
    startDate,
    currency = "INR",
  } = input;

  const tenureMonths =
    tenureUnit === "years" ? Math.round(tenureValue * 12) : Math.round(tenureValue);

  const errorResult = (msg: string): LoanCalculationResult => ({
    isValid: false,
    error: msg,
    principal,
    annualRate,
    tenureMonths,
    monthlyRate: 0,
    monthlyEMI: 0,
    totalRepayment: 0,
    totalInterest: 0,
    principalSharePercent: 0,
    interestSharePercent: 0,
    formattedMonthlyEMI: formatLoanCurrency(0, currency),
    formattedPrincipal: formatLoanCurrency(principal, currency),
    formattedTotalInterest: formatLoanCurrency(0, currency),
    formattedTotalRepayment: formatLoanCurrency(0, currency),
    formattedAnnualRate: `${annualRate}%`,
    formattedTenure: `${tenureValue} ${tenureUnit}`,
    formula: "EMI = P × r × (1 + r)^n / ((1 + r)^n - 1)",
    substitutedFormula: "",
    schedule: [],
    yearlySummary: [],
  });

  if (!Number.isFinite(principal) || !Number.isFinite(annualRate) || !Number.isFinite(tenureValue)) {
    return errorResult("Please enter valid numbers for loan amount, interest rate, and tenure.");
  }

  if (principal <= 0) {
    return errorResult("Loan amount must be greater than zero.");
  }

  if (principal > 100000000000) {
    // 1,000 Crore / 100 Billion
    return errorResult("Loan amount exceeds maximum calculation limit.");
  }

  if (annualRate < 0) {
    return errorResult("Annual interest rate cannot be negative.");
  }

  if (annualRate > 100) {
    return errorResult("Interest rate cannot exceed 100%.");
  }

  if (tenureMonths <= 0) {
    return errorResult("Loan tenure must be at least 1 month.");
  }

  if (tenureMonths > 600) {
    // 50 years max
    return errorResult("Loan tenure cannot exceed 50 years (600 months).");
  }

  const monthlyRate = annualRate / (12 * 100);

  let monthlyEMI = 0;
  let formulaStr = "";
  let substitutedStr = "";

  if (monthlyRate === 0) {
    // Zero-interest loan
    monthlyEMI = principal / tenureMonths;
    formulaStr = "EMI = Principal / Number of Payments (0% interest)";
    substitutedStr = `EMI = ${formatLoanCurrency(principal, currency)} / ${tenureMonths} = ${formatLoanCurrency(monthlyEMI, currency)}`;
  } else {
    // Keep the denominator accurate when adding the monthly rate to 1 would round it away.
    const discount = -Math.expm1(-tenureMonths * Math.log1p(monthlyRate));
    monthlyEMI = principal * (monthlyRate / discount);
    formulaStr = "EMI = P × r × (1 + r)^n / ((1 + r)^n - 1)";
    substitutedStr = `EMI = ${formatLoanCurrency(principal, currency)} × ${(monthlyRate).toFixed(6)} × (1 + ${(monthlyRate).toFixed(6)})^${tenureMonths} / (...) = ${formatLoanCurrency(monthlyEMI, currency)}`;
  }

  // Generate Amortization Schedule with exact final installment clearing
  const schedule: AmortizationPayment[] = [];
  let balance = principal;
  let accumulatedInterest = 0;

  for (let i = 1; i <= tenureMonths; i++) {
    const openingBalance = balance;
    const paymentDate = startDate ? addMonthsToDate(startDate, i - 1) : `Month ${i}`;

    const interest = openingBalance * monthlyRate;
    let principalPaid = 0;
    let actualEMI = monthlyEMI;
    let closingBalance = 0;

    if (i === tenureMonths) {
      // Last payment: adjust principal to wipe out remaining balance exactly
      principalPaid = openingBalance;
      actualEMI = principalPaid + interest;
      closingBalance = 0;
    } else {
      principalPaid = Math.min(openingBalance, monthlyEMI - interest);
      closingBalance = Math.max(0, openingBalance - principalPaid);
    }

    accumulatedInterest += interest;
    balance = closingBalance;

    schedule.push({
      paymentNumber: i,
      paymentDate,
      openingBalance,
      emi: actualEMI,
      principalComponent: principalPaid,
      interestComponent: interest,
      closingBalance,
    });
  }

  const totalRepayment = principal + accumulatedInterest;
  const totalInterest = accumulatedInterest;

  const principalSharePercent =
    totalRepayment > 0 ? (principal / totalRepayment) * 100 : 100;
  const interestSharePercent =
    totalRepayment > 0 ? (totalInterest / totalRepayment) * 100 : 0;

  // Generate Yearly Summary
  const yearlySummary: YearlySummary[] = [];
  const yearsCount = Math.ceil(tenureMonths / 12);

  for (let y = 0; y < yearsCount; y++) {
    const startIdx = y * 12;
    const endIdx = Math.min(startIdx + 12, tenureMonths);
    const slice = schedule.slice(startIdx, endIdx);

    const yearOpening = slice[0].openingBalance;
    const yearClosing = slice[slice.length - 1].closingBalance;
    const yearEmi = slice.reduce((sum, p) => sum + p.emi, 0);
    const yearPrincipal = slice.reduce((sum, p) => sum + p.principalComponent, 0);
    const yearInterest = slice.reduce((sum, p) => sum + p.interestComponent, 0);

    const yearLabel = startDate
      ? `${addMonthsToDate(startDate, startIdx)} – ${addMonthsToDate(startDate, endIdx - 1)}`
      : `Year ${y + 1}`;

    yearlySummary.push({
      yearNumber: y + 1,
      yearLabel,
      openingBalance: yearOpening,
      totalEmiPaid: yearEmi,
      totalPrincipalPaid: yearPrincipal,
      totalInterestPaid: yearInterest,
      closingBalance: yearClosing,
    });
  }

  const formattedTenure =
    tenureUnit === "years"
      ? `${tenureValue} ${tenureValue === 1 ? "Year" : "Years"} (${tenureMonths} Months)`
      : `${tenureMonths} Months`;

  return {
    isValid: true,
    principal,
    annualRate,
    tenureMonths,
    monthlyRate,
    monthlyEMI,
    totalRepayment,
    totalInterest,
    principalSharePercent,
    interestSharePercent,
    formattedMonthlyEMI: formatLoanCurrency(monthlyEMI, currency),
    formattedPrincipal: formatLoanCurrency(principal, currency),
    formattedTotalInterest: formatLoanCurrency(totalInterest, currency),
    formattedTotalRepayment: formatLoanCurrency(totalRepayment, currency),
    formattedAnnualRate: `${annualRate}%`,
    formattedTenure,
    formula: formulaStr,
    substitutedFormula: substitutedStr,
    schedule,
    yearlySummary,
  };
}

// ---------------------------------------------------------------------------
// Loan Comparison
// ---------------------------------------------------------------------------

export function compareLoans(
  loanA: LoanInput,
  loanB: LoanInput,
  currency: string = "INR"
): LoanComparisonResult | null {
  const resA = calculateLoanEMI({ ...loanA, currency });
  const resB = calculateLoanEMI({ ...loanB, currency });

  if (!resA.isValid || !resB.isValid) return null;

  const emiDiff = resA.monthlyEMI - resB.monthlyEMI;
  const interestDiff = resA.totalInterest - resB.totalInterest;
  const repaymentDiff = resA.totalRepayment - resB.totalRepayment;

  let lowerRepaymentScenario: "A" | "B" | "Equal" = "Equal";
  let explanation = "";

  if (Math.abs(repaymentDiff) < 1) {
    lowerRepaymentScenario = "Equal";
    explanation = "Both scenarios have virtually identical total repayment amounts.";
  } else if (resA.totalRepayment < resB.totalRepayment) {
    lowerRepaymentScenario = "A";
    explanation = `Scenario A saves ${formatLoanCurrency(Math.abs(repaymentDiff), currency)} in total repayment compared to Scenario B.`;
  } else {
    lowerRepaymentScenario = "B";
    explanation = `Scenario B saves ${formatLoanCurrency(Math.abs(repaymentDiff), currency)} in total repayment compared to Scenario A.`;
  }

  return {
    scenarioA: {
      name: "Scenario A",
      principal: resA.principal,
      annualRate: resA.annualRate,
      tenureMonths: resA.tenureMonths,
      monthlyEMI: resA.monthlyEMI,
      totalInterest: resA.totalInterest,
      totalRepayment: resA.totalRepayment,
      formattedMonthlyEMI: resA.formattedMonthlyEMI,
      formattedTotalInterest: resA.formattedTotalInterest,
      formattedTotalRepayment: resA.formattedTotalRepayment,
    },
    scenarioB: {
      name: "Scenario B",
      principal: resB.principal,
      annualRate: resB.annualRate,
      tenureMonths: resB.tenureMonths,
      monthlyEMI: resB.monthlyEMI,
      totalInterest: resB.totalInterest,
      totalRepayment: resB.totalRepayment,
      formattedMonthlyEMI: resB.formattedMonthlyEMI,
      formattedTotalInterest: resB.formattedTotalInterest,
      formattedTotalRepayment: resB.formattedTotalRepayment,
    },
    emiDifference: emiDiff,
    totalInterestDifference: interestDiff,
    totalRepaymentDifference: repaymentDiff,
    formattedEmiDiff: formatLoanCurrency(Math.abs(emiDiff), currency),
    formattedInterestDiff: formatLoanCurrency(Math.abs(interestDiff), currency),
    formattedRepaymentDiff: formatLoanCurrency(Math.abs(repaymentDiff), currency),
    lowerRepaymentScenario,
    explanation,
  };
}

// ---------------------------------------------------------------------------
// CSV Export Generator
// ---------------------------------------------------------------------------

export function exportAmortizationCSV(
  schedule: AmortizationPayment[],
  currency: string = "INR"
): string {
  const headers = [
    "Payment Number",
    "Payment Date",
    `Opening Balance (${currency})`,
    `EMI (${currency})`,
    `Principal (${currency})`,
    `Interest (${currency})`,
    `Closing Balance (${currency})`,
  ];

  const rows = schedule.map((p) => [
    p.paymentNumber,
    `"${p.paymentDate || `Month ${p.paymentNumber}`}"`,
    p.openingBalance.toFixed(2),
    p.emi.toFixed(2),
    p.principalComponent.toFixed(2),
    p.interestComponent.toFixed(2),
    p.closingBalance.toFixed(2),
  ]);

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}
