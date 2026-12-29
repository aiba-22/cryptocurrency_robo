import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { Box, Container, Typography } from "@mui/material";
import { Panel } from "@/components/Panel";
import { QuailHero } from "@/components/quail/QuailHero";
import { t } from "@/i18n/server";
import { getWallet, type WalletAsset } from "@/server/data/wallet";

export const metadata: Metadata = { title: "ウォレット" };

export default async function Page() {
  await connection();

  return (
    <Container maxWidth="sm">
      <Suspense
        fallback={
          <QuailHero
            title={t("wallet.title")}
            message={t("quail.wallet.loading")}
            mood="watch"
          />
        }
      >
        <WalletSection />
      </Suspense>
    </Container>
  );
}

const formatYen = (value: number) =>
  `${Math.floor(value).toLocaleString("ja-JP")}円`;

const formatAmount = (symbol: string, amount: number) =>
  symbol === "JPY"
    ? formatYen(amount)
    : amount.toLocaleString("ja-JP", { maximumFractionDigits: 8 });

const WalletSection = async () => {
  const wallet = await getWallet();

  if (wallet.status !== "success") {
    return (
      <>
        <QuailHero
          title={t("wallet.title")}
          message={t(`quail.wallet.${wallet.status}`)}
          mood="guide"
        />
        <Panel>
          <Typography sx={{ mb: 1 }}>{t(`wallet.${wallet.status}`)}</Typography>
          <Typography
            sx={{ "& a": { color: "secondary.main", fontWeight: 700 } }}
          >
            <Link href="/setting">{t("wallet.openSetting")}</Link>
          </Typography>
        </Panel>
      </>
    );
  }

  const { total, assets } = wallet;
  return (
    <>
      <QuailHero
        title={t("wallet.title")}
        message={
          assets.length > 0
            ? t("quail.wallet.total", { total: formatYen(total) })
            : t("quail.wallet.empty")
        }
        mood="guide"
      />
      {assets.length > 0 && (
        <Panel title={t("wallet.assets")}>
          <Box component="ul" sx={{ m: 0, p: 0 }}>
            {assets.map((asset) => (
              <AssetRow key={asset.symbol} {...asset} />
            ))}
          </Box>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
            {t("wallet.notice")}
          </Typography>
        </Panel>
      )}
    </>
  );
};

const AssetRow = ({ symbol, amount, available, value }: WalletAsset) => {
  const isYen = symbol === "JPY";
  return (
    <Box
      component="li"
      sx={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "baseline",
        gap: 2,
        py: 1.5,
        listStyle: "none",
        borderBottom: "2px dashed",
        borderColor: "divider",
      }}
    >
      <Typography sx={{ fontWeight: 700 }}>
        {isYen ? t("wallet.yen") : symbol}
      </Typography>
      <Box sx={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
        <Typography>{formatAmount(symbol, amount)}</Typography>
        {!isYen && (
          <Typography variant="body2" color="textSecondary">
            {t("wallet.value", { value: formatYen(value) })}
          </Typography>
        )}
        {available < amount && (
          <Typography variant="body2" color="textSecondary">
            {t("wallet.available", {
              available: formatAmount(symbol, available),
            })}
          </Typography>
        )}
      </Box>
    </Box>
  );
};
