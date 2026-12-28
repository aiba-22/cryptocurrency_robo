"use client";

import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  clearCandlePosition,
  disableTradingMethod,
  saveCandleOrder,
} from "@/app/automaticTrading/actions";
import type { Rates } from "@/server/data/rates";
import {
  CANDLE_INTERVALS,
  IS_ENABLED,
  type CandleInterval,
  type IsEnabled,
} from "../../../feature/automaticTrading/constants";
import {
  CRYPTOCURRENCY,
  CRYPTOCURRENCY_LIST,
} from "../../../feature/constants";
import { callAction } from "../../callAction";
import { Rate } from "../../Rate";
import { Snackbar } from "../../SnackBar";
import ToggleOrderSwitch from "../ToggleOrderSwitch";
import { TradingMethodStatus, useTradingMethod } from "../TradingMethod";
import { CandleStatus } from "./CandleStatus";

type CandleOrderSetting = {
  symbol: string;
  candleInterval: CandleInterval;
  budget: number;
  isEnabled: IsEnabled;
};

export type SavedCandleOrder = {
  setting: CandleOrderSetting;
  positionSize: number;
  isPending: boolean;
};

type CandleTradingFormProps = {
  order?: SavedCandleOrder;
  rates: Promise<Rates | null>;
};

export const CandleTradingForm = ({ order, rates }: CandleTradingFormProps) => {
  const { t, i18n } = useTranslation("translation", {
    keyPrefix: "candleTrading",
  });
  const [snackBarMessage, setSnackBarMessage] = useState("");

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CandleOrderSetting>({
    defaultValues: {
      symbol: CRYPTOCURRENCY.BTC,
      candleInterval: "1day",
      budget: undefined,
      isEnabled: IS_ENABLED.FALSE,
    },
    // バッチが停止した注文を古い表示のまま再び有効にしないよう、常にDBの値に合わせる
    values: order?.setting,
  });

  const showResult = (key: string, status: string) =>
    setSnackBarMessage(
      t(`${key}.${status}`, { defaultValue: t("systemError") })
    );

  const [isEnabled, symbol, candleInterval, budget] = watch([
    "isEnabled",
    "symbol",
    "candleInterval",
    "budget",
  ]);
  const isOn = isEnabled === IS_ENABLED.TRUE;
  const isSavedOn = order?.setting.isEnabled === IS_ENABLED.TRUE;
  const select = useTradingMethod("candle", {
    turnOff: () => setValue("isEnabled", IS_ENABLED.FALSE),
    restore: () => reset(),
  });

  const onSubmit = async (form: CandleOrderSetting) => {
    if (isOn)
      return showResult("save", await callAction(() => saveCandleOrder(form)));
    const status = await callAction(() => disableTradingMethod("candle"));
    setSnackBarMessage(
      status === "success"
        ? i18n.t("automaticTrading.disabled")
        : t("systemError")
    );
  };

  const handleClear = async () => {
    if (!window.confirm(t("form.clearConfirm"))) return;
    showResult("clear", await callAction(clearCandlePosition));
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
        <Controller
          name="isEnabled"
          control={control}
          render={({ field }) => (
            <ToggleOrderSwitch
              field={{
                value: field.value,
                onChange: (value) => {
                  field.onChange(value);
                  select(value === IS_ENABLED.TRUE);
                },
              }}
              label={t("form.enableSwitchLabel")}
            />
          )}
        />
        {isOn && (
          <Stack spacing={2} mt={2}>
            <Controller
              name="symbol"
              control={control}
              render={({ field }) => (
                <TextField {...field} select label={t("form.symbolLabel")}>
                  {CRYPTOCURRENCY_LIST.map((symbol) => (
                    <MenuItem key={symbol} value={symbol}>
                      {symbol}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
            <Controller
              name="candleInterval"
              control={control}
              render={({ field }) => (
                <TextField {...field} select label={t("form.intervalLabel")}>
                  {CANDLE_INTERVALS.map((interval) => (
                    <MenuItem key={interval} value={interval}>
                      {t(`interval.${interval}`)}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
            <Controller
              name="budget"
              control={control}
              rules={{
                required: t("validation.required"),
                validate: (value) =>
                  (Number.isInteger(value) && value > 0) ||
                  t("validation.budget"),
              }}
              render={({ field }) => (
                <TextField
                  {...field}
                  value={field.value ?? ""}
                  onChange={(e) =>
                    field.onChange(
                      e.target.value === "" ? undefined : Number(e.target.value)
                    )
                  }
                  type="number"
                  label={t("form.budgetLabel")}
                  error={!!errors.budget}
                  helperText={errors.budget?.message}
                />
              )}
            />
          </Stack>
        )}
        {(isOn || isSavedOn) && (
          <Box mt={2} display="flex" justifyContent="flex-end">
            <Button type="submit" variant="contained" disabled={isSubmitting}>
              {t("form.saveButton")}
            </Button>
          </Box>
        )}
      </form>

      {snackBarMessage && <Snackbar message={snackBarMessage} />}

      {isOn && (
        <CandleStatus
          order={order}
          symbol={symbol}
          candleInterval={candleInterval}
          budget={budget}
          onClear={handleClear}
        />
      )}
      {order && !isOn && order.positionSize > 0 && (
        <Alert severity="info" sx={{ mt: 2 }}>
          {t("status.heldWhileOff", {
            size: order.positionSize,
            symbol: order.setting.symbol,
          })}
        </Alert>
      )}
      {isOn && <Rate symbol={symbol} rates={rates} />}
    </>
  );
};
