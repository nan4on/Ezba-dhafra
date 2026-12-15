// Open-Meteo (free, no API key) for Liwa, Al Dhafra Region, UAE.
export const REGION = { lat: 23.1300, lon: 53.7700, name: "Liwa, Al Dhafra", nameAr: "ليوا، الظفرة" };

const ENDPOINT =
  "https://api.open-meteo.com/v1/forecast" +
  `?latitude=${REGION.lat}&longitude=${REGION.lon}` +
  "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code" +
  "&daily=sunrise,sunset&forecast_days=1" +
  "&wind_speed_unit=kmh&timezone=auto";

export async function fetchWeather() {
  const res = await fetch(ENDPOINT);
  if (!res.ok) throw new Error(`Weather request failed (${res.status})`);
  const data = await res.json();
  const c = data.current || {};
  const d = data.daily || {};
  return {
    temp: Math.round(c.temperature_2m),
    humidity: Math.round(c.relative_humidity_2m),
    wind: Math.round(c.wind_speed_10m),
    code: c.weather_code,
    time: c.time,
    sunrise: (d.sunrise && d.sunrise[0]) || null, // local ISO e.g. "2026-06-27T05:35"
    sunset: (d.sunset && d.sunset[0]) || null,
  };
}

// Decide theme from sunrise/sunset (local ISO strings). Returns "dark"|"light"|null.
export function themeForNow(weather, now = new Date()) {
  if (!weather || !weather.sunrise || !weather.sunset) return null;
  const sr = new Date(weather.sunrise).getTime();
  const ss = new Date(weather.sunset).getTime();
  const t = now.getTime();
  if (isNaN(sr) || isNaN(ss)) return null;
  // After sunset OR before sunrise → dark; between → light.
  return t >= ss || t < sr ? "dark" : "light";
}

// WMO weather codes -> English label, simple glyph key, Arabic label.
export function describeCode(code) {
  const map = {
    0: ["Clear sky", "sun", "سماء صافية"],
    1: ["Mainly clear", "sun", "صافٍ غالباً"],
    2: ["Partly cloudy", "cloud-sun", "غائم جزئياً"],
    3: ["Overcast", "cloud", "غائم"],
    45: ["Fog", "fog", "ضباب"],
    48: ["Rime fog", "fog", "ضباب متجمد"],
    51: ["Light drizzle", "rain", "رذاذ خفيف"],
    53: ["Drizzle", "rain", "رذاذ"],
    55: ["Dense drizzle", "rain", "رذاذ كثيف"],
    61: ["Light rain", "rain", "مطر خفيف"],
    63: ["Rain", "rain", "مطر"],
    65: ["Heavy rain", "rain", "مطر غزير"],
    71: ["Light snow", "snow", "ثلج خفيف"],
    80: ["Rain showers", "rain", "زخات مطر"],
    81: ["Rain showers", "rain", "زخات مطر"],
    82: ["Violent showers", "rain", "زخات غزيرة"],
    95: ["Thunderstorm", "storm", "عاصفة رعدية"],
    96: ["Thunderstorm + hail", "storm", "عاصفة رعدية وبَرَد"],
    99: ["Thunderstorm + hail", "storm", "عاصفة رعدية وبَرَد"],
  };
  return map[code] || ["—", "sun", "—"];
}

// Context-aware advisory derived from live weather + the active farm type.
// farmType: "camel" | "palm" | null (home)
export function getAdvisory(w, farmType) {
  if (!w) return null;
  if (w.temp >= 45)
    return {
      tone: "danger",
      title: "Extreme heat warning", titleAr: "تحذير من حر شديد",
      text: "Avoid midday outdoor work. Camels need full shade and doubled water; pause palm pollination handling.",
      textAr: "تجنب العمل في الخارج وقت الظهيرة. تحتاج الإبل إلى ظل كامل وضعف كمية الماء، وأوقف أعمال تلقيح النخيل.",
    };
  if (w.temp >= 42)
    return {
      tone: "danger",
      title: "High heat alert", titleAr: "تنبيه حرارة عالية",
      text:
        farmType === "palm"
          ? "Irrigate at dawn/dusk only and check for frond scorch on young palms."
          : "Ensure camels have shade and extra water; check calves and elders first.",
      textAr:
        farmType === "palm"
          ? "اسقِ عند الفجر أو الغروب فقط وتفقد احتراق السعف في النخيل الصغير."
          : "وفّر للإبل الظل وماءً إضافياً، وابدأ بالصغار والكبار في السن.",
    };
  if (w.humidity >= 80)
    return {
      tone: "warn",
      title: "High humidity", titleAr: "رطوبة عالية",
      text:
        farmType === "palm"
          ? "Watch for fungal risk on palms — inspect crowns and reduce overhead watering."
          : "Humid conditions — monitor herd for heat stress and skin issues.",
      textAr:
        farmType === "palm"
          ? "انتبه لخطر الفطريات على النخيل، وافحص القمم وقلل الري العلوي."
          : "أجواء رطبة، راقب القطيع تحسباً للإجهاد الحراري ومشاكل الجلد.",
    };
  if (w.wind >= 40)
    return {
      tone: "warn",
      title: "Strong winds / dust", titleAr: "رياح قوية / غبار",
      text: "Secure shade structures and feed troughs; delay spraying and pollination today.",
      textAr: "ثبّت المظلات والمعالف، وأجّل الرش والتلقيح اليوم.",
    };
  if ([61, 63, 65, 80, 81, 82, 95, 96, 99].includes(w.code))
    return {
      tone: "info",
      title: "Rain expected", titleAr: "أمطار متوقعة",
      text: "Pause irrigation to save water and check drainage around tree bases.",
      textAr: "أوقف الري لتوفير الماء وتفقد التصريف حول قواعد الأشجار.",
    };
  if (w.temp <= 12)
    return {
      tone: "info",
      title: "Cool night ahead", titleAr: "ليلة باردة",
      text: "Provide windbreaks for young camels; cold stress slows palm growth.",
      textAr: "وفّر مصدات رياح لصغار الإبل، فالبرد يبطئ نمو النخيل.",
    };
  return {
    tone: "ok",
    title: "Good conditions", titleAr: "ظروف جيدة",
    text: "Weather is favourable for routine farm work and inspections today.",
      textAr: "الطقس مناسب لأعمال المزرعة والفحوصات اليوم.",
  };
}
