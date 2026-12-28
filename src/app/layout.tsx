import type { Metadata } from "next";
import { Zen_Maru_Gothic } from "next/font/google";
import { Box, Container } from "@mui/material";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import { Navigation } from "../components/Navigation";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: { default: "出稼ぎウズラ", template: "%s | 出稼ぎウズラ" },
};

// 日本語は文字数が多いため、先読みせず使う分だけ読み込む
const rounded = Zen_Maru_Gothic({
  weight: ["500", "700"],
  preload: false,
  variable: "--font-rounded",
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja" className={rounded.variable}>
      <body>
        <AppRouterCacheProvider>
          <Providers>
            <Navigation />
            <Container>
              <Box my={4}>{children}</Box>
            </Container>
          </Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
