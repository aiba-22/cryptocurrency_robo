import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Container, Typography } from "@mui/material";
import { Loading } from "@/components/Loading";
import { PriceAlertForm } from "@/components/PriceAlertForm";
import { t } from "@/i18n/server";
import { getRates, type Rates } from "@/server/data/rates";
import { getPriceAlert } from "@/server/data/settings";

export const metadata: Metadata = { title: "価格アラート" };

export default async function Page() {
  await connection();
  // レートの取得は待たず、届きしだい表示する
  const rates = getRates();

  return (
    <Container maxWidth="sm">
      <Typography variant="h4" gutterBottom>
        {t("priceAlert.title")}
      </Typography>
      <Suspense fallback={<Loading />}>
        <PriceAlertSection rates={rates} />
      </Suspense>
    </Container>
  );
}

const PriceAlertSection = async ({
  rates,
}: {
  rates: Promise<Rates | null>;
}) => <PriceAlertForm setting={await getPriceAlert()} rates={rates} />;
