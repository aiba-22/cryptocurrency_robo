import { useId } from "react";
import styles from "./Quail.module.css";

// work: 出稼ぎ中 / sleep: 居眠り / watch: 見張り / guide: 案内
export type QuailMood = "work" | "sleep" | "watch" | "guide";

const INK = "#3B302B";
const WHITE = "#FFFDF8";
const COIN = "#F5BE3B";

const BODY =
  "M16 134 C18 100 46 62 90 54 C108 51 118 50 125 42 C131 34 140 30 149 31 C164 32 173 45 170 60 C169 67 170 74 172 84 C177 112 168 134 148 146 C126 158 78 160 50 150 C36 146 22 144 16 134 Z";

type Variety = {
  base: string;
  leg: string;
  beak: string;
  cheek: string;
};

// 役ごとに、違う色のヒメウズラが登場する
const VARIETIES: Record<QuailMood, Variety> = {
  work: {
    base: "#77767E",
    leg: "#F08A24",
    beak: "#55555C",
    cheek: "#E58F7B",
  },
  sleep: {
    base: "#CFA263",
    leg: "#C79A55",
    beak: "#6B5A48",
    cheek: "#E8896B",
  },
  watch: {
    base: "#DADAD8",
    leg: "#D0A35F",
    beak: "#5B5753",
    cheek: "#F0AFA2",
  },
  guide: {
    base: "#A08D78",
    leg: "#C79A55",
    beak: "#5F564E",
    cheek: "#E8A08C",
  },
};

type QuailProps = { mood: QuailMood; size?: number };

// 装飾なので読み上げの対象にしない。意味は隣の文章で伝える
export const Quail = ({ mood, size = 160 }: QuailProps) => {
  const clipId = useId();
  const color = VARIETIES[mood];
  const isSleeping = mood === "sleep";

  return (
    <svg
      aria-hidden="true"
      className={`${styles.quail} ${styles[mood]}`}
      width={size}
      height={size * 0.9}
      viewBox="0 0 200 180"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <clipPath id={clipId}>
        <path d={BODY} />
      </clipPath>
      <ellipse cx="100" cy="171" rx="62" ry="5" fill={INK} opacity="0.12" />
      {!isSleeping && <Legs color={color.leg} />}
      <g className={styles.body}>
        {mood === "work" && (
          <g className={styles.ahoge}>
            <path
              transform="translate(24 8) scale(0.85)"
              d="M130 30 C128 18 133 9 143 6 C139 13 140 21 142 29 Z M126 31 C121 24 121 17 125 12 C126 19 129 25 134 30 Z"
              fill="#8A6A55"
              stroke={INK}
              strokeWidth="2.5"
            />
          </g>
        )}
        <path d={BODY} fill={color.base} />
        <g clipPath={`url(#${clipId})`}>
          <Markings mood={mood} />
        </g>
        <path d={BODY} stroke={INK} strokeWidth="3" />
        <path
          d="M170 51 C175 52 179 55 180 59 C176 62 172 63 169 63 Z"
          fill={color.beak}
          stroke={INK}
          strokeWidth="2.5"
        />
        <ellipse
          cx="147"
          cy="64"
          rx="6"
          ry="4"
          fill={color.cheek}
          opacity="0.75"
        />
        {isSleeping ? (
          <path
            d="M149 51 C152 55 157 55 160 51"
            stroke={INK}
            strokeWidth="4"
          />
        ) : (
          <>
            <circle cx="156" cy="51" r="5.4" fill={INK} />
            <circle cx="158" cy="49" r="1.9" fill="#fff" />
          </>
        )}
        {mood === "work" && <Bundle />}
      </g>
      {isSleeping && (
        <>
          <Straw />
          <g transform="translate(118 118) scale(0.5)">
            <ChickBody />
          </g>
          <g transform="translate(70 118) scale(-0.5 0.5)">
            <ChickBody />
          </g>
          <g fill={INK} fontWeight="700" className={styles.zzz}>
            <text x="172" y="36" fontSize="18">
              z
            </text>
            <text x="184" y="20" fontSize="13">
              z
            </text>
          </g>
        </>
      )}
    </svg>
  );
};

const Markings = ({ mood }: { mood: QuailMood }) => {
  switch (mood) {
    case "work":
      return (
        <>
          {/* 赤茶のお腹と、わきの白い羽 */}
          <path d="M20 122 C60 136 120 134 184 108 V170 H20 Z" fill="#A94E30" />
          <path
            d="M104 134 C122 128 142 128 156 120 C152 140 128 150 108 146 Z"
            fill={WHITE}
          />
          {/* 腰の淡い羽 */}
          <path d="M18 104 C36 104 44 118 42 136 L18 140 Z" fill="#D3C2AF" />
          {/* 頭から背中の茶色 */}
          <path
            d="M10 124 C20 66 74 44 112 48 C124 24 150 20 174 44 C156 41 143 49 135 64 C122 84 58 80 10 124 Z"
            fill="#7D5D4A"
          />
          {/* 白っぽい顔の細かい模様 */}
          <path
            d="M129 45 l2 2 M135 40 l2 2 M142 37 l2 2 M150 36 l2 2 M132 52 l2 2 M139 46 l2 2 M158 39 l2 2"
            stroke="#E6D8CA"
            strokeWidth="3"
          />
          {/* 白いのど */}
          <path
            d="M176 67 C164 67 156 71 150 77 C156 85 168 90 180 86 Z"
            fill={WHITE}
          />
        </>
      );
    case "sleep":
      return (
        <>
          <path
            d="M130 40 C140 28 170 30 174 54 C174 72 156 80 142 74 C128 68 122 52 130 40 Z"
            fill="#DDB67C"
          />
        </>
      );
    case "watch":
      return (
        <>
          <path
            d="M174 66 C162 70 148 80 138 98 C124 126 90 144 40 142 L60 170 H180 Z"
            fill="#EFEFED"
          />
          <path
            d="M130 43 l3 3 M137 37 l3 3 M146 35 l3 3 M112 68 l4 4 M94 66 l4 4 M76 69 l4 4"
            stroke="#BDBDBB"
            strokeWidth="3"
          />
        </>
      );
    case "guide":
      return (
        <>
          {/* 白い首まわりとお腹、茶色い胸の帯 */}
          <path
            d="M178 68 C160 81 140 83 120 74 C112 108 98 134 30 138 L50 170 H184 Z"
            fill={WHITE}
          />
          <path
            d="M180 88 C160 98 140 99 121 92 C120 108 114 120 106 128 C132 136 160 130 180 114 Z"
            fill="#A08D78"
          />
        </>
      );
  }
};

const Legs = ({ color }: { color: string }) => (
  <g stroke={color} strokeWidth="5">
    <path className={styles.legBack} d="M86 150 V169 M86 169 h11 M86 169 h-5" />
    <path
      className={styles.legFront}
      d="M116 150 V169 M116 169 h11 M116 169 h-5"
    />
  </g>
);

const Straw = () => (
  <path
    d="M20 160 C60 176 140 176 180 158 M28 152 l-14 12 M50 167 l-18 6 M170 150 l16 12 M148 167 l22 5"
    stroke="#E0BC6C"
    strokeWidth="6"
  />
);

const ChickBody = () => (
  <>
    <path
      d="M14 66 C10 48 24 40 38 40 C40 22 56 14 70 20 C84 26 86 42 78 52 C82 72 68 84 46 84 C28 84 16 78 14 66 Z"
      fill="#F8E48F"
      stroke={INK}
      strokeWidth="4"
    />
    <circle cx="66" cy="36" r="5" fill={INK} />
    <path d="M82 38 L92 43 L81 47 Z" fill="#8A7460" />
  </>
);

export const Chick = ({ size = 48 }: { size?: number }) => (
  <svg
    aria-hidden="true"
    className={`${styles.quail} ${styles.work}`}
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <g stroke="#D99A4A" strokeWidth="5">
      <path className={styles.legBack} d="M38 80 V94 h8" />
      <path className={styles.legFront} d="M54 80 V94 h8" />
    </g>
    <g className={styles.body}>
      <ChickBody />
    </g>
  </svg>
);

const Coin = ({ cx, cy }: { cx: number; cy: number }) => (
  <>
    <circle cx={cx} cy={cy} r="11" fill={COIN} stroke={INK} strokeWidth="2.5" />
    <path
      d={`M${cx - 4} ${cy - 5} l4 5 l4 -5 M${cx} ${cy} v6 M${cx - 4} ${cy + 1} h8`}
      stroke={INK}
      strokeWidth="2"
    />
  </>
);

// 稼ぎを包んだ風呂敷
const Bundle = () => (
  <g>
    <path d="M70 66 C90 82 116 100 136 100" stroke={INK} strokeWidth="11" />
    <path d="M70 66 C90 82 116 100 136 100" stroke="#3F7D62" strokeWidth="7" />
    <Coin cx={42} cy={38} />
    <Coin cx={62} cy={31} />
    <path
      d="M20 66 C18 48 34 45 52 47 C72 45 88 49 86 67 C84 85 71 91 53 91 C35 91 22 84 20 66 Z"
      fill="#4F9A7A"
      stroke={INK}
      strokeWidth="2.5"
    />
    <path
      d="M46 49 C40 38 30 40 28 46 M58 49 C64 38 76 38 78 46"
      stroke="#3F7D62"
      strokeWidth="7"
    />
    <g fill="#FFF3DA">
      <circle cx="37" cy="65" r="3.5" />
      <circle cx="54" cy="61" r="3.5" />
      <circle cx="71" cy="66" r="3.5" />
      <circle cx="46" cy="78" r="3.5" />
      <circle cx="63" cy="79" r="3.5" />
    </g>
  </g>
);
