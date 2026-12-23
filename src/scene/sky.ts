/* Where the sun, the moon and the bright stars are over Providence at a given
   moment. Low-precision formulas (good to well under a degree for the sun and
   about a degree for the moon), which is finer than one pixel of the scene. */

export const PROVIDENCE = { lat: 41.83, lon: -71.41, tz: "America/New_York" };

const R = Math.PI / 180;
const sin = (d: number) => Math.sin(d * R);
const cos = (d: number) => Math.cos(d * R);
const norm = (d: number) => ((d % 360) + 360) % 360;

const daysJ2000 = (ms: number) => ms / 86400000 + 2440587.5 - 2451545;

export type AltAz = { alt: number; az: number };

/** RA/dec in degrees to altitude and azimuth (from north, clockwise). */
export function altAz(ra: number, dec: number, ms: number): AltAz {
  const d = daysJ2000(ms);
  const lst = norm(280.46061837 + 360.98564736629 * d + PROVIDENCE.lon);
  const h = lst - ra;
  const { lat } = PROVIDENCE;
  const alt = Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(h)) / R;
  const az = norm(Math.atan2(-cos(dec) * sin(h), sin(dec) * cos(lat) - cos(dec) * cos(h) * sin(lat)) / R);
  return { alt, az };
}

function eclToEq(lon: number, lat: number): [number, number] {
  const e = 23.439;
  const ra = norm(Math.atan2(sin(lon) * cos(e) - Math.tan(lat * R) * sin(e), cos(lon)) / R);
  const dec = Math.asin(sin(lat) * cos(e) + cos(lat) * sin(e) * sin(lon)) / R;
  return [ra, dec];
}

function sunLon(ms: number) {
  const d = daysJ2000(ms);
  const g = 357.529 + 0.98560028 * d;
  return norm(280.459 + 0.98564736 * d + 1.915 * sin(g) + 0.02 * sin(2 * g));
}

export function sun(ms: number): AltAz {
  const [ra, dec] = eclToEq(sunLon(ms), 0);
  return altAz(ra, dec, ms);
}

/** Moon position, plus how lit it is (0 new, 1 full) and whether it is waxing. */
export function moon(ms: number): AltAz & { lit: number; waxing: boolean } {
  const d = daysJ2000(ms);
  const L = 218.316 + 13.176396 * d;
  const M = 134.963 + 13.064993 * d;
  const F = 93.272 + 13.22935 * d;
  const D = 297.85 + 12.190749 * d;
  const Ms = 357.529 + 0.98560028 * d;
  const lon =
    L + 6.289 * sin(M) + 1.274 * sin(2 * D - M) + 0.658 * sin(2 * D) + 0.214 * sin(2 * M) - 0.186 * sin(Ms) - 0.114 * sin(2 * F);
  const lat = 5.128 * sin(F) + 0.281 * sin(M + F) + 0.278 * sin(M - F);
  const [ra, dec] = eclToEq(lon, lat);
  const elong = norm(lon - sunLon(ms));
  return { ...altAz(ra, dec, ms), lit: (1 - cos(elong)) / 2, waxing: elong < 180 };
}

export const phaseName = (m: { lit: number; waxing: boolean }) =>
  m.lit < 0.03 ? "new moon"
  : m.lit > 0.97 ? "full moon"
  : Math.abs(m.lit - 0.5) < 0.06 ? (m.waxing ? "first quarter moon" : "last quarter moon")
  : `${m.waxing ? "waxing" : "waning"} ${m.lit < 0.5 ? "crescent" : "gibbous"} moon`;

/* Bright stars: [RA degrees, declination degrees, magnitude]. */
export const STARS: Record<string, [number, number, number]> = {
  Betelgeuse: [88.8, 7.4, 0.5], Rigel: [78.6, -8.2, 0.1], Bellatrix: [81.3, 6.3, 1.6], Saiph: [86.9, -9.7, 2.1],
  Mintaka: [83.0, -0.3, 2.2], Alnilam: [84.1, -1.2, 1.7], Alnitak: [85.2, -1.9, 1.8],
  Aldebaran: [68.98, 16.5, 0.9], Elnath: [81.6, 28.6, 1.7], Ain: [67.2, 19.2, 3.5], ZetaTau: [84.4, 21.1, 3], Alcyone: [56.9, 24.1, 2.9],
  Capella: [79.2, 46.0, 0.1], Menkalinan: [89.9, 44.9, 1.9], ThetaAur: [89.9, 37.2, 2.6], IotaAur: [74.2, 33.2, 2.7],
  Castor: [113.6, 31.9, 1.6], Pollux: [116.3, 28.0, 1.1], Alhena: [99.4, 16.4, 1.9], Mebsuta: [101, 25.1, 3], Wasat: [110, 22, 3.5],
  Sirius: [101.3, -16.7, -1.5], Mirzam: [95.7, -18, 2], Wezen: [107.1, -26.4, 1.8], Adhara: [104.7, -29, 1.5], Procyon: [114.8, 5.2, 0.4], Gomeisa: [111.8, 8.3, 2.9],
  Regulus: [152.1, 12.0, 1.4], Algieba: [155, 19.8, 2.1], Zosma: [168.5, 20.5, 2.6], Denebola: [177.3, 14.6, 2.1], Chertan: [168.6, 15.4, 3.3],
  Dubhe: [165.9, 61.8, 1.8], Merak: [165.5, 56.4, 2.4], Phecda: [178.5, 53.7, 2.4], Megrez: [183.9, 57, 3.3], Alioth: [193.5, 56, 1.8], Mizar: [201, 54.9, 2.2], Alkaid: [206.9, 49.3, 1.9],
  Polaris: [37.95, 89.3, 2], Kochab: [222.7, 74.2, 2.1],
  Schedar: [10.1, 56.5, 2.2], Caph: [2.3, 59.1, 2.3], GammaCas: [14.2, 60.7, 2.2], Ruchbah: [21.5, 60.2, 2.7], Segin: [28.6, 63.7, 3.4],
  Mirfak: [51.1, 49.9, 1.8], Algol: [47, 41, 2.1],
  Arcturus: [213.9, 19.2, 0], Izar: [221.2, 27.1, 2.4], Muphrid: [208.7, 18.4, 2.7], Spica: [201.3, -11.2, 1],
  Vega: [279.2, 38.8, 0], Sheliak: [282.5, 33.4, 3.5], Sulafat: [284.7, 32.7, 3.2],
  Deneb: [310.4, 45.3, 1.3], Sadr: [305.6, 40.3, 2.2], Albireo: [292.7, 28, 3.1], GienahCyg: [311.6, 34, 2.5], Fawaris: [296.2, 45.1, 2.9],
  Altair: [297.7, 8.9, 0.8], Tarazed: [296.6, 10.6, 2.7], Alshain: [298.8, 6.4, 3.7],
  Antares: [247.4, -26.4, 1], Dschubba: [240.1, -22.6, 2.3], Shaula: [263.4, -37.1, 1.6],
  Markab: [346.2, 15.2, 2.5], Scheat: [345.9, 28.1, 2.4], Algenib: [3.3, 15.2, 2.8], Alpheratz: [2.1, 29.1, 2.1], Mirach: [17.4, 35.6, 2.1], Almach: [31, 42.3, 2.1], Enif: [326, 9.9, 2.4],
  Hamal: [31.8, 23.5, 2], Diphda: [10.9, -18, 2], Fomalhaut: [344.4, -29.6, 1.2],
};

export const FIGURES: { name: string; lines: [string, string][] }[] = [
  { name: "Orion", lines: [["Betelgeuse", "Bellatrix"], ["Betelgeuse", "Alnitak"], ["Bellatrix", "Mintaka"], ["Mintaka", "Alnilam"], ["Alnilam", "Alnitak"], ["Alnitak", "Saiph"], ["Mintaka", "Rigel"], ["Rigel", "Saiph"]] },
  { name: "Taurus", lines: [["Aldebaran", "Ain"], ["Ain", "Elnath"], ["Aldebaran", "ZetaTau"]] },
  { name: "Auriga", lines: [["Capella", "Menkalinan"], ["Menkalinan", "ThetaAur"], ["ThetaAur", "Elnath"], ["Elnath", "IotaAur"], ["IotaAur", "Capella"]] },
  { name: "Gemini", lines: [["Castor", "Pollux"], ["Pollux", "Wasat"], ["Wasat", "Alhena"], ["Castor", "Mebsuta"]] },
  { name: "Canis Major", lines: [["Sirius", "Mirzam"], ["Sirius", "Wezen"], ["Wezen", "Adhara"]] },
  { name: "Leo", lines: [["Regulus", "Algieba"], ["Algieba", "Zosma"], ["Zosma", "Denebola"], ["Denebola", "Chertan"], ["Chertan", "Regulus"]] },
  { name: "Big Dipper", lines: [["Dubhe", "Merak"], ["Merak", "Phecda"], ["Phecda", "Megrez"], ["Megrez", "Dubhe"], ["Megrez", "Alioth"], ["Alioth", "Mizar"], ["Mizar", "Alkaid"]] },
  { name: "Cassiopeia", lines: [["Caph", "Schedar"], ["Schedar", "GammaCas"], ["GammaCas", "Ruchbah"], ["Ruchbah", "Segin"]] },
  { name: "Boötes", lines: [["Arcturus", "Izar"], ["Arcturus", "Muphrid"]] },
  { name: "Lyra", lines: [["Vega", "Sheliak"], ["Sheliak", "Sulafat"], ["Sulafat", "Vega"]] },
  { name: "Cygnus", lines: [["Deneb", "Sadr"], ["Sadr", "Albireo"], ["Sadr", "GienahCyg"], ["Sadr", "Fawaris"]] },
  { name: "Aquila", lines: [["Tarazed", "Altair"], ["Altair", "Alshain"]] },
  { name: "Scorpius", lines: [["Antares", "Dschubba"], ["Antares", "Shaula"]] },
  { name: "Pegasus", lines: [["Markab", "Scheat"], ["Scheat", "Alpheratz"], ["Alpheratz", "Algenib"], ["Algenib", "Markab"], ["Markab", "Enif"]] },
  { name: "Andromeda", lines: [["Alpheratz", "Mirach"], ["Mirach", "Almach"]] },
];

/** The page is light while the sun is above this altitude (degrees). */
export const LIGHT_ABOVE = -2;
export const isLight = (ms: number) => sun(ms).alt > LIGHT_ABOVE;

/** Minutes since midnight in Providence. */
export function minutesInProvidence(ms: number): number {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: PROVIDENCE.tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(ms);
  const v = (t: string) => Number(p.find((x) => x.type === t)!.value);
  return v("hour") * 60 + v("minute");
}

export function monthInProvidence(ms: number): number {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: PROVIDENCE.tz, month: "numeric" }).format(ms));
}
