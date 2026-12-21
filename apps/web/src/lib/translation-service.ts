"use client";

import type { QuickTranslateLanguage } from "@english-learning/contracts";
import { apiClient } from "@/lib/api";

export type TranslationProvider = "cache" | "chrome-translator" | "backend";

export interface TranslationResult {
  text: string;
  provider: TranslationProvider;
}

export interface TranslationOptions {
  sourceLang?: QuickTranslateLanguage;
  targetLang?: QuickTranslateLanguage;
}

export type ChromeTranslatorAvailability =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable"
  | "unsupported";

interface ChromeTranslatorInstance {
  translate(input: string): Promise<string>;
  destroy?: () => void;
}

interface ChromeTranslatorGlobal {
  availability(options: {
    sourceLanguage: string;
    targetLanguage: string;
  }): Promise<"available" | "downloadable" | "downloading" | "unavailable">;
  create(options: {
    sourceLanguage: string;
    targetLanguage: string;
  }): Promise<ChromeTranslatorInstance>;
}

const IDB_NAME = "luma-translation-cache";
const IDB_VERSION = 1;
const IDB_STORE = "translations";
const MAX_MEM_CACHE = 1500;
const CHROME_TRANSLATE_TIMEOUT_MS = 3500;
const BACKEND_BATCH_SIZE = 15;

function getChromeTranslatorCtor(): ChromeTranslatorGlobal | null {
  if (typeof globalThis === "undefined") return null;
  if (!("Translator" in globalThis)) return null;
  const candidate = (globalThis as Record<string, unknown>).Translator;
  if (
    candidate &&
    typeof candidate === "object" &&
    "availability" in candidate &&
    "create" in candidate
  ) {
    return candidate as ChromeTranslatorGlobal;
  }
  return null;
}

function makeCacheKey(
  sourceLang: QuickTranslateLanguage,
  targetLang: QuickTranslateLanguage,
  text: string,
): string {
  return `${sourceLang}:${targetLang}:${text.trim()}`;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Translation timeout")), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * Lightweight, zero-bloat unified Translation Service for Luma AI.
 *
 * Priority chain:
 *   1. In-memory + IndexedDB persistent cache (0ms, 0 VND, 0 RAM bloat)
 *   2. Chrome built-in Translator API (feature-detected, 0 VND, native engine)
 *   3. Backend `/api/v1/translation/quick-translate` (batched + server-cached + OpenRouter/Groq free fallback)
 */
class UnifiedTranslationService {
  private readonly memCache = new Map<string, string>();
  private readonly translatorInstances = new Map<
    string,
    Promise<ChromeTranslatorInstance | null>
  >();
  private readonly inFlight = new Map<string, Promise<string>>();
  private dbPromise: Promise<IDBDatabase | null> | null = null;

  private openDb(): Promise<IDBDatabase | null> {
    if (typeof window === "undefined" || typeof indexedDB === "undefined") {
      return Promise.resolve(null);
    }
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise<IDBDatabase | null>((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, IDB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });

    return this.dbPromise;
  }

  private setMemCache(key: string, value: string): void {
    if (this.memCache.size >= MAX_MEM_CACHE) {
      const oldest = this.memCache.keys().next().value;
      if (oldest !== undefined) {
        this.memCache.delete(oldest);
      }
    }
    this.memCache.set(key, value);
  }

  private async getCached(key: string): Promise<string | null> {
    const fromMem = this.memCache.get(key);
    if (fromMem !== undefined) {
      this.memCache.delete(key);
      this.memCache.set(key, fromMem);
      return fromMem;
    }

    const db = await this.openDb();
    if (!db) return null;

    return new Promise<string | null>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readonly");
        const store = tx.objectStore(IDB_STORE);
        const req = store.get(key);
        req.onsuccess = () => {
          const val = typeof req.result === "string" ? req.result : null;
          if (val !== null) {
            this.setMemCache(key, val);
          }
          resolve(val);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  private async setCached(key: string, value: string): Promise<void> {
    this.setMemCache(key, value);
    const db = await this.openDb();
    if (!db) return;

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readwrite");
        const store = tx.objectStore(IDB_STORE);
        store.put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  async getChromeAvailability(
    sourceLang: QuickTranslateLanguage = "en",
    targetLang: QuickTranslateLanguage = "vi",
  ): Promise<ChromeTranslatorAvailability> {
    const ctor = getChromeTranslatorCtor();
    if (!ctor) return "unsupported";
    try {
      return await ctor.availability({
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
      });
    } catch {
      return "unavailable";
    }
  }

  /**
   * Lazily initializes a singleton Chrome Translator instance ONLY if already
   * downloaded (`available`), or when explicitly requested via a user gesture.
   */
  private getChromeTranslator(
    sourceLang: QuickTranslateLanguage,
    targetLang: QuickTranslateLanguage,
    allowDownload = false,
  ): Promise<ChromeTranslatorInstance | null> {
    const pairKey = `${sourceLang}->${targetLang}`;
    const existing = this.translatorInstances.get(pairKey);
    if (existing) return existing;

    const initPromise = (async (): Promise<ChromeTranslatorInstance | null> => {
      const ctor = getChromeTranslatorCtor();
      if (!ctor) return null;
      try {
        const status = await ctor.availability({
          sourceLanguage: sourceLang,
          targetLanguage: targetLang,
        });
        if (
          status === "available" ||
          (allowDownload && (status === "downloadable" || status === "downloading"))
        ) {
          return await ctor.create({
            sourceLanguage: sourceLang,
            targetLanguage: targetLang,
          });
        }
        return null;
      } catch {
        this.translatorInstances.delete(pairKey);
        return null;
      }
    })();

    this.translatorInstances.set(pairKey, initPromise);
    return initPromise;
  }

  /**
   * Call inside a user click handler if you want to trigger downloading the
   * Chrome on-device language pack when availability is "downloadable".
   */
  async enableChromeTranslator(
    sourceLang: QuickTranslateLanguage = "en",
    targetLang: QuickTranslateLanguage = "vi",
  ): Promise<boolean> {
    const pairKey = `${sourceLang}->${targetLang}`;
    this.translatorInstances.delete(pairKey);
    const instance = await this.getChromeTranslator(sourceLang, targetLang, true);
    return Boolean(instance);
  }

  private async tryChromeTranslate(
    text: string,
    sourceLang: QuickTranslateLanguage,
    targetLang: QuickTranslateLanguage,
  ): Promise<string | null> {
    const instance = await this.getChromeTranslator(sourceLang, targetLang, false);
    if (!instance) return null;
    try {
      const translated = await withTimeout(
        instance.translate(text),
        CHROME_TRANSLATE_TIMEOUT_MS,
      );
      return translated.trim() || null;
    } catch {
      return null;
    }
  }

  async translate(
    rawText: string,
    options: TranslationOptions = {},
  ): Promise<TranslationResult> {
    const text = rawText.trim();
    const sourceLang = options.sourceLang ?? "en";
    const targetLang = options.targetLang ?? "vi";

    if (!text || sourceLang === targetLang) {
      return { text, provider: "cache" };
    }

    const key = makeCacheKey(sourceLang, targetLang, text);

    // 1. Cache (memory + IndexedDB)
    const cached = await this.getCached(key);
    if (cached !== null) {
      return { text: cached, provider: "cache" };
    }

    // Deduplicate concurrent requests for the exact same text
    const pending = this.inFlight.get(key);
    if (pending) {
      const resolved = await pending;
      return { text: resolved, provider: "cache" };
    }

    let usedProvider: TranslationProvider = "backend";
    const job = (async (): Promise<string> => {
      // 2. Chrome Built-in Translator API (0 VND, instant, zero tab bloat)
      const chromeResult = await this.tryChromeTranslate(
        text,
        sourceLang,
        targetLang,
      );
      if (chromeResult) {
        usedProvider = "chrome-translator";
        void this.setCached(key, chromeResult);
        return chromeResult;
      }

      // 3. Backend quick-translate fallback (OpenRouter/Groq free + server cache)
      const backendRes = await apiClient.quickTranslate({
        texts: [text],
        sourceLang,
        targetLang,
      });
      const translated = (backendRes.translations[0] ?? text).trim();
      usedProvider = "backend";
      void this.setCached(key, translated);
      return translated;
    })();

    this.inFlight.set(key, job);
    try {
      const result = await job;
      return { text: result, provider: usedProvider };
    } finally {
      this.inFlight.delete(key);
    }
  }

  /**
   * Translates an array of lines (e.g. YouTube subtitles) efficiently:
   * - Hits IndexedDB cache first
   * - Uses Chrome Translator API on-device if already available
   * - Otherwise sends uncached lines in compact batches to backend `/quick-translate`
   */
  async translateBatch(
    rawTexts: string[],
    options: TranslationOptions = {},
  ): Promise<string[]> {
    const sourceLang = options.sourceLang ?? "en";
    const targetLang = options.targetLang ?? "vi";

    if (rawTexts.length === 0) return [];
    if (sourceLang === targetLang) return rawTexts;

    const results: Array<string | null> = new Array(rawTexts.length).fill(null);
    const uncachedIndices: number[] = [];
    const uncachedTexts: string[] = [];

    // 1. Check cache for every line
    await Promise.all(
      rawTexts.map(async (raw, idx) => {
        const clean = raw.trim();
        if (!clean) {
          results[idx] = "";
          return;
        }
        const key = makeCacheKey(sourceLang, targetLang, clean);
        const cached = await this.getCached(key);
        if (cached !== null) {
          results[idx] = cached;
        } else {
          uncachedIndices.push(idx);
          uncachedTexts.push(clean);
        }
      }),
    );

    if (uncachedTexts.length === 0) {
      return results.map((r, i) => r ?? rawTexts[i] ?? "");
    }

    // 2. Try Chrome Translator API on-device if available
    const chromeInstance = await this.getChromeTranslator(
      sourceLang,
      targetLang,
      false,
    );
    const stillMissingIndices: number[] = [];
    const stillMissingTexts: string[] = [];

    if (chromeInstance) {
      for (let i = 0; i < uncachedTexts.length; i++) {
        const text = uncachedTexts[i]!;
        const origIdx = uncachedIndices[i]!;
        try {
          const translated = await withTimeout(
            chromeInstance.translate(text),
            CHROME_TRANSLATE_TIMEOUT_MS,
          );
          const cleanOut = translated.trim();
          if (cleanOut) {
            results[origIdx] = cleanOut;
            void this.setCached(makeCacheKey(sourceLang, targetLang, text), cleanOut);
            continue;
          }
        } catch {
          // Fall through to backend batch for this & remaining items
        }
        stillMissingIndices.push(origIdx);
        stillMissingTexts.push(text);
      }
    } else {
      stillMissingIndices.push(...uncachedIndices);
      stillMissingTexts.push(...uncachedTexts);
    }

    // 3. Backend batch fallback (chunks of BACKEND_BATCH_SIZE)
    for (let start = 0; start < stillMissingTexts.length; start += BACKEND_BATCH_SIZE) {
      const chunkTexts = stillMissingTexts.slice(start, start + BACKEND_BATCH_SIZE);
      const chunkIndices = stillMissingIndices.slice(
        start,
        start + BACKEND_BATCH_SIZE,
      );
      try {
        const res = await apiClient.quickTranslate({
          texts: chunkTexts,
          sourceLang,
          targetLang,
        });
        chunkIndices.forEach((origIdx, i) => {
          const rawOut = (res.translations[i] ?? "").trim();
          const orig = (chunkTexts[i] ?? "").trim();
          const isUntranslated =
            !rawOut ||
            (sourceLang !== targetLang && rawOut.toLowerCase() === orig.toLowerCase());
          results[origIdx] = isUntranslated ? "" : rawOut;
          if (!isUntranslated) {
            void this.setCached(
              makeCacheKey(sourceLang, targetLang, chunkTexts[i]!),
              rawOut,
            );
          }
        });
      } catch {
        // Leave empty on network/503 error so UI doesn't render duplicate English text
        chunkIndices.forEach((origIdx) => {
          results[origIdx] = "";
        });
      }
    }

    return results.map((r, i) => r ?? rawTexts[i] ?? "");
  }

  /**
   * Fire-and-forget prefetch (e.g. next 10 YouTube subtitle lines).
   */
  prefetch(rawTexts: string[], options: TranslationOptions = {}): void {
    if (rawTexts.length === 0) return;
    void this.translateBatch(rawTexts, options).catch(() => {});
  }
}

export const translationService = new UnifiedTranslationService();
