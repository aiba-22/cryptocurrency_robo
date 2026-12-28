import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Box, Container, Paper, Typography } from "@mui/material";
import { AdjustmentTradingForm } from "@/components/automaticTrading/adjustmentTrading/AdjustmentTradingForm";
import { StaticOrderTradingForm } from "@/components/automaticTrading/staticTrading/StaticOrderTradingForm";
import { Loading } from "@/components/Loading";
import { t } from "@/i18n/server";
import { getRates, type Rates } from "@/server/data/rates";
import { getAdjustmentOrder, listStaticOrder } from "@/server/data/settings";

export const metadata: Metadata = { title: "自動取引" };

export default async function Page() {
  await connection();
  // レートの取得は待たず、届きしだい表示する
  const rates = getRates();

  return (
    <Container maxWidth="md">
      <Typography variant="h4" gutterBottom>
        {t("automaticTrading.title")}
      </Typography>
      <Box display="flex" gap={4} flexWrap="wrap" mt={2}>
        <TradingPanel title={t("repeatTrading.title")}>
          <StaticOrderSection rates={rates} />
        </TradingPanel>
        <TradingPanel title={t("adjustmentTrading.title")}>
          <AdjustmentOrderSection rates={rates} />
        </TradingPanel>
      </Box>
    </Container>
  );
}

const TradingPanel = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <Paper elevation={3} sx={{ flex: 1, minWidth: 300, p: 2 }}>
    <Container maxWidth="sm">
      <Typography variant="h4" gutterBottom>
        {title}
      </Typography>
      <Suspense fallback={<Loading />}>{children}</Suspense>
    </Container>
  </Paper>
);

type SectionProps = { rates: Promise<Rates | null> };

const StaticOrderSection = async ({ rates }: SectionProps) => (
  <StaticOrderTradingForm orderList={await listStaticOrder()} rates={rates} />
);

const AdjustmentOrderSection = async ({ rates }: SectionProps) => (
  <AdjustmentTradingForm setting={await getAdjustmentOrder()} rates={rates} />
);
