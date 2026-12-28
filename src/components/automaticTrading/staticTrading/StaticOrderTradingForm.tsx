"use client";

import {
  Button,
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
} from "@mui/material";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { useTranslation } from "react-i18next";
import { saveStaticOrderList } from "@/app/automaticTrading/actions";
import type { Rates } from "@/server/data/rates";
import {
  IS_ENABLED,
  type IsEnabled,
} from "../../../feature/automaticTrading/constants";
import {
  mapFormToOrderList,
  mapOrderListToFormValues,
  type StaticOrder,
} from "../../../feature/automaticTrading/orderFormMapper";
import {
  CRYPTOCURRENCY,
  CRYPTOCURRENCY_LIST,
} from "../../../feature/constants";
import { OrderForm } from "./OrderForm";
import { callAction } from "../../callAction";
import { Rate } from "../../Rate";
import { Snackbar } from "../../SnackBar";
import ToggleOrderSwitch from "../ToggleOrderSwitch";

type Conditions = {
  targetPrice?: number;
  volume?: number;
  isEnabled: IsEnabled;
};

export type CryptocurrencyStaticOrderForm = {
  symbol: string;
  buy: Conditions;
  sell: Conditions;
};

type StaticOrderTradingFormProps = {
  orderList: StaticOrder[];
  rates: Promise<Rates | null>;
};

export const StaticOrderTradingForm = ({
  orderList,
  rates,
}: StaticOrderTradingFormProps) => {
  const { t } = useTranslation("translation", {
    keyPrefix: "repeatTrading",
  });

  const [snackBarMessage, setSnackBarMessage] = useState("");

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CryptocurrencyStaticOrderForm>({
    defaultValues: {
      symbol: CRYPTOCURRENCY.BTC,
      buy: {
        targetPrice: undefined,
        volume: undefined,
        isEnabled: IS_ENABLED.FALSE,
      },
      sell: {
        targetPrice: undefined,
        volume: undefined,
        isEnabled: IS_ENABLED.FALSE,
      },
    },
    // バッチが無効化した注文を古い表示のまま再び有効にしないよう、常にDBの値に合わせる
    values: mapOrderListToFormValues(orderList),
  });

  const isBuyEnabled = watch("buy.isEnabled");
  const isSellEnabled = watch("sell.isEnabled");
  const symbol = watch("symbol");

  const onSubmit = async (form: CryptocurrencyStaticOrderForm) => {
    const status = await callAction(() =>
      saveStaticOrderList(mapFormToOrderList(form))
    );
    setSnackBarMessage(t(`save.${status}`, { defaultValue: t("systemError") }));
  };

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Box mb={2}>
          <Controller
            name="symbol"
            control={control}
            rules={{ required: t("validation.selectCurrency") }}
            render={({ field }) => (
              <FormControl fullWidth>
                <InputLabel id="static-symbol-label">
                  {t("form.symbolLabel")}
                </InputLabel>
                <Select
                  {...field}
                  labelId="static-symbol-label"
                  label={t("form.symbolLabel")}
                >
                  {CRYPTOCURRENCY_LIST.map((cryptocurrency) => (
                    <MenuItem key={cryptocurrency} value={cryptocurrency}>
                      {cryptocurrency.toUpperCase()}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          />
        </Box>
        <Box mb={2}>
          <Controller
            name="buy.isEnabled"
            control={control}
            render={({ field }) => (
              <ToggleOrderSwitch
                field={field}
                label={t("form.buySwitchLabel")}
              />
            )}
          />
        </Box>
        <Box
          mb={2}
          sx={{
            opacity: isBuyEnabled === IS_ENABLED.TRUE ? 1 : 0.5,
            pointerEvents: isBuyEnabled === IS_ENABLED.TRUE ? "auto" : "none",
          }}
        >
          <OrderForm
            control={control}
            targetPriceField="buy.targetPrice"
            volumeField="buy.volume"
            priceErrorMessage={errors?.buy?.targetPrice?.message}
            volumeErrorMessage={errors?.buy?.volume?.message}
          />
        </Box>

        <Box mb={2} mt={4}>
          <Controller
            name="sell.isEnabled"
            control={control}
            render={({ field }) => (
              <ToggleOrderSwitch
                field={field}
                label={t("form.sellSwitchLabel")}
              />
            )}
          />
        </Box>
        <Box
          mb={2}
          sx={{
            opacity: isSellEnabled === IS_ENABLED.TRUE ? 1 : 0.5,
            pointerEvents: isSellEnabled === IS_ENABLED.TRUE ? "auto" : "none",
          }}
        >
          <OrderForm
            control={control}
            targetPriceField="sell.targetPrice"
            volumeField="sell.volume"
            priceErrorMessage={errors?.sell?.targetPrice?.message}
            volumeErrorMessage={errors?.sell?.volume?.message}
          />
        </Box>

        <Box mt={4} display="flex" justifyContent="flex-end">
          <Button
            type="submit"
            disabled={isSubmitting}
            variant="contained"
            color="primary"
          >
            {t("form.saveButton")}
          </Button>
        </Box>
      </form>
      {snackBarMessage && <Snackbar message={snackBarMessage} />}
      <Rate symbol={symbol} rates={rates} />
    </>
  );
};
