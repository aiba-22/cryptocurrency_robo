"use client";

import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { Chip } from "@mui/material";
import { useTranslation } from "react-i18next";
import type { TradingMethod } from "../../feature/automaticTrading/constants";

type Selection = {
  selected: TradingMethod | null;
  select: (method: TradingMethod | null) => void;
};

const SelectionContext = createContext<Selection>({
  selected: null,
  select: () => {},
});

export const TradingMethodProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [selected, select] = useState<TradingMethod | null>(null);
  return (
    <SelectionContext value={{ selected, select }}>{children}</SelectionContext>
  );
};

// ある方法をオンにしたら、ほかの方法のスイッチを画面上でオフにする。
// そのスイッチを戻したときは、オフにされた側も保存済みの状態に戻す
export const useTradingMethod = (
  method: TradingMethod,
  { turnOff, restore }: { turnOff: () => void; restore: () => void }
) => {
  const { selected, select } = use(SelectionContext);
  const isTurnedOff = useRef(false);

  const handleSelect = useEffectEvent(() => {
    if (selected && selected !== method) {
      isTurnedOff.current = true;
      turnOff();
    } else {
      if (!selected && isTurnedOff.current) restore();
      isTurnedOff.current = false;
    }
  });
  useEffect(() => handleSelect(), [selected]);

  return (isOn: boolean) => select(isOn ? method : null);
};

// スイッチの見た目だけでは保存済みかわからないため、実際の状態を言葉で示す
export const TradingMethodStatus = ({
  isOn,
  isSavedOn,
  isDirty,
}: {
  isOn: boolean;
  isSavedOn: boolean;
  isDirty: boolean;
}) => {
  const { t } = useTranslation("translation", {
    keyPrefix: "automaticTrading.status",
  });
  if (isOn !== isSavedOn)
    return (
      <Chip
        size="small"
        color="warning"
        label={t(isOn ? "willBeOn" : "willBeOff")}
      />
    );
  if (isOn && isDirty)
    return <Chip size="small" color="warning" label={t("unsaved")} />;
  return isOn ? (
    <Chip size="small" color="secondary" label={t("on")} />
  ) : (
    <Chip size="small" variant="outlined" label={t("off")} />
  );
};
