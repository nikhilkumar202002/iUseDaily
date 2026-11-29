/**
 * Password Strength Checker Processor Module
 *
 * Implements comprehensive client-side password strength assessment:
 * - Unicode-aware character counting
 * - Character variety detection (lower, upper, digit, symbol, unicode)
 * - Pattern detection (sequences, keyboard walks, repeated characters, repeated blocks)
 * - Local dictionary matching with leetspeak normalization
 * - Theoretical vs practical entropy estimation
 * - 5-tier strength scoring with actionable security recommendations
 */

export type PasswordStrengthLevel =
  | "Very Weak"
  | "Weak"
  | "Fair"
  | "Strong"
  | "Very Strong";

export interface CharacterVarietyInfo {
  hasLowercase: boolean;
  hasUppercase: boolean;
  hasNumbers: boolean;
  hasSymbols: boolean;
  hasUnicode: boolean;
  hasWhitespace: boolean;
  categoriesCount: number;
  poolSize: number;
}

export interface PatternDetectionResult {
  hasRepeatedChars: boolean;
  hasSequentialNumbers: boolean;
  hasSequentialLetters: boolean;
  hasKeyboardWalk: boolean;
  hasRepeatedPattern: boolean;
  isCommonPassword: boolean;
  matchedCommonPattern?: string;
  isSingleCategoryOnly: boolean;
}

export interface PasswordAssessmentResult {
  passwordLength: number;
  strengthLevel: PasswordStrengthLevel;
  score: number; // 0 to 100
  barPercent: number; // 20 to 100
  colorClass: string;
  variety: CharacterVarietyInfo;
  patterns: PatternDetectionResult;
  theoreticalEntropy: number; // in bits
  practicalEntropy: number; // in bits after pattern penalty
  recommendations: string[];
  summary: string;
}

// -----------------------------------------------------------------------------
// Common Weak Passwords Local Dictionary
// -----------------------------------------------------------------------------

export const COMMON_WEAK_PASSWORDS: ReadonlySet<string> = new Set([
  "123456",
  "12345678",
  "123456789",
  "12345",
  "password",
  "pass123",
  "pass1234",
  "password123",
  "p@ssword",
  "p@ssw0rd",
  "admin",
  "admin123",
  "administrator",
  "root",
  "guest",
  "qwerty",
  "qwerty123",
  "asdfgh",
  "zxcvbn",
  "111111",
  "000000",
  "123123",
  "letmein",
  "welcome",
  "welcome1",
  "login",
  "default",
  "football",
  "baseball",
  "basketball",
  "soccer",
  "monkey",
  "dragon",
  "master",
  "superman",
  "batman",
  "princess",
  "shadow",
  "sunshine",
  "starwars",
  "computer",
  "internet",
  "trustno1",
  "iloveyou",
  "test1234",
  "testing",
  "changeme",
  "hello123",
  "freedom",
  "matrix",
  "secret",
  "killer",
  "cookie",
  "coffee",
  "hacker",
  "system",
  "access",
  "charlie",
  "jordan",
  "michael",
  "daniel",
  "thomas",
  "pepper",
  "buster",
  "mustang",
  "harley",
  "ninja",
  "pokemon",
  "diamond",
  "champion",
  "liverpool",
  "arsenal",
  "chelsea",
  "barcelona",
]);

// -----------------------------------------------------------------------------
// Keyboard Walk Patterns
// -----------------------------------------------------------------------------

const KEYBOARD_ROWS = [
  "1234567890-=",
  "!@#$%^&*()_+",
  "qwertyuiop[]\\",
  "asdfghjkl;'",
  "zxcvbnm,./",
];

// -----------------------------------------------------------------------------
// Utility Functions
// -----------------------------------------------------------------------------

/**
 * Counts characters in a string in a Unicode-aware manner (supporting emojis and surrogate pairs).
 */
export function getUnicodeLength(str: string): number {
  if (!str) return 0;
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    try {
      const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
      return Array.from(segmenter.segment(str)).length;
    } catch {
      // Fallback
    }
  }
  return Array.from(str).length;
}

/**
 * Normalizes common leetspeak substitutions to plain letters for pattern matching.
 */
export function normalizeLeetspeak(str: string): string {
  return str
    .toLowerCase()
    .replace(/@/g, "a")
    .replace(/4/g, "a")
    .replace(/8/g, "b")
    .replace(/3/g, "e")
    .replace(/1/g, "i")
    .replace(/!/g, "i")
    .replace(/0/g, "o")
    .replace(/\$/g, "s")
    .replace(/5/g, "s")
    .replace(/7/g, "t");
}

/**
 * Inspects character variety and determines the effective character pool size.
 */
export function detectCharacterVariety(password: string): CharacterVarietyInfo {
  const hasLowercase = /[a-z]/.test(password);
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumbers = /[0-9]/.test(password);
  const hasSymbols = /[^A-Za-z0-9\s]/.test(password);
  const hasUnicode = /[\u0080-\uFFFF]/.test(password);
  const hasWhitespace = /\s/.test(password);

  let poolSize = 0;
  let categoriesCount = 0;

  if (hasLowercase) {
    poolSize += 26;
    categoriesCount++;
  }
  if (hasUppercase) {
    poolSize += 26;
    categoriesCount++;
  }
  if (hasNumbers) {
    poolSize += 10;
    categoriesCount++;
  }
  if (hasSymbols) {
    poolSize += 33;
    categoriesCount++;
  }
  if (hasUnicode) {
    poolSize += 100;
  }
  if (hasWhitespace) {
    poolSize += 1;
  }

  return {
    hasLowercase,
    hasUppercase,
    hasNumbers,
    hasSymbols,
    hasUnicode,
    hasWhitespace,
    categoriesCount,
    poolSize: Math.max(poolSize, 1),
  };
}

/**
 * Detects common patterns such as sequential numbers, sequential letters, keyboard walks, and repeated chunks.
 */
export function detectPatterns(password: string): PatternDetectionResult {
  const lower = password.toLowerCase();
  const normalized = normalizeLeetspeak(password);

  // 1. Common Dictionary Check
  let isCommonPassword = false;
  let matchedCommonPattern: string | undefined;

  if (COMMON_WEAK_PASSWORDS.has(lower) || COMMON_WEAK_PASSWORDS.has(normalized)) {
    isCommonPassword = true;
    matchedCommonPattern = "Matches a well-known weak password in common credential lists.";
  } else {
    // Check if password starts with or contains a common weak password of length >= 5
    for (const weak of COMMON_WEAK_PASSWORDS) {
      if (weak.length >= 5 && (lower.includes(weak) || normalized.includes(weak))) {
        isCommonPassword = true;
        matchedCommonPattern = `Contains common password pattern "${weak}".`;
        break;
      }
    }
  }

  // 2. Sequential Numbers (e.g. 1234, 2345, 9876)
  let hasSequentialNumbers = false;
  for (let i = 0; i <= password.length - 3; i++) {
    const c1 = password.charCodeAt(i);
    const c2 = password.charCodeAt(i + 1);
    const c3 = password.charCodeAt(i + 2);
    if (c1 >= 48 && c1 <= 57 && c2 >= 48 && c2 <= 57 && c3 >= 48 && c3 <= 57) {
      if ((c2 === c1 + 1 && c3 === c2 + 1) || (c2 === c1 - 1 && c3 === c2 - 1)) {
        hasSequentialNumbers = true;
        break;
      }
    }
  }

  // 3. Sequential Alphabetical (e.g. abcd, bcde, zyxw)
  let hasSequentialLetters = false;
  for (let i = 0; i <= lower.length - 3; i++) {
    const c1 = lower.charCodeAt(i);
    const c2 = lower.charCodeAt(i + 1);
    const c3 = lower.charCodeAt(i + 2);
    if (c1 >= 97 && c1 <= 122 && c2 >= 97 && c2 <= 122 && c3 >= 97 && c3 <= 122) {
      if ((c2 === c1 + 1 && c3 === c2 + 1) || (c2 === c1 - 1 && c3 === c2 - 1)) {
        hasSequentialLetters = true;
        break;
      }
    }
  }

  // 4. Repeated Characters (e.g. aaa, 1111)
  const hasRepeatedChars = /(.)\1{2,}/.test(password);

  // 5. Repeated Pattern Chunks (e.g. abcabc, 121212, passpass)
  let hasRepeatedPattern = false;
  const chunkRegex = /(.{2,8})\1+/i;
  if (chunkRegex.test(password)) {
    hasRepeatedPattern = true;
  }

  // 6. Keyboard Walks (e.g. qwerty, asdf, zxcv)
  let hasKeyboardWalk = false;
  for (const row of KEYBOARD_ROWS) {
    const revRow = Array.from(row).reverse().join("");
    for (let len = 4; len <= 6; len++) {
      for (let i = 0; i <= row.length - len; i++) {
        const sub1 = row.substring(i, i + len);
        const sub2 = revRow.substring(i, i + len);
        if (lower.includes(sub1) || lower.includes(sub2)) {
          hasKeyboardWalk = true;
          break;
        }
      }
      if (hasKeyboardWalk) break;
    }
    if (hasKeyboardWalk) break;
  }

  // 7. Single Category Only
  const isOnlyNumbers = /^[0-9]+$/.test(password);
  const isOnlyLower = /^[a-z]+$/.test(password);
  const isOnlyUpper = /^[A-Z]+$/.test(password);
  const isOnlySymbols = /^[^A-Za-z0-9\s]+$/.test(password);
  const isSingleCategoryOnly =
    isOnlyNumbers || isOnlyLower || isOnlyUpper || isOnlySymbols;

  return {
    hasRepeatedChars,
    hasSequentialNumbers,
    hasSequentialLetters,
    hasKeyboardWalk,
    hasRepeatedPattern,
    isCommonPassword,
    matchedCommonPattern,
    isSingleCategoryOnly,
  };
}

/**
 * Calculates theoretical entropy in bits:
 * Entropy = Length * log2(PoolSize)
 */
export function calculateTheoreticalEntropy(length: number, poolSize: number): number {
  if (length <= 0 || poolSize <= 1) return 0;
  const bits = length * Math.log2(poolSize);
  return Math.round(bits * 10) / 10;
}

// -----------------------------------------------------------------------------
// Core Assessment Engine
// -----------------------------------------------------------------------------

/**
 * Performs deep, multi-factor password strength assessment.
 */
export function assessPasswordStrength(password: string): PasswordAssessmentResult {
  const length = getUnicodeLength(password);

  // Empty Password Edge Case
  if (length === 0) {
    return {
      passwordLength: 0,
      strengthLevel: "Very Weak",
      score: 0,
      barPercent: 0,
      colorClass: "text-muted-foreground bg-muted",
      variety: {
        hasLowercase: false,
        hasUppercase: false,
        hasNumbers: false,
        hasSymbols: false,
        hasUnicode: false,
        hasWhitespace: false,
        categoriesCount: 0,
        poolSize: 1,
      },
      patterns: {
        hasRepeatedChars: false,
        hasSequentialNumbers: false,
        hasSequentialLetters: false,
        hasKeyboardWalk: false,
        hasRepeatedPattern: false,
        isCommonPassword: false,
        isSingleCategoryOnly: false,
      },
      theoreticalEntropy: 0,
      practicalEntropy: 0,
      recommendations: [
        "Enter a password to evaluate its strength and security resistance.",
      ],
      summary: "No password entered.",
    };
  }

  const variety = detectCharacterVariety(password);
  const patterns = detectPatterns(password);
  const theoreticalEntropy = calculateTheoreticalEntropy(length, variety.poolSize);

  // ---------------------------------------------------------------------------
  // Scoring Algorithm (0 to 100)
  // ---------------------------------------------------------------------------
  let rawScore = 0;

  // 1. Length Points
  if (length < 6) {
    rawScore += 10;
  } else if (length < 8) {
    rawScore += 25;
  } else if (length < 12) {
    rawScore += 45;
  } else if (length < 16) {
    rawScore += 65;
  } else if (length < 20) {
    rawScore += 80;
  } else {
    rawScore += 95;
  }

  // 2. Character Variety Bonuses
  if (variety.hasLowercase) rawScore += 5;
  if (variety.hasUppercase) rawScore += 5;
  if (variety.hasNumbers) rawScore += 5;
  if (variety.hasSymbols) rawScore += 10;
  if (variety.hasUnicode) rawScore += 5;
  if (variety.categoriesCount >= 3) rawScore += 5;
  if (variety.categoriesCount >= 4) rawScore += 5;

  // 3. Pattern Deductions
  let entropyDeductionBits = 0;

  if (patterns.isCommonPassword) {
    rawScore -= 50;
    entropyDeductionBits += 40;
  }
  if (patterns.hasSequentialNumbers) {
    rawScore -= 15;
    entropyDeductionBits += 10;
  }
  if (patterns.hasSequentialLetters) {
    rawScore -= 15;
    entropyDeductionBits += 10;
  }
  if (patterns.hasKeyboardWalk) {
    rawScore -= 15;
    entropyDeductionBits += 12;
  }
  if (patterns.hasRepeatedChars) {
    rawScore -= 12;
    entropyDeductionBits += 8;
  }
  if (patterns.hasRepeatedPattern) {
    rawScore -= 12;
    entropyDeductionBits += 10;
  }
  if (patterns.isSingleCategoryOnly && length < 20) {
    rawScore -= 25;
    entropyDeductionBits += 20;
  }

  // Ensure score stays bounded [0, 100]
  let finalScore = Math.max(0, Math.min(100, rawScore));
  if (patterns.isSingleCategoryOnly && length < 20) {
    finalScore = Math.min(finalScore, 40); // Cap single-category passwords at Weak
  }
  const practicalEntropy = Math.max(
    0,
    Math.round((theoreticalEntropy - entropyDeductionBits) * 10) / 10
  );

  // ---------------------------------------------------------------------------
  // Strength Level Classification
  // ---------------------------------------------------------------------------
  let strengthLevel: PasswordStrengthLevel = "Very Weak";
  let barPercent = 20;
  let colorClass = "text-rose-600 bg-rose-600";
  let summary = "Extremely vulnerable to dictionary and automated guessing attacks.";

  if (finalScore < 25 || patterns.isCommonPassword || length < 6) {
    strengthLevel = "Very Weak";
    barPercent = 20;
    colorClass = "text-rose-600 bg-rose-600";
    summary = "Extremely weak. Likely present in known breach databases or guessable in seconds.";
  } else if (finalScore < 45 || length < 8) {
    strengthLevel = "Weak";
    barPercent = 40;
    colorClass = "text-orange-500 bg-orange-500";
    summary = "Weak defense. Easily cracked by brute-force tools.";
  } else if (finalScore < 68) {
    strengthLevel = "Fair";
    barPercent = 60;
    colorClass = "text-amber-500 bg-amber-500";
    summary = "Reasonable for low-risk accounts, but vulnerable to advanced dictionary attacks.";
  } else if (finalScore < 85) {
    strengthLevel = "Strong";
    barPercent = 80;
    colorClass = "text-blue-600 bg-blue-600";
    summary = "Strong resistance. Well-protected against common and automated brute-force attacks.";
  } else {
    strengthLevel = "Very Strong";
    barPercent = 100;
    colorClass = "text-emerald-600 bg-emerald-600";
    summary = "Exceptional entropy. Exceeds standard enterprise and banking security recommendations.";
  }

  // ---------------------------------------------------------------------------
  // Actionable Security Recommendations
  // ---------------------------------------------------------------------------
  const recommendations: string[] = [];

  if (patterns.isCommonPassword) {
    recommendations.push(
      "Do not use common words, names, or well-known passwords that appear in public data breaches."
    );
  }

  if (length < 8) {
    recommendations.push(
      "Increase length to at least 12–16 characters. Length is the single most effective defense against brute force."
    );
  } else if (length < 12) {
    recommendations.push(
      "Consider extending length beyond 12 characters for critical accounts like email, banking, or password managers."
    );
  }

  if (patterns.hasSequentialNumbers) {
    recommendations.push(
      "Avoid sequential numbers like '1234' or '9876', which are prioritized by automated crackers."
    );
  }

  if (patterns.hasSequentialLetters) {
    recommendations.push(
      "Avoid alphabetical sequences like 'abcd' or 'zyxw'."
    );
  }

  if (patterns.hasKeyboardWalk) {
    recommendations.push(
      "Avoid keyboard path patterns like 'qwerty' or 'asdfgh'."
    );
  }

  if (patterns.hasRepeatedChars) {
    recommendations.push(
      "Avoid repeating the same character consecutively (e.g. 'aaa' or '1111')."
    );
  }

  if (patterns.hasRepeatedPattern) {
    recommendations.push(
      "Avoid repeating pattern blocks or words (e.g. 'abcabc' or 'passpass')."
    );
  }

  if (!variety.hasUppercase) {
    recommendations.push("Add uppercase letters (A–Z) to increase character diversity.");
  }
  if (!variety.hasLowercase) {
    recommendations.push("Add lowercase letters (a–z) to increase character diversity.");
  }
  if (!variety.hasNumbers) {
    recommendations.push("Add numbers (0–9) to widen the character pool.");
  }
  if (!variety.hasSymbols) {
    recommendations.push("Include symbols (!@#$%) to protect against dictionary lookups.");
  }

  if (strengthLevel === "Strong" || strengthLevel === "Very Strong") {
    recommendations.push(
      "Never reuse this password across multiple services. Store unique passwords in a reputable password manager."
    );
    recommendations.push(
      "Enable Multi-Factor Authentication (MFA/2FA) on your account for an essential secondary layer of defense."
    );
  }

  return {
    passwordLength: length,
    strengthLevel,
    score: finalScore,
    barPercent,
    colorClass,
    variety,
    patterns,
    theoreticalEntropy,
    practicalEntropy,
    recommendations,
    summary,
  };
}
