"use client";

import "../i18n";
import { useRefreshOnVisible } from "../components/useRefreshOnVisible";

export const Providers = ({ children }: { children: React.ReactNode }) => {
  useRefreshOnVisible();
  return children;
};
