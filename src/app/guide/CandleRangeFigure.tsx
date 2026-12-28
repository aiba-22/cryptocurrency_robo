import { Box } from "@mui/material";

const INK = "#3E2C20";
const BUY = "#3F7D62";
const SELL = "#A94E30";

// 値幅の上から20%と下から20%の位置に、売値と買値の線を引く
const HIGH = 24;
const LOW = 144;
const SELL_LINE = HIGH + (LOW - HIGH) * 0.2;
const BUY_LINE = LOW - (LOW - HIGH) * 0.2;

export const CandleRangeFigure = () => (
  <Box sx={{ my: 2, mx: "auto", maxWidth: 400 }}>
    <svg
      role="img"
      aria-label="最近の値動きの中で、安いところまで下がったら買い、高いところまで上がったら売る"
      viewBox="0 0 320 168"
      width="100%"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect
        x="4"
        y={HIGH}
        width="312"
        height={SELL_LINE - HIGH}
        fill={SELL}
        opacity="0.14"
      />
      <rect
        x="4"
        y={BUY_LINE}
        width="312"
        height={LOW - BUY_LINE}
        fill={BUY}
        opacity="0.16"
      />
      <g strokeWidth="1.5" strokeDasharray="5 5">
        <path d={`M4 ${SELL_LINE} H316`} stroke={SELL} />
        <path d={`M4 ${BUY_LINE} H316`} stroke={BUY} />
      </g>
      <path
        d="M8 78 L30 58 L48 88 L70 72 L92 112 L112 144 L134 116 L154 124 L178 84 L200 94 L226 52 L248 24 L268 46 L290 40 L312 66"
        stroke={INK}
        strokeWidth="2.5"
      />
      <circle cx="96" cy={BUY_LINE} r="6" fill={BUY} />
      <circle cx="229" cy={SELL_LINE} r="6" fill={SELL} />
      <g fontSize="13" fontWeight="700">
        <text x="8" y="16" fill={INK}>
          最近いちばん高い値段
        </text>
        <text x="8" y="162" fill={INK}>
          最近いちばん安い値段
        </text>
        <text x="8" y={SELL_LINE - 7} fill={SELL}>
          ここまで上がったら売る
        </text>
        <text x="172" y={BUY_LINE + 17} fill={BUY}>
          ここまで下がったら買う
        </text>
      </g>
    </svg>
  </Box>
);
