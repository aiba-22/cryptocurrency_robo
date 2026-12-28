"use client";

import { CssBaseline, ThemeProvider } from "@mui/material";
import "../i18n";
import { useRefreshOnVisible } from "../components/useRefreshOnVisible";
import { theme } from "../theme";

export const Providers = ({ children }: { children: React.ReactNode }) => {
  useRefreshOnVisible();
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
};
