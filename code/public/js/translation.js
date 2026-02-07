/* ==========================================================================
   TRANSLATION SERVICE
   Handles text localization using a hybrid approach:
   1. Local Dictionary (for static UI elements - fast & reliable).
   2. External API (for dynamic content - fallback).
   ========================================================================== */

class TranslationService {
  constructor() {
    this.currentLang = "es"; // Default language
    this.apiUrl = "https://api.mymemory.translated.net/get";

    // Cache to store API results and prevent re-fetching the same strings.
    // Structure: { "Hello_en_es": "Hola", ... }
    this.translationCache = {};

    // Static Dictionary for UI elements that shouldn't rely on an API
    // This ensures navigation tabs are always correct and instant.
    this.dictionary = {
      // English -> Spanish
      All: "Todos",
      Reception: "Recepción",
      "In Progress": "En trabajo",
      Ready: "Listo",
      "Ver Detalles": "View Details",
      Owner: "Propietario",

      // Spanish -> English
      Todos: "All",
      Recepción: "Reception",
      "En trabajo": "In Progress",
      Listo: "Ready",
      "View Details": "Ver Detalles",
      Propietario: "Owner",
    };
  }

  /**
   * Main method to switch the entire application language.
   * @returns {Promise<string>} The new language code ('en' or 'es')
   */
  async toggleLanguage() {
    const targetLang = this.currentLang === "es" ? "en" : "es";
    const sourceLang = this.currentLang;

    console.log(`[Translation] Switching: ${sourceLang} -> ${targetLang}`);

    // 1. Update the Toggle Button Text
    const btn = document.getElementById("langToggleBtn");
    if (btn) {
      // If switching to English, button should say "Español" (to switch back)
      btn.innerText = targetLang === "es" ? "English" : "Español";
    }

    // 2. Select all translatable elements
    const elements = document.querySelectorAll(".translate");

    // 3. Process translations in parallel (Faster than a simple for-loop)
    const translationPromises = Array.from(elements).map(async (el) => {
      // Get the text we want to translate
      // If we previously stored the original English text, use that to avoid "drift"
      const textToTranslate =
        el.getAttribute("data-original") || el.innerText.trim();

      // Save original on first run so we don't lose the source meaning
      if (!el.getAttribute("data-original")) {
        el.setAttribute("data-original", textToTranslate);
      }

      // Check Local Dictionary First (Fastest)
      if (this.dictionary[textToTranslate]) {
        el.innerText = this.dictionary[textToTranslate];
        return;
      }

      // Fallback to API
      const translatedText = await this.fetchTranslation(
        textToTranslate,
        sourceLang,
        targetLang,
      );

      if (translatedText) {
        el.innerText = translatedText;
      }
    });

    // Wait for all translations to finish
    await Promise.all(translationPromises);

    // 4. Update internal state
    this.currentLang = targetLang;

    // 5. Update Tab Filters specifically (uses dictionary logic)
    this.updateTabs(targetLang);

    return targetLang;
  }

  /**
   * Fetches translation from MyMemory API with Caching
   */
  async fetchTranslation(text, source, target) {
    // Generate a unique key for the cache
    const cacheKey = `${text}_${source}_${target}`;

    // 1. Check Cache
    if (this.translationCache[cacheKey]) {
      return this.translationCache[cacheKey];
    }

    try {
      // 2. Network Request
      const url = `${this.apiUrl}?q=${encodeURIComponent(text)}&langpair=${source}|${target}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.responseStatus === 200) {
        const result = data.responseData.translatedText;

        // 3. Save to Cache
        this.translationCache[cacheKey] = result;
        return result;
      } else {
        console.warn(`[Translation API Error] ${data.responseDetails}`);
        return text; // Return original on failure
      }
    } catch (error) {
      console.error("[Translation Network Error]", error);
      return text;
    }
  }

  /**
   * Helper to ensure Status Tabs match the exact strings required for filtering.
   */
  updateTabs(lang) {
    // We Map strict UI values to ensure the filter logic in dashboard.js doesn't break
    const tabMap = {
      en: {
        Todos: "All",
        Recepción: "Reception",
        "En trabajo": "In Progress",
        Listo: "Ready",
      },
      es: {
        All: "Todos",
        Reception: "Recepción",
        "In Progress": "En trabajo",
        Ready: "Listo",
      },
    };

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const currentText = btn.innerText.trim();
      // If a mapping exists, use it
      if (tabMap[lang] && tabMap[lang][currentText]) {
        btn.innerText = tabMap[lang][currentText];
      }
    });
  }

  /**
   * Called by Dashboard when new cards are added via JS.
   * Translates them immediately if the current mode is not Spanish.
   */
  async updateNewElements(container) {
    // If we are in the default language, no need to translate new cards
    if (this.currentLang === "es") return;

    console.log("[Translation] Processing new dynamic elements...");

    const elements = container.querySelectorAll(".translate");

    // Process new elements
    for (const el of elements) {
      const text = el.innerText;

      // Check Dictionary
      if (this.dictionary[text]) {
        el.innerText = this.dictionary[text];
        continue;
      }

      // Or Fetch from API (es -> en)
      const translated = await this.fetchTranslation(
        text,
        "es",
        this.currentLang,
      );
      if (translated) {
        el.innerText = translated;
      }
    }
  }
}

// Initialize Global Instance
const translator = new TranslationService();
