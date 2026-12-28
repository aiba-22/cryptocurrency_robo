import "server-only";
import { createInstance } from "i18next";
import { i18nConfig } from "./config";

// react-i18nextはサーバーコンポーネントで使えないため、i18nextを直接使う
const i18n = createInstance();
i18n.init(i18nConfig);

export const t = i18n.getFixedT("ja");
