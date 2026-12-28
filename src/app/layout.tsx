import type { Metadata } from "next";
import { Box, Container } from "@mui/material";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import { Navigation } from "../components/Navigation";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: { default: "cryptocurrencyRobo", template: "%s | cryptocurrencyRobo" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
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
