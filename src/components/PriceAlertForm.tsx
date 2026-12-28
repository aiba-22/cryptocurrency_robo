"use client";

import { useState } from "react";
import {
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  Box,
  Button,
} from "@mui/material";
import { useForm, Controller } from "react-hook-form";

import { useTranslation } from "react-i18next";

import { savePriceAlert } from "@/app/priceAlert/actions";
import type { Rates } from "@/server/data/rates";
import { CRYPTOCURRENCY, CRYPTOCURRENCY_LIST } from "../feature/constants";
import { callAction } from "./callAction";
import { Rate } from "./Rate";
import { Snackbar } from "./SnackBar";

type PriceAlertSettingForm = {
  symbol: string;
  isUpperLimit: boolean;
  price: number;
};

type PriceAlertFormProps = {
  setting?: PriceAlertSettingForm;
  rates: Promise<Rates | null>;
};

export const PriceAlertForm = ({ setting, rates }: PriceAlertFormProps) => {
  const { t } = useTranslation("translation", {
    keyPrefix: "priceAlert",
  });

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PriceAlertSettingForm>({
    defaultValues: {
      symbol: CRYPTOCURRENCY.BTC,
      isUpperLimit: true,
      price: undefined,
    },
    values: setting,
  });
  const [snackBarMessage, setSnackBarMessage] = useState("");

  const symbol = watch("symbol");

  const onSubmit = async (form: PriceAlertSettingForm) => {
    const status = await callAction(() => savePriceAlert(form));
    setSnackBarMessage(t(`save.${status}`, { defaultValue: t("systemError") }));
  };

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)}>
        <FormControl fullWidth margin="normal">
          <Controller
            name="symbol"
            control={control}
            render={({ field }) => (
              <FormControl fullWidth>
                <InputLabel id="symbol-label">
                  {t("form.symbolLabel")}
                </InputLabel>
                <Select
                  {...field}
                  labelId="symbol-label"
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
          {errors.symbol && (
            <Alert severity="error">{errors.symbol.message}</Alert>
          )}
        </FormControl>

        <Controller
          name="price"
          control={control}
          rules={{ required: t("validation.required") }}
          render={({ field }) => (
            <TextField
              {...field}
              value={field.value ?? ""}
              onChange={(e) => {
                const val = e.target.value;
                field.onChange(val === "" ? "" : Number(val));
              }}
              fullWidth
              margin="normal"
              label={t("form.priceLabel")}
              type="number"
              error={!!errors.price}
              helperText={errors.price?.message}
              placeholder={t("form.pricePlaceholder")}
            />
          )}
        />

        <FormControl fullWidth margin="normal">
          <InputLabel id="is-upper-limit-label">
            {t("form.conditionLabel")}
          </InputLabel>
          <Controller
            name="isUpperLimit"
            control={control}
            render={({ field }) => (
              <Select
                labelId="is-upper-limit-label"
                value={field.value ? "true" : "false"}
                label={t("form.conditionLabel")}
                onChange={(e) => field.onChange(e.target.value === "true")}
              >
                <MenuItem value="true">{t("form.conditionUpper")}</MenuItem>
                <MenuItem value="false">{t("form.conditionLower")}</MenuItem>
              </Select>
            )}
          />
        </FormControl>
        <Box display="flex" justifyContent="flex-end" mt={2}>
          <Button
            variant="contained"
            color="primary"
            type="submit"
            disabled={isSubmitting}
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
