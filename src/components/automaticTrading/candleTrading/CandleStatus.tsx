import { Fragment, useEffect, useState } from "react";
import { Alert, Box, Button, Grid, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { fetchCandlePrices } from "@/app/automaticTrading/actions";
import type { CandlePrices } from "@/server/data/settings";
import type { CandleInterval } from "../../../feature/automaticTrading/constants";
import { Loading } from "../../Loading";
import type { SavedCandleOrder } from "./CandleTradingForm";

type CandleStatusProps = {
  order?: SavedCandleOrder;
  symbol: string;
  candleInterval: CandleInterval;
  budget?: number;
  onClear: () => void;
};

const format = (value: number) =>
  value.toLocaleString("ja-JP", { maximumFractionDigits: 8 });

// 保存する前でも、選んでいる通貨と足での判断を表示する
const useCandlePrices = (
  symbol: string,
  candleInterval: CandleInterval,
  order?: SavedCandleOrder
) => {
  const key = `${symbol}/${candleInterval}`;
  const [result, setResult] = useState<{ key: string; prices: CandlePrices }>();

  // 画面が更新されるとorderも新しくなるため、そのときに価格も取り直す
  useEffect(() => {
    let isCurrent = true;
    fetchCandlePrices({ symbol, candleInterval })
      .catch(() => null)
      .then((prices) => {
        if (isCurrent) setResult({ key, prices });
      });
    return () => {
      isCurrent = false;
    };
  }, [key, symbol, candleInterval, order]);

  return result?.key === key ? result : undefined;
};

export const CandleStatus = ({
  order,
  symbol,
  candleInterval,
  budget,
  onClear,
}: CandleStatusProps) => {
  const { t } = useTranslation("translation", { keyPrefix: "candleTrading" });
  const result = useCandlePrices(symbol, candleInterval, order);
  const positionSize = order?.positionSize ?? 0;

  return (
    <Box sx={{ mt: 4, pt: 3, borderTop: "2px dashed", borderColor: "divider" }}>
      <Typography variant="h6" component="h3" gutterBottom>
        {t("status.title", {
          symbol,
          interval: t(`interval.${candleInterval}`),
        })}
      </Typography>
      {order?.isPending && (
        <Alert severity="info" sx={{ mb: 1 }}>
          {t("status.pending")}
        </Alert>
      )}
      {result ? <Prices prices={result.prices} budget={budget} /> : <Loading />}
      <Rows
        rows={[
          [
            t("status.positionSize"),
            order && positionSize > 0
              ? `${format(positionSize)} ${order.setting.symbol}`
              : t("status.none"),
          ],
        ]}
      />
      {positionSize > 0 && (
        <Box mt={1} display="flex" justifyContent="flex-end">
          <Button size="small" color="secondary" onClick={onClear}>
            {t("form.clearButton")}
          </Button>
        </Box>
      )}
    </Box>
  );
};

const Prices = ({
  prices,
  budget,
}: {
  prices: CandlePrices;
  budget?: number;
}) => {
  const { t } = useTranslation("translation", {
    keyPrefix: "candleTrading.status",
  });
  if (!prices) return <Alert severity="warning">{t("unavailable")}</Alert>;

  const { buyPrice, sellPrice, breakEvenPrice, minBudget } = prices;
  return (
    <>
      {budget !== undefined && budget < minBudget && (
        <Alert severity="warning" sx={{ mb: 1 }}>
          {t("budgetTooSmall", { minBudget: format(minBudget) })}
        </Alert>
      )}
      <Rows
        rows={[
          [t("buyPrice"), `${format(buyPrice)}円`],
          [t("sellPrice"), `${format(sellPrice)}円`],
          ...(breakEvenPrice > 0
            ? [[t("breakEvenPrice"), `${format(breakEvenPrice)}円`] as const]
            : []),
        ]}
      />
    </>
  );
};

const Rows = ({ rows }: { rows: (readonly [string, string])[] }) => (
  <Grid container component="dl" rowSpacing={1} sx={{ m: 0 }}>
    {rows.map(([label, value]) => (
      <Fragment key={label}>
        <Grid item xs={7} component="dt">
          <Typography color="textSecondary">{label}</Typography>
        </Grid>
        <Grid item xs={5} component="dd" sx={{ m: 0, textAlign: "right" }}>
          <Typography sx={{ fontVariantNumeric: "tabular-nums" }}>
            {value}
          </Typography>
        </Grid>
      </Fragment>
    ))}
  </Grid>
);
