/**
 * Password Generator Processor Module
 *
 * Implements cryptographically secure, unbiased random password generation,
 * character exclusion rules, Fisher-Yates secure shuffle, and entropy calculation.
 */

export interface PasswordOptions {
  length: number;
  includeUppercase: boolean;
  includeLowercase: boolean;
  includeNumbers: boolean;
  includeSymbols: boolean;
  excludeAmbiguous: boolean;
  customExcludedChars: string;
}

export type PasswordPresetId = "simple" | "strong" | "very-strong" | "pin";

export interface PasswordPreset {
  id: PasswordPresetId;
  name: string;
  description: string;
  options: Partial<PasswordOptions>;
  defaultLength?: number;
}

export type StrengthRating = "Weak" | "Fair" | "Strong" | "Very Strong";

export interface PasswordStrengthInfo {
  score: number; // 1 to 4
  rating: StrengthRating;
  entropyBits: number;
  poolSize: number;
  colorClass: string;
  barWidthPercent: number;
  description: string;
}

export interface PasswordGenerationResult {
  password: string;
  entropy: number;
  strength: PasswordStrengthInfo;
  poolSize: number;
  characterCategoriesUsed: number;
  timestamp: number;
}

export interface BulkPasswordGenerationResult {
  passwords: PasswordGenerationResult[];
  optionsUsed: PasswordOptions;
}

// -----------------------------------------------------------------------------
// Character Sets Constants
// -----------------------------------------------------------------------------

export const UPPERCASE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const LOWERCASE_CHARS = "abcdefghijklmnopqrstuvwxyz";
export const NUMBER_CHARS = "0123456789";
export const SYMBOL_CHARS = "!@#$%^&*()_+-=[]{}|;:,.<>?";

/**
 * Ambiguous characters:
 * 0 (zero) and O (uppercase o)
 * 1 (one), l (lowercase L), and I (uppercase i)
 */
export const AMBIGUOUS_CHARS = ["0", "O", "1", "l", "I"];

export const DEFAULT_PASSWORD_OPTIONS: PasswordOptions = {
  length: 16,
  includeUppercase: true,
  includeLowercase: true,
  includeNumbers: true,
  includeSymbols: true,
  excludeAmbiguous: false,
  customExcludedChars: "",
};

export const PASSWORD_PRESETS: Record<PasswordPresetId, PasswordPreset> = {
  simple: {
    id: "simple",
    name: "Simple",
    description: "Uppercase & lowercase letters (easy to type).",
    options: {
      includeUppercase: true,
      includeLowercase: true,
      includeNumbers: false,
      includeSymbols: false,
    },
    defaultLength: 16,
  },
  strong: {
    id: "strong",
    name: "Strong",
    description: "Letters and numbers for solid security.",
    options: {
      includeUppercase: true,
      includeLowercase: true,
      includeNumbers: true,
      includeSymbols: false,
    },
    defaultLength: 16,
  },
  "very-strong": {
    id: "very-strong",
    name: "Very Strong",
    description: "Letters, numbers, and symbols for maximum entropy.",
    options: {
      includeUppercase: true,
      includeLowercase: true,
      includeNumbers: true,
      includeSymbols: true,
    },
    defaultLength: 16,
  },
  pin: {
    id: "pin",
    name: "PIN",
    description: "Numbers only (numeric codes or cards).",
    options: {
      includeUppercase: false,
      includeLowercase: false,
      includeNumbers: true,
      includeSymbols: false,
      excludeAmbiguous: false,
    },
    defaultLength: 6,
  },
};

// -----------------------------------------------------------------------------
// Secure Random Number Generation (Unbiased Rejection Sampling)
// -----------------------------------------------------------------------------

/**
 * Checks if cryptographically secure randomness is supported.
 */
export function isSecureRandomAvailable(): boolean {
  return (
    typeof globalThis !== "undefined" &&
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.getRandomValues === "function"
  );
}

/**
 * Generates an unbiased random integer in the range [0, max - 1].
 *
 * Uses rejection sampling on 32-bit unsigned integers to eliminate modulo bias.
 */
export function getSecureRandomInt(max: number): number {
  if (max <= 1) return 0;
  if (!isSecureRandomAvailable()) {
    throw new Error(
      "Cryptographically secure randomness (Web Crypto API) is not available in this browser environment."
    );
  }

  const range = max;
  // Maximum value for uint32: 2^32 = 4294967296
  const maxUint32 = 0x100000000;
  // Largest multiple of `range` that fits in uint32
  const limit = maxUint32 - (maxUint32 % range);

  const uint32Buffer = new Uint32Array(1);

  while (true) {
    globalThis.crypto.getRandomValues(uint32Buffer);
    const rand = uint32Buffer[0];
    if (rand < limit) {
      return rand % range;
    }
  }
}

/**
 * Performs a cryptographically secure in-place Fisher-Yates shuffle.
 */
export function secureShuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = getSecureRandomInt(i + 1);
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

// -----------------------------------------------------------------------------
// Character Pool Construction & Filtering
// -----------------------------------------------------------------------------

export interface CategoryPool {
  name: string;
  characters: string[];
}

export interface PreparedPools {
  categoryPools: CategoryPool[];
  combinedPool: string[];
  error?: string;
}

/**
 * Filters a character string according to ambiguous character rules and custom excluded characters.
 */
export function filterCharacters(
  rawChars: string,
  excludeAmbiguous: boolean,
  customExcluded: string
): string[] {
  const excludedSet = new Set<string>();

  if (excludeAmbiguous) {
    for (const char of AMBIGUOUS_CHARS) {
      excludedSet.add(char);
    }
  }

  if (customExcluded) {
    for (const char of customExcluded) {
      excludedSet.add(char);
    }
  }

  const filtered: string[] = [];
  for (const char of rawChars) {
    if (!excludedSet.has(char)) {
      filtered.push(char);
    }
  }

  // Deduplicate characters
  return Array.from(new Set(filtered));
}

/**
 * Builds and validates the character pools based on user settings.
 */
export function buildCharacterPools(options: PasswordOptions): PreparedPools {
  const {
    includeUppercase,
    includeLowercase,
    includeNumbers,
    includeSymbols,
    excludeAmbiguous,
    customExcludedChars,
  } = options;

  if (
    !includeUppercase &&
    !includeLowercase &&
    !includeNumbers &&
    !includeSymbols
  ) {
    return {
      categoryPools: [],
      combinedPool: [],
      error: "Please select at least one character category (Uppercase, Lowercase, Numbers, or Symbols).",
    };
  }

  const categoryPools: CategoryPool[] = [];

  if (includeUppercase) {
    const chars = filterCharacters(UPPERCASE_CHARS, excludeAmbiguous, customExcludedChars);
    if (chars.length === 0) {
      return {
        categoryPools: [],
        combinedPool: [],
        error: "Exclusion settings removed all Uppercase letters. Please adjust your excluded characters.",
      };
    }
    categoryPools.push({ name: "Uppercase", characters: chars });
  }

  if (includeLowercase) {
    const chars = filterCharacters(LOWERCASE_CHARS, excludeAmbiguous, customExcludedChars);
    if (chars.length === 0) {
      return {
        categoryPools: [],
        combinedPool: [],
        error: "Exclusion settings removed all Lowercase letters. Please adjust your excluded characters.",
      };
    }
    categoryPools.push({ name: "Lowercase", characters: chars });
  }

  if (includeNumbers) {
    const chars = filterCharacters(NUMBER_CHARS, excludeAmbiguous, customExcludedChars);
    if (chars.length === 0) {
      return {
        categoryPools: [],
        combinedPool: [],
        error: "Exclusion settings removed all Numbers. Please adjust your excluded characters.",
      };
    }
    categoryPools.push({ name: "Numbers", characters: chars });
  }

  if (includeSymbols) {
    const chars = filterCharacters(SYMBOL_CHARS, excludeAmbiguous, customExcludedChars);
    if (chars.length === 0) {
      return {
        categoryPools: [],
        combinedPool: [],
        error: "Exclusion settings removed all Symbols. Please adjust your excluded characters.",
      };
    }
    categoryPools.push({ name: "Symbols", characters: chars });
  }

  // Combined distinct pool
  const combinedSet = new Set<string>();
  for (const pool of categoryPools) {
    for (const char of pool.characters) {
      combinedSet.add(char);
    }
  }

  const combinedPool = Array.from(combinedSet);

  if (combinedPool.length === 0) {
    return {
      categoryPools: [],
      combinedPool: [],
      error: "No available characters remain after exclusions. Please relax your exclusion settings.",
    };
  }

  return {
    categoryPools,
    combinedPool,
  };
}

// -----------------------------------------------------------------------------
// Entropy Calculation & Strength Assessment
// -----------------------------------------------------------------------------

/**
 * Calculates entropy in bits:
 * Entropy = Length * log2(PoolSize)
 */
export function calculateEntropy(length: number, poolSize: number): number {
  if (length <= 0 || poolSize <= 1) return 0;
  const entropy = length * Math.log2(poolSize);
  return Math.round(entropy * 10) / 10;
}

/**
 * Evaluates password strength based on entropy, length, and character diversity.
 */
export function assessStrength(
  entropyBits: number,
  length: number,
  categoriesCount: number
): PasswordStrengthInfo {
  let score = 1;
  let rating: StrengthRating = "Weak";
  let colorClass = "text-rose-500 bg-rose-500";
  let barWidthPercent = 25;
  let description = "Easily cracked or guessed. Consider using more characters or varieties.";

  if (length < 8 || entropyBits < 36) {
    score = 1;
    rating = "Weak";
    colorClass = "text-rose-500 bg-rose-500";
    barWidthPercent = 25;
    description = "Very short or limited character variety. Susceptible to brute force.";
  } else if (entropyBits < 60 || categoriesCount < 2) {
    score = 2;
    rating = "Fair";
    colorClass = "text-amber-500 bg-amber-500";
    barWidthPercent = 50;
    description = "Moderate strength. Suitable for everyday low-risk accounts.";
  } else if (entropyBits < 80 || categoriesCount < 3) {
    score = 3;
    rating = "Strong";
    colorClass = "text-blue-500 bg-blue-500";
    barWidthPercent = 75;
    description = "High entropy with strong defense against automated dictionary and brute-force attacks.";
  } else {
    score = 4;
    rating = "Very Strong";
    colorClass = "text-emerald-500 bg-emerald-500";
    barWidthPercent = 100;
    description = "Exceptional entropy. Exceeds standard enterprise and banking security recommendations.";
  }

  return {
    score,
    rating,
    entropyBits,
    poolSize: 0, // Populated by caller
    colorClass,
    barWidthPercent,
    description,
  };
}

// -----------------------------------------------------------------------------
// Password Generation Core
// -----------------------------------------------------------------------------

/**
 * Generates a single cryptographically secure password matching the specified options.
 */
export function generatePassword(options: PasswordOptions): PasswordGenerationResult {
  const { length } = options;

  // Validate length bounds
  if (typeof length !== "number" || isNaN(length) || length < 4) {
    throw new Error("Password length must be at least 4 characters.");
  }
  if (length > 128) {
    throw new Error("Password length cannot exceed 128 characters.");
  }

  const prepared = buildCharacterPools(options);
  if (prepared.error) {
    throw new Error(prepared.error);
  }

  const { categoryPools, combinedPool } = prepared;

  if (length < categoryPools.length) {
    throw new Error(
      `Password length (${length}) must be at least equal to the number of selected categories (${categoryPools.length}) to guarantee all character types.`
    );
  }

  const passwordChars: string[] = [];

  // 1. Guarantee at least one character from each selected category
  for (const pool of categoryPools) {
    const randomIndex = getSecureRandomInt(pool.characters.length);
    passwordChars.push(pool.characters[randomIndex]);
  }

  // 2. Fill the remaining positions uniformly from the combined pool
  const remainingCount = length - passwordChars.length;
  for (let i = 0; i < remainingCount; i++) {
    const randomIndex = getSecureRandomInt(combinedPool.length);
    passwordChars.push(combinedPool[randomIndex]);
  }

  // 3. Cryptographically secure shuffle so guaranteed characters are not predictable at the start
  const shuffledChars = secureShuffle(passwordChars);
  const password = shuffledChars.join("");

  // 4. Calculate entropy and strength
  const entropy = calculateEntropy(length, combinedPool.length);
  const strength = assessStrength(entropy, length, categoryPools.length);
  strength.poolSize = combinedPool.length;

  return {
    password,
    entropy,
    strength,
    poolSize: combinedPool.length,
    characterCategoriesUsed: categoryPools.length,
    timestamp: Date.now(),
  };
}

/**
 * Generates multiple passwords in bulk.
 */
export function generateMultiplePasswords(
  options: PasswordOptions,
  count: number
): BulkPasswordGenerationResult {
  const safeCount = Math.max(1, Math.min(50, Math.floor(count || 1)));
  const passwords: PasswordGenerationResult[] = [];

  for (let i = 0; i < safeCount; i++) {
    passwords.push(generatePassword(options));
  }

  return {
    passwords,
    optionsUsed: { ...options },
  };
}
