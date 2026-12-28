import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Container } from "@mui/material";
import { Loading } from "@/components/Loading";
import { PriceAlertForm } from "@/components/PriceAlertForm";
import { Panel } from "@/components/Panel";
import { QuailHero } from "@/components/quail/QuailHero";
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
}) => {
  const setting = await getPriceAlert();
  const message = setting
    ? t("quail.priceAlert.watching", {
        symbol: setting.symbol,
        price: setting.price.toLocaleString("ja-JP"),
        direction: t(
          `quail.priceAlert.${setting.isUpperLimit ? "upper" : "lower"}`
        ),
      })
    : t("quail.priceAlert.unset");

  return (
    <>
      <QuailHero title={t("priceAlert.title")} message={message} mood="watch" />
      <Panel>
        <PriceAlertForm setting={setting} rates={rates} />
      </Panel>
    </>
  );
};
