import type { InitOptions } from "i18next";
import translationJa from "./locales/ja/translation.json";
import translationEn from "./locales/en/translation.json";

export const i18nConfig: InitOptions = {
  lng: "ja",
  fallbackLng: "ja",
  interpolation: {
    escapeValue: false,
  },
  resources: {
    ja: { translation: translationJa },
    en: { translation: translationEn },
  },
};
