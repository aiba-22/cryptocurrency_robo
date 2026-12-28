"use client";

import {
  Box,
  Button,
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
  saveAdjustmentOrder,
} from "@/app/automaticTrading/actions";
import type { Rates } from "@/server/data/rates";

import {
  CRYPTOCURRENCY,
  CRYPTOCURRENCY_LIST,
} from "../../../feature/constants";
import {
  IS_ENABLED,
  type IsEnabled,
} from "../../../feature/automaticTrading/constants";

import { callAction } from "../../callAction";
import { Rate } from "../../Rate";
import { Snackbar } from "../../SnackBar";
import ToggleOrderSwitch from "../ToggleOrderSwitch";
import { TradingMethodStatus, useTradingMethod } from "../TradingMethod";
import { OrderForm } from "./OrderForm";

export type CryptocurrencyAdjustmentOrderForm = {
  symbol: string;
  basePrice: number;
  buyPriceAdjustmentRate: number;
  buyVolumeAdjustmentRate: number;
  sellPriceAdjustmentRate: number;
  sellVolumeAdjustmentRate: number;
  isEnabled: IsEnabled;
};

type AdjustmentTradingFormProps = {
  setting?: CryptocurrencyAdjustmentOrderForm;
  rates: Promise<Rates | null>;
};

export const AdjustmentTradingForm = ({
  setting,
  rates,
}: AdjustmentTradingFormProps) => {
  const { t, i18n } = useTranslation("translation", {
    keyPrefix: "adjustmentTrading",
  });

  const [snackBarMessage, setSnackBarMessage] = useState("");

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CryptocurrencyAdjustmentOrderForm>({
    defaultValues: {
      symbol: CRYPTOCURRENCY.BTC,
      basePrice: undefined,
      buyPriceAdjustmentRate: undefined,
      buyVolumeAdjustmentRate: undefined,
      sellPriceAdjustmentRate: undefined,
      sellVolumeAdjustmentRate: undefined,
      isEnabled: IS_ENABLED.FALSE,
    },
    // バッチが無効化した注文を古い表示のまま再び有効にしないよう、常にDBの値に合わせる
    values: setting,
  });

  const isOn = watch("isEnabled") === IS_ENABLED.TRUE;
  const isSavedOn = setting?.isEnabled === IS_ENABLED.TRUE;
  const symbol = watch("symbol");

  const select = useTradingMethod("adjustment", {
    turnOff: () => setValue("isEnabled", IS_ENABLED.FALSE),
    restore: () => reset(),
  });

  const onSubmit = async (form: CryptocurrencyAdjustmentOrderForm) => {
    const status = await callAction(() =>
      isOn ? saveAdjustmentOrder(form) : disableTradingMethod("adjustment")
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
        <Box mb={2}>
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
        </Box>

        {isOn && (
          <>
            <Box mb={2}>
              <Controller
                name="symbol"
                control={control}
                rules={{ required: t("validation.selectCurrency") }}
                render={({ field }) => (
                  <FormControl fullWidth>
                    <InputLabel id="adjustment-symbol-label">
                      {t("form.symbolLabel")}
                    </InputLabel>
                    <Select
                      {...field}
                      labelId="adjustment-symbol-label"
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

            <OrderForm control={control} errors={errors} />
          </>
        )}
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
