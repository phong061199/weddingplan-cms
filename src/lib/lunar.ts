// Vietnamese Lunar Calendar (Ho Ngoc Duc algorithm, UTC+7) & Auspicious Wedding Date Engine

const PI = Math.PI;

export function jdFromDate(dd: number, mm: number, yy: number): number {
  const a = Math.floor((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd =
    dd +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;
  if (jd < 2299161) {
    jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
  }
  return jd;
}

function newMoon(k: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 -= 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 -= 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 += 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 -= 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 -= 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 += 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat =
    T < -11
      ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return Jd1 + C1 - deltat;
}

function sunLongitude(jdn: number): number {
  const T = (jdn - 2451545.0) / 36525;
  const T2 = T * T;
  const dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = L0 + DL;
  L = L * dr;
  L -= PI * 2 * Math.floor(L / (PI * 2));
  return L;
}

function getSunLongitude(dayNumber: number, timeZone = 7): number {
  return Math.floor((sunLongitude(dayNumber - 0.5 - timeZone / 24) / PI) * 6);
}

function getNewMoonDay(k: number, timeZone = 7): number {
  return Math.floor(newMoon(k) + 0.5 + timeZone / 24);
}

function getLunarMonth11(yy: number, timeZone = 7): number {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = Math.floor(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZone);
  const sunLong = getSunLongitude(nm, timeZone);
  if (sunLong >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

function getLeapMonthOffset(a11: number, timeZone = 7): number {
  const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last = 0;
  let i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i++;
    arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

export interface LunarDate {
  day: number;
  month: number;
  year: number;
  leap: boolean;
  jd: number;
}

export function convertSolar2Lunar(dd: number, mm: number, yy: number, timeZone = 7): LunarDate {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = Math.floor((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, timeZone);
  if (monthStart > dayNumber) {
    monthStart = getNewMoonDay(k, timeZone);
  }
  let a11 = getLunarMonth11(yy, timeZone);
  let b11 = a11;
  let lunarYear: number;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, timeZone);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, timeZone);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = Math.floor((monthStart - a11) / 29);
  let lunarLeap = false;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, timeZone);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) lunarLeap = true;
    }
  }
  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
  return { day: lunarDay, month: lunarMonth, year: lunarYear, leap: lunarLeap, jd: dayNumber };
}

export const CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
export const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
export const CHI_SLUGS = ["ty", "suu", "dan", "mao", "thin", "ti", "ngo", "mui", "than", "dau", "tuat", "hoi"];
export const CHI_HOURS = [
  "Tý (23h-1h)",
  "Sửu (1h-3h)",
  "Dần (3h-5h)",
  "Mão (5h-7h)",
  "Thìn (7h-9h)",
  "Tỵ (9h-11h)",
  "Ngọ (11h-13h)",
  "Mùi (13h-15h)",
  "Thân (15h-17h)",
  "Dậu (17h-19h)",
  "Tuất (19h-21h)",
  "Hợi (21h-23h)",
];

const WEEKDAYS = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

// Hoang Dao spirits by lunar month (1..12) starting Chi
const HOANG_DAO_TABLE: Record<number, number[]> = {
  1: [0, 1, 4, 5, 7, 10], // Ty, Suu, Thin, Ty, Mui, Tuat (Thanh Long, Minh Duong, Kim Quy, Kim Duong, Ngoc Duong, Tu Menh)
  7: [0, 1, 4, 5, 7, 10],
  2: [2, 3, 6, 7, 9, 0],
  8: [2, 3, 6, 7, 9, 0],
  3: [4, 5, 8, 9, 11, 2],
  9: [4, 5, 8, 9, 11, 2],
  4: [6, 7, 10, 11, 1, 4],
  10: [6, 7, 10, 11, 1, 4],
  5: [8, 9, 0, 1, 3, 6],
  11: [8, 9, 0, 1, 3, 6],
  6: [10, 11, 2, 3, 5, 8],
  12: [10, 11, 2, 3, 5, 8],
};

const HOANG_DAO_NAMES: Record<number, string[]> = {
  1: ["Thanh Long", "Minh Đường", "Kim Quỹ", "Kim Đường", "Ngọc Đường", "Tư Mệnh"],
  7: ["Thanh Long", "Minh Đường", "Kim Quỹ", "Kim Đường", "Ngọc Đường", "Tư Mệnh"],
  2: ["Thanh Long", "Minh Đường", "Kim Quỹ", "Kim Đường", "Ngọc Đường", "Tư Mệnh"],
  8: ["Thanh Long", "Minh Đường", "Kim Quỹ", "Kim Đường", "Ngọc Đường", "Tư Mệnh"],
  3: ["Thanh Long", "Minh Đường", "Kim Quỹ", "Kim Đường", "Ngọc Đường", "Tư Mệnh"],
  9: ["Thanh Long", "Minh Đường", "Kim Quỹ", "Kim Đường", "Ngọc Đường", "Tư Mệnh"],
  4: ["Thanh Long", "Minh Đường", "Kim Quỹ", "Kim Đường", "Ngọc Đường", "Tư Mệnh"],
  10: ["Thanh Long", "Minh Đường", "Kim Quỹ", "Kim Đường", "Ngọc Đường", "Tư Mệnh"],
  5: ["Thanh Long", "Minh Đường", "Kim Quỹ", "Kim Đường", "Ngọc Đường", "Tư Mệnh"],
  11: ["Thanh Long", "Minh Đường", "Kim Quỹ", "Kim Đường", "Ngọc Đường", "Tư Mệnh"],
  6: ["Thanh Long", "Minh Đường", "Kim Quỹ", "Kim Đường", "Ngọc Đường", "Tư Mệnh"],
  12: ["Thanh Long", "Minh Đường", "Kim Quỹ", "Kim Đường", "Ngọc Đường", "Tư Mệnh"],
};

const TRUC_NAMES = ["Kiến", "Trừ", "Mãn", "Bình", "Định", "Chấp", "Phá", "Nguy", "Thành", "Thu", "Khai", "Bế"];
const GOOD_TRUC = new Set(["Thành", "Khai", "Định", "Mãn", "Bình", "Trừ"]);
const BEST_TRUC = new Set(["Thành", "Khai", "Định"]);
const TAM_NUONG = new Set([3, 7, 13, 18, 22, 27]);
const NGUYET_KY = new Set([5, 14, 23]);

// Gio Hoang Dao based on day Chi index % 6
const GIO_HD_BY_CHI_MOD6: number[][] = [
  [0, 1, 3, 6, 8, 9], // Ty, Ngo
  [2, 3, 5, 8, 10, 11], // Suu, Mui
  [0, 1, 4, 5, 7, 10], // Dan, Than
  [0, 2, 3, 6, 7, 9], // Mao, Dau
  [2, 4, 5, 8, 9, 11], // Thin, Tuat
  [1, 4, 6, 7, 10, 11], // Ty, Hoi
];

// Luc Xung Chi pairs (i vs (i+6)%12)
export function isXungChi(chiA: number, chiB: number): boolean {
  return (chiA + 6) % 12 === chiB;
}

export function getYearCanChi(lunarYear: number): { canIdx: number; chiIdx: number; label: string } {
  const canIdx = (lunarYear + 6) % 10;
  const chiIdx = (lunarYear + 8) % 12;
  return { canIdx, chiIdx, label: `${CAN[canIdx]} ${CHI[chiIdx]}` };
}

export function getDayCanChi(jd: number): { canIdx: number; chiIdx: number; label: string } {
  const canIdx = (jd + 9) % 10;
  const chiIdx = (jd + 1) % 12;
  return { canIdx, chiIdx, label: `${CAN[canIdx]} ${CHI[chiIdx]}` };
}

export function checkKimLau(birthLunarYear: number, weddingLunarYear: number) {
  const tuoiMu = weddingLunarYear - birthLunarYear + 1;
  const rem = tuoiMu % 9;
  const map: Record<number, string> = {
    1: "Kim Lâu Thân (kỵ bản thân)",
    3: "Kim Lâu Thê (kỵ vợ)",
    6: "Kim Lâu Tử (kỵ con)",
    8: "Kim Lâu Súc (kỵ gia đạo)",
  };
  return {
    tuoiMu,
    isKimLau: rem in map,
    type: map[rem] || null,
  };
}

export function checkTamTai(birthChiIdx: number, targetChiIdx: number): boolean {
  // Than-Ty-Thin -> Dan, Mao, Thin
  // Dan-Ngo-Tuat -> Than, Dau, Tuat
  // Hoi-Mao-Mui -> Ty, Ngo, Mui
  // Ty-Dau-Suu -> Hoi, Ty, Suu
  const group = birthChiIdx % 4;
  if (group === 0) return [2, 3, 4].includes(targetChiIdx); // Than(8), Ty(0), Thin(4) -> mod4==0
  if (group === 2) return [8, 9, 10].includes(targetChiIdx); // Dan(2), Ngo(6), Tuat(10) -> mod4==2
  if (group === 3) return [5, 6, 7].includes(targetChiIdx); // Hoi(11), Mao(3), Mui(7) -> mod4==3
  return [11, 0, 1].includes(targetChiIdx); // Ty(5), Dau(9), Suu(1) -> mod4==1
}

export interface AuspiciousDayResult {
  isoDate: string;
  day: number;
  month: number;
  year: number;
  weekday: string;
  isWeekend: boolean;
  lunarDay: number;
  lunarMonth: number;
  lunarYear: number;
  lunarLabel: string;
  dayCanChi: string;
  dayChiIdx: number;
  hoangDaoSpirit: string;
  truc: string;
  isVeryGood: boolean;
  isMonth7Lunar: boolean;
  goodHours: string[];
  xungAges: string[];
}

export function getMonthAuspiciousDays(
  year: number,
  month: number,
  options?: {
    brideChiIdx?: number;
    groomChiIdx?: number;
    weekendOnly?: boolean;
  }
): AuspiciousDayResult[] {
  const daysInMonth = new Date(year, month, 0).getDate();
  const results: AuspiciousDayResult[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, month - 1, d);
    const dow = dt.getDay();
    const isWeekend = dow === 0 || dow === 6;
    if (options?.weekendOnly && !isWeekend) continue;

    const lunar = convertSolar2Lunar(d, month, year);
    if (TAM_NUONG.has(lunar.day) || NGUYET_KY.has(lunar.day)) continue;

    const dc = getDayCanChi(lunar.jd);
    if (options?.brideChiIdx !== undefined && isXungChi(options.brideChiIdx, dc.chiIdx)) continue;
    if (options?.groomChiIdx !== undefined && isXungChi(options.groomChiIdx, dc.chiIdx)) continue;

    const hdList = HOANG_DAO_TABLE[lunar.month] || HOANG_DAO_TABLE[1];
    const hdPos = hdList.indexOf(dc.chiIdx);
    if (hdPos === -1) continue;

    // Truc approximate from lunar month branch (Dan=2 for month 1)
    const monthBranch = (lunar.month + 1) % 12;
    const trucIdx = (dc.chiIdx - monthBranch + 12) % 12;
    const truc = TRUC_NAMES[trucIdx];
    if (!GOOD_TRUC.has(truc)) continue;

    const spirit = (HOANG_DAO_NAMES[lunar.month] || HOANG_DAO_NAMES[1])[hdPos];
    const goodHours = GIO_HD_BY_CHI_MOD6[dc.chiIdx % 6].map((hIdx) => CHI_HOURS[hIdx]);
    const xungChiIdx = (dc.chiIdx + 6) % 12;

    const monthName = lunar.month === 1 ? "Giêng" : lunar.month === 12 ? "Chạp" : String(lunar.month);
    results.push({
      isoDate: `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
      day: d,
      month,
      year,
      weekday: WEEKDAYS[dow],
      isWeekend,
      lunarDay: lunar.day,
      lunarMonth: lunar.month,
      lunarYear: lunar.year,
      lunarLabel: `${lunar.day}/${monthName} âm lịch${lunar.leap ? " (nhuận)" : ""}`,
      dayCanChi: dc.label,
      dayChiIdx: dc.chiIdx,
      hoangDaoSpirit: spirit,
      truc,
      isVeryGood: BEST_TRUC.has(truc),
      isMonth7Lunar: lunar.month === 7,
      goodHours,
      xungAges: [`Tuổi ${CHI[xungChiIdx]}`],
    });
  }
  return results;
}
