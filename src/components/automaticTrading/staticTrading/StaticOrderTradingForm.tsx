"use client";

import {
  Button,
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { useTranslation } from "react-i18next";
import {
  disableTradingMethod,
  saveStaticOrderList,
} from "@/app/automaticTrading/actions";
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
import { TradingMethodStatus, useTradingMethod } from "../TradingMethod";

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
  const { t, i18n } = useTranslation("translation", {
    keyPrefix: "repeatTrading",
  });

  const [snackBarMessage, setSnackBarMessage] = useState("");

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty, isSubmitting },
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

  const isBuyOn = watch("buy.isEnabled") === IS_ENABLED.TRUE;
  const isSellOn = watch("sell.isEnabled") === IS_ENABLED.TRUE;
  const isOn = isBuyOn || isSellOn;
  const isSavedOn = orderList.some(
    ({ isEnabled }) => isEnabled === IS_ENABLED.TRUE
  );
  const symbol = watch("symbol");

  const select = useTradingMethod("static", {
    turnOff: () => {
      setValue("buy.isEnabled", IS_ENABLED.FALSE);
      setValue("sell.isEnabled", IS_ENABLED.FALSE);
    },
    restore: () => reset(),
  });

  const onSubmit = async (form: CryptocurrencyStaticOrderForm) => {
    const status = await callAction(() =>
      isOn
        ? saveStaticOrderList(mapFormToOrderList(form))
        : disableTradingMethod("static")
    );
    setSnackBarMessage(
      !isOn && status === "success"
        ? i18n.t("automaticTrading.disabled")
        : t(`save.${status}`, { defaultValue: t("systemError") })
    );
  };

  return (
    <>
      <Stack spacing={1} alignItems="flex-start" sx={{ mb: 1 }}>
        <TradingMethodStatus
          isOn={isOn}
          isSavedOn={isSavedOn}
          isDirty={isDirty}
        />
        <Typography color="textSecondary">{t("description")}</Typography>
      </Stack>
      <form onSubmit={handleSubmit(onSubmit)}>
        {isOn && (
          <Box mt={2} mb={1}>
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
        )}
        <Stack>
          <Controller
            name="buy.isEnabled"
            control={control}
            render={({ field }) => (
              <ToggleOrderSwitch
                field={{
                  value: field.value,
                  onChange: (value) => {
                    field.onChange(value);
                    select(value === IS_ENABLED.TRUE || isSellOn);
                  },
                }}
                label={t("form.buySwitchLabel")}
              />
            )}
          />
          {isBuyOn && (
            <Box mt={1} mb={2}>
              <OrderForm
                control={control}
                targetPriceField="buy.targetPrice"
                volumeField="buy.volume"
                priceErrorMessage={errors?.buy?.targetPrice?.message}
                volumeErrorMessage={errors?.buy?.volume?.message}
              />
            </Box>
          )}
          <Controller
            name="sell.isEnabled"
            control={control}
            render={({ field }) => (
              <ToggleOrderSwitch
                field={{
                  value: field.value,
                  onChange: (value) => {
                    field.onChange(value);
                    select(value === IS_ENABLED.TRUE || isBuyOn);
                  },
                }}
                label={t("form.sellSwitchLabel")}
              />
            )}
          />
          {isSellOn && (
            <Box mt={1} mb={2}>
              <OrderForm
                control={control}
                targetPriceField="sell.targetPrice"
                volumeField="sell.volume"
                priceErrorMessage={errors?.sell?.targetPrice?.message}
                volumeErrorMessage={errors?.sell?.volume?.message}
              />
            </Box>
          )}
        </Stack>
        {(isOn || isSavedOn) && (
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
        )}
      </form>
      {snackBarMessage && <Snackbar message={snackBarMessage} />}
      {isOn && <Rate symbol={symbol} rates={rates} />}
    </>
  );
};
