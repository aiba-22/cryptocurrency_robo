import { Fragment, Suspense, use } from "react";
import { Box, Grid, Typography } from "@mui/material";
import type { Rates } from "@/server/data/rates";
import { Loading } from "./Loading";

type RateProps = { symbol: string; rates: Promise<Rates | null> };

export const Rate = ({ symbol, rates }: RateProps) => (
  <Box sx={{ mt: 4, pt: 3, borderTop: "2px dashed", borderColor: "divider" }}>
    <Typography variant="h6" component="h3" gutterBottom>
      いまの相場（{symbol}）
    </Typography>
    <Suspense fallback={<Loading />}>
      <RateTable symbol={symbol} rates={rates} />
    </Suspense>
  </Box>
);

const RateTable = ({ symbol, rates }: RateProps) => {
  const rate = use(rates)?.[symbol];
  if (!rate) {
    return (
      <Typography color="textSecondary">
        データが取得できませんでした。
      </Typography>
    );
  }

  const rows = [
    { label: "最終価格", value: rate.last },
    { label: "買い価格", value: rate.bid },
    { label: "売り価格", value: rate.ask },
    { label: "高値", value: rate.high },
    { label: "安値", value: rate.low },
    { label: "取引量", value: rate.volume },
  ];

  return (
    <Grid container component="dl" rowSpacing={1} sx={{ m: 0 }}>
      {rows.map(({ label, value }) => (
        <Fragment key={label}>
          <Grid item xs={5} component="dt">
            <Typography color="textSecondary">{label}</Typography>
          </Grid>
          <Grid item xs={7} component="dd" sx={{ m: 0, textAlign: "right" }}>
            <Typography sx={{ fontVariantNumeric: "tabular-nums" }}>
              {Number(value).toLocaleString("ja-JP", {
                maximumFractionDigits: 8,
              })}
            </Typography>
          </Grid>
        </Fragment>
      ))}
    </Grid>
  );
};
