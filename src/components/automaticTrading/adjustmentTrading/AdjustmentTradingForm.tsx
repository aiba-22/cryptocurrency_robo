"use client";

import {
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
} from "@mui/material";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { saveAdjustmentOrder } from "@/app/automaticTrading/actions";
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
  const { t } = useTranslation("translation", {
    keyPrefix: "adjustmentTrading",
  });

  const [snackBarMessage, setSnackBarMessage] = useState("");

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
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

  const isEnabled = watch("isEnabled");
  const symbol = watch("symbol");

  const onSubmit = async (form: CryptocurrencyAdjustmentOrderForm) => {
    const status = await callAction(() => saveAdjustmentOrder(form));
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

        <Box mb={2}>
          <Controller
            name="isEnabled"
            control={control}
            render={({ field }) => (
              <ToggleOrderSwitch
                field={field}
                label={t("form.enableSwitchLabel")}
              />
            )}
          />
        </Box>

        <Box
          mb={2}
          sx={{
            opacity: isEnabled === IS_ENABLED.TRUE ? 1 : 0.5,
            pointerEvents: isEnabled === IS_ENABLED.TRUE ? "auto" : "none",
          }}
        >
          <OrderForm control={control} errors={errors} />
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
