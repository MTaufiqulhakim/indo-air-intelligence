import type {
  CorridorType,
  DashboardBundle,
  ExecutiveBriefPayload,
  RainIntensity,
  SignatureArchetype,
} from "./types";

export type Locale = "en" | "id";

export interface Messages {
  skipToMain: string;
  brandSubtitle: string;
  statusShort: string;
  statusAriaPrefix: string;
  servingModeAria: string;
  themeLight: string;
  themeDark: string;
  themeFallback: string;
  themeAriaToLight: string;
  themeAriaToDark: string;
  menuOpen: string;
  menuClose: string;
  navAriaPrimary: string;
  navAriaMobile: string;
  nav: {
    ledger: string;
    trapping: string;
    washout: string;
    signatures: string;
    brief: string;
  };
  windowSuffixCities: string;
  windowLabelMobile: string;
  toWord: string;
  corridors: Record<CorridorType, string>;
  archetypes: Record<SignatureArchetype, string>;
  severity: {
    clean: string;
    elevated: string;
    severe: string;
  };
  intensity: Record<RainIntensity, { label: string; range: string }>;
  lead: {
    ctaLedger: string;
    ctaBrief: string;
  };
  map: {
    title: string;
    subtitle: string;
    legendSevere: string;
    filterAll: string;
    filterAria: string;
    emptyTitle: string;
    emptyReset: string;
    equatorLabel: string;
    quickSelectAria: string;
    selectCityPrefix: string;
    focusedCity: string;
    mean180d: string;
    avg24h: string;
    whoDays: string;
    maxStreak: string;
    cleanestWindow: string;
    meanSuffix: string;
  };
  ledger: {
    title: string;
    subtitle: string;
    sortBy: string;
    sortHigh: string;
    sortLow: string;
    sortDirectionAria: string;
    colCity: string;
    colPm180: string;
    colWhoDays: string;
    colMaxStreak: string;
    colNightDay: string;
    colSafeWindow: string;
    colDelta7d: string;
    selectedTag: string;
    sortOptPm180: string;
    sortOptWho: string;
    sortOptStreak: string;
    sortOptNightDay: string;
    sortOptDelta7d: string;
    cardWho: string;
    cardStreak: string;
    cardNight: string;
    cardDelta7d: string;
    cardSafe: string;
  };
  timeline: {
    titlePrefix: string;
    subtitle: string;
    rangeAria: string;
    emptyPrefix: string;
    whoLineLabel: string;
    dailyPm: string;
    rolling7d: string;
    rain: string;
    wind: string;
  };
  trapping: {
    title: string;
    subtitlePrefix: string;
    subtitleMid: string;
    subtitleSuffix: string;
    mechanicsSuffix: string;
    nightVsDay: string;
    overnightDelta: string;
    corrWind: string;
    corrHumidity: string;
    strongestTitle: string;
    chartTitlePrefix: string;
    allCitiesLabel: string;
    chartSubtitle: string;
    scopeAria: string;
    nationalToggle: string;
    localTimeSuffix: string;
    windLabel: string;
    humidityLabel: string;
  };
  washout: {
    title: string;
    subtitle: string;
    cityScopeLabel: string;
    allCitiesOption: string;
    focusedTag: string;
    intensityAria: string;
    rainOnsetSuffix: string;
    qualifyingEvents: string;
    lowSamplePrefix: string;
    lowSampleSuffix: string;
    emptyTitlePrefix: string;
    emptyTitleMid: string;
    emptySubtitle: string;
    btnAllCities: string;
    btnSwitchLight: string;
    medianShort: string;
    toArrowWord: string;
  };
  signatures: {
    title: string;
    subtitle: string;
    xAxisLabel: string;
    yAxisLabel: string;
    breakdownTitle: string;
    breakdownSubtitle: string;
    inspectPrefix: string;
    inspectSuffix: string;
  };
  safeBrief: {
    title: string;
    subtitle: string;
    dayTypeAria: string;
    dayAll: string;
    dayWeekday: string;
    dayWeekend: string;
    scrollHint: string;
    colCity: string;
    colBestWindow: string;
    localAt: string;
    localSuffix: string;
    meanPm: string;
    hoursWithinWho: string;
    tempLabel: string;
    rainProbLabel: string;
    briefTitle: string;
    briefSubtitlePrefix: string;
    briefSubtitleSuffix: string;
    evidencePrefix: string;
    methodologyTitle: string;
    footerDesc: string;
  };
  drawer: {
    title: string;
    subtitle: string;
    close: string;
    lastRun: string;
    dbtGates: string;
    testsPassed: string;
    modePrefix: string;
    factVolume: string;
    activeRows: string;
    totalRowsSuffix: string;
    weatherStitch: string;
    completeness: string;
    servingMode: string;
    modeLive: string;
    modeBundled: string;
    fallbackTriggered: string;
    sourcesText: string;
    perCityTitle: string;
    hrsLabel: string;
  };
}

export const MESSAGES: Record<Locale, Messages> = {
  en: {
    skipToMain: "Skip to main report",
    brandSubtitle: "Urban Air Quality & Extreme Weather Observatory",
    statusShort: "Status",
    statusAriaPrefix: "Open pipeline freshness and data quality lineage drawer.",
    servingModeAria: "Serving mode",
    themeLight: "Light paper",
    themeDark: "Dark slate",
    themeFallback: "Theme",
    themeAriaToLight: "Switch to light theme",
    themeAriaToDark: "Switch to dark theme",
    menuOpen: "Menu",
    menuClose: "Close",
    navAriaPrimary: "Primary report sections",
    navAriaMobile: "Mobile report sections",
    nav: {
      ledger: "City Ledger",
      trapping: "Night Trapping",
      washout: "Rain Washout",
      signatures: "Signatures",
      brief: "Safe Windows & Brief",
    },
    windowSuffixCities: "15 cities",
    windowLabelMobile: "Window",
    toWord: "to",
    corridors: {
      megacity_metro: "Megacity Metro",
      industrial_corridor: "Industrial Corridor",
      regional_urban: "Regional Urban",
      coastal_baseline: "Coastal Baseline",
    },
    archetypes: {
      "Industrial-Persistent": "Industrial-Persistent",
      "Transport-Dominated": "Transport-Dominated",
      "Mixed Urban-Industrial": "Mixed Urban-Industrial",
      "Coastal Clean Baseline": "Coastal Clean Baseline",
    },
    severity: {
      clean: "Within WHO",
      elevated: "Above WHO",
      severe: "Severe",
    },
    intensity: {
      light: { label: "Light", range: "0.5-2.5 mm/h" },
      moderate: { label: "Moderate", range: "2.5-7.5 mm/h" },
      heavy: { label: "Heavy", range: ">=7.5 mm/h" },
    },
    lead: {
      ctaLedger: "Inspect 15-city ledger",
      ctaBrief: "Read policy brief",
    },
    map: {
      title: "Where is PM2.5 concentrated across Indonesia's urban corridors?",
      subtitle:
        "180-day mean PM2.5 across 15 tracked stations. Select a marker or city button to inspect.",
      legendSevere: ">35 Severe",
      filterAll: "All 15 Cities",
      filterAria: "Filter map cities by urban corridor",
      emptyTitle: "No cities match this corridor filter.",
      emptyReset: "Reset corridor filter",
      equatorLabel: "0° Equator",
      quickSelectAria: "City quick-select buttons",
      selectCityPrefix: "Select",
      focusedCity: "Focused city",
      mean180d: "180d mean PM2.5",
      avg24h: "24h avg",
      whoDays: "WHO days > 15 ug/m3",
      maxStreak: "Max streak",
      cleanestWindow: "Cleanest outdoor window",
      meanSuffix: "ug/m3 mean",
    },
    ledger: {
      title: "15-City Exposure Ledger & Daily Drilldown",
      subtitle:
        "Sort by 180-day particulate load, WHO breach frequency, overnight trapping, or weekly change. Select any city to inspect its daily history below.",
      sortBy: "Sort by",
      sortHigh: "High ↓",
      sortLow: "Low ↑",
      sortDirectionAria: "Toggle mobile sort direction",
      colCity: "City & Corridor",
      colPm180: "180d PM2.5",
      colWhoDays: "WHO Days >15",
      colMaxStreak: "Max Streak",
      colNightDay: "Night/Day",
      colSafeWindow: "Safest 3h Window",
      colDelta7d: "7d Delta",
      selectedTag: "(selected)",
      sortOptPm180: "180d Mean PM2.5",
      sortOptWho: "WHO Days >15",
      sortOptStreak: "Max WHO Streak",
      sortOptNightDay: "Night/Day Ratio",
      sortOptDelta7d: "7d Delta",
      cardWho: "WHO",
      cardStreak: "Streak",
      cardNight: "Night",
      cardDelta7d: "7d",
      cardSafe: "Safe",
    },
    timeline: {
      titlePrefix: "How has daily PM2.5 moved against rainfall in",
      subtitle:
        "Solid line: 7-day rolling PM2.5. Thin trace: daily mean. Vertical bars: daily rainfall (mm). Tap or click along the series to inspect any day.",
      rangeAria: "Timeline window",
      emptyPrefix: "No daily trend observations available for",
      whoLineLabel: "WHO 15 ug/m3",
      dailyPm: "Daily PM2.5",
      rolling7d: "7d rolling",
      rain: "Rain",
      wind: "Wind",
    },
    trapping: {
      title: "Does PM2.5 build up overnight as wind speeds fall?",
      subtitlePrefix: "In",
      subtitleMid: "of",
      subtitleSuffix:
        "tracked cities, average PM2.5 between 22:00 and 06:00 local time exceeds daytime levels as calm nocturnal winds and rising humidity trap urban emissions near the ground.",
      mechanicsSuffix: "nocturnal mechanics",
      nightVsDay: "Night vs Daytime",
      overnightDelta: "Overnight delta",
      corrWind: "Pearson r (PM2.5, Wind)",
      corrHumidity: "Pearson r (PM2.5, Humidity)",
      strongestTitle: "Strongest overnight trapping deltas",
      chartTitlePrefix: "24-hour local-time PM2.5 vs wind speed",
      allCitiesLabel: "All 15 Cities",
      chartSubtitle:
        "Shaded bands mark 22:00-06:00 nocturnal trapping hours. Terracotta line: PM2.5 (ug/m3). Blue dashed line: wind speed (km/h).",
      scopeAria: "Diurnal profile scope",
      nationalToggle: "National 15-city average",
      localTimeSuffix: "local time",
      windLabel: "Wind",
      humidityLabel: "Humidity",
    },
    washout: {
      title: "How much does PM2.5 drop 1 to 6 hours after rain begins?",
      subtitle:
        "Event study isolating dry-preceded rain onsets (>=0.5 mm/h after 3 consecutive dry hours <0.2 mm/h). Negative percentages mark washout below the 3-hour pre-rain baseline.",
      cityScopeLabel: "Rain washout city scope",
      allCitiesOption: "All 15 Cities (National Rollup)",
      focusedTag: "(focused)",
      intensityAria: "Rainfall intensity tier",
      rainOnsetSuffix: "rain onset",
      qualifyingEvents: "Qualifying events",
      lowSamplePrefix: "min n =",
      lowSampleSuffix: "events, low sample (<5)",
      emptyTitlePrefix: "No qualifying",
      emptyTitleMid: "rain onset events recorded for",
      emptySubtitle:
        "Events require at least 3 consecutive dry hours (<0.2 mm/h) prior to rainfall so pre-rain PM2.5 baselines are uncontaminated.",
      btnAllCities: "View All 15 Cities Rollup",
      btnSwitchLight: "Switch to Light rain",
      medianShort: "Med",
      toArrowWord: "to",
    },
    signatures: {
      title: "Which cities peak during commuter rush hour vs run elevated all day?",
      subtitle:
        "Separating commuter traffic signatures (steep rush-hour NO2 ratio) from persistent industrial baselines (elevated 24-hour median SO2) using transparent cohort z-scores and ratios.",
      xAxisLabel: "NO2 Rush-Hour / Midday Ratio (higher = stronger commuter traffic peak)",
      yAxisLabel: "Median SO2 (ug/m3)",
      breakdownTitle: "Transparent classification breakdown",
      breakdownSubtitle:
        "Click any city to cross-highlight it across the map, timeline, and signature plot.",
      inspectPrefix: "Inspect",
      inspectSuffix: "signature",
    },
    safeBrief: {
      title: "When are the cleanest 3 outdoor hours in each city?",
      subtitle:
        "24-hour local-time PM2.5 heatstrip across all 15 cities (ug/m3). Bold outlined bands highlight each city's cleanest 3-hour daytime window (05:00 to 22:00 local).",
      dayTypeAria: "Day type filter",
      dayAll: "All Days",
      dayWeekday: "Weekday",
      dayWeekend: "Weekend",
      scrollHint:
        "Scroll horizontally inside the matrix on small screens; tap any hour to inspect.",
      colCity: "City",
      colBestWindow: "Best 3h Window",
      localAt: "at",
      localSuffix: "local",
      meanPm: "Mean PM2.5",
      hoursWithinWho: "Hours within WHO (<=15)",
      tempLabel: "Temp",
      rainProbLabel: "Rain prob",
      briefTitle: "Executive Brief: Operational & Policy Actions",
      briefSubtitlePrefix:
        "Every recommendation below is computed automatically from the published Gold marts (",
      briefSubtitleSuffix: ") with zero hardcoded figures.",
      evidencePrefix: "Measured evidence",
      methodologyTitle: "Methodology & Data Caveats",
      footerDesc:
        "Built with Python (uv + httpx), DuckDB, dbt-duckdb, GitHub Actions, and Next.js. Open atmospheric and meteorological data provided by Open-Meteo (CAMS & ECMWF ERA5).",
    },
    drawer: {
      title: "Pipeline Health & Data Lineage",
      subtitle: "Medallion DuckDB + dbt-duckdb verification telemetry",
      close: "Close",
      lastRun: "Last pipeline run",
      dbtGates: "dbt quality gates",
      testsPassed: "tests passed",
      modePrefix: "Mode",
      factVolume: "Hourly fact volume",
      activeRows: "active rows",
      totalRowsSuffix: "total with 7d rolling buffer",
      weatherStitch: "Weather source stitch",
      completeness: "Completeness",
      servingMode: "Serving mode",
      modeLive: "Live orphan data branch (ISR 1h)",
      modeBundled: "Bundled verified snapshot",
      fallbackTriggered: "Automatic fallback triggered",
      sourcesText:
        "Sources: Open-Meteo CAMS Air Quality API, ECMWF ERA5 Archive API, and Open-Meteo Forecast API (bridging the 5-day ERA5 publication lag).",
      perCityTitle: "Per-city completeness",
      hrsLabel: "hrs",
    },
  },
  id: {
    skipToMain: "Lompat ke laporan utama",
    brandSubtitle: "Observatorium Kualitas Udara Perkotaan & Cuaca Ekstrem",
    statusShort: "Status",
    statusAriaPrefix: "Buka panel kesegaran pipeline dan lineage kualitas data.",
    servingModeAria: "Mode penyajian",
    themeLight: "Kertas terang",
    themeDark: "Gelap malam",
    themeFallback: "Tema",
    themeAriaToLight: "Ubah ke tema terang",
    themeAriaToDark: "Ubah ke tema gelap",
    menuOpen: "Menu",
    menuClose: "Tutup",
    navAriaPrimary: "Bagian utama laporan",
    navAriaMobile: "Navigasi laporan seluler",
    nav: {
      ledger: "Daftar Kota",
      trapping: "Jebakan Malam",
      washout: "Bilasan Hujan",
      signatures: "Karakter Emisi",
      brief: "Jam Aman & Ringkasan",
    },
    windowSuffixCities: "15 kota",
    windowLabelMobile: "Periode",
    toWord: "s.d.",
    corridors: {
      megacity_metro: "Metropolitan",
      industrial_corridor: "Koridor Industri",
      regional_urban: "Kota Regional",
      coastal_baseline: "Baseline Pesisir",
    },
    archetypes: {
      "Industrial-Persistent": "Industri Persisten",
      "Transport-Dominated": "Dominasi Transportasi",
      "Mixed Urban-Industrial": "Campuran Urban-Industri",
      "Coastal Clean Baseline": "Baseline Pesisir Bersih",
    },
    severity: {
      clean: "Aman WHO",
      elevated: "Di atas WHO",
      severe: "Tinggi",
    },
    intensity: {
      light: { label: "Ringan", range: "0,5-2,5 mm/jam" },
      moderate: { label: "Sedang", range: "2,5-7,5 mm/jam" },
      heavy: { label: "Lebat", range: ">=7,5 mm/jam" },
    },
    lead: {
      ctaLedger: "Periksa daftar 15 kota",
      ctaBrief: "Baca ringkasan kebijakan",
    },
    map: {
      title: "Di mana konsentrasi PM2.5 paling tinggi di koridor kota Indonesia?",
      subtitle:
        "Rata-rata PM2.5 selama 180 hari di 15 kota pantauan. Pilih titik peta atau tombol kota untuk melihat detail.",
      legendSevere: ">35 Tinggi",
      filterAll: "Semua 15 Kota",
      filterAria: "Filter kota di peta berdasarkan koridor",
      emptyTitle: "Tidak ada kota yang cocok dengan filter koridor ini.",
      emptyReset: "Atur ulang filter koridor",
      equatorLabel: "0° Khatulistiwa",
      quickSelectAria: "Tombol pilih cepat kota",
      selectCityPrefix: "Pilih",
      focusedCity: "Kota aktif",
      mean180d: "Rata-rata 180h PM2.5",
      avg24h: "Rata-rata 24j",
      whoDays: "Hari > 15 ug/m3 (WHO)",
      maxStreak: "Rekor beruntun",
      cleanestWindow: "Jam luar ruang terbersih",
      meanSuffix: "ug/m3 rata-rata",
    },
    ledger: {
      title: "Daftar Paparan 15 Kota & Tren Harian",
      subtitle:
        "Urutkan berdasarkan beban partikulat 180 hari, frekuensi melewati ambang WHO, jebakan malam, atau perubahan mingguan. Pilih kota untuk melihat tren hariannya.",
      sortBy: "Urutkan",
      sortHigh: "Tertinggi ↓",
      sortLow: "Terendah ↑",
      sortDirectionAria: "Ubah arah pengurutan seluler",
      colCity: "Kota & Koridor",
      colPm180: "PM2.5 180h",
      colWhoDays: "Hari WHO >15",
      colMaxStreak: "Rekor Hari",
      colNightDay: "Malam/Siang",
      colSafeWindow: "Jendela Aman 3j",
      colDelta7d: "Delta 7h",
      selectedTag: "(dipilih)",
      sortOptPm180: "Rata-rata 180h PM2.5",
      sortOptWho: "Hari WHO >15",
      sortOptStreak: "Rekor Beruntun WHO",
      sortOptNightDay: "Rasio Malam/Siang",
      sortOptDelta7d: "Delta 7 Hari",
      cardWho: "WHO",
      cardStreak: "Rekor",
      cardNight: "Malam",
      cardDelta7d: "7h",
      cardSafe: "Aman",
    },
    timeline: {
      titlePrefix: "Bagaimana pergerakan PM2.5 harian terhadap curah hujan di",
      subtitle:
        "Garis tebal: rata-rata bergerak 7 hari. Garis tipis: rata-rata harian. Batang vertikal: curah hujan harian (mm). Ketuk atau klik grafik untuk inspeksi tanggal.",
      rangeAria: "Rentang waktu grafik",
      emptyPrefix: "Belum ada data tren harian untuk",
      whoLineLabel: "WHO 15 ug/m3",
      dailyPm: "PM2.5 harian",
      rolling7d: "Rata-rata 7h",
      rain: "Hujan",
      wind: "Angin",
    },
    trapping: {
      title: "Apakah PM2.5 menumpuk di malam hari saat kecepatan angin turun?",
      subtitlePrefix: "Di",
      subtitleMid: "dari",
      subtitleSuffix:
        "kota pantauan, rata-rata PM2.5 pukul 22.00 hingga 06.00 waktu lokal melampaui siang hari karena angin malam melemah dan kelembapan naik sehingga emisi terperangkap dekat permukaan.",
      mechanicsSuffix: "(dinamika malam)",
      nightVsDay: "Malam vs Siang",
      overnightDelta: "Selisih malam",
      corrWind: "Korelasi r (PM2.5, Angin)",
      corrHumidity: "Korelasi r (PM2.5, Kelembapan)",
      strongestTitle: "Selisih jebakan malam terbesar",
      chartTitlePrefix: "Kurva 24 jam lokal PM2.5 vs kecepatan angin",
      allCitiesLabel: "Semua 15 Kota",
      chartSubtitle:
        "Area berbayang menandai jam jebakan malam 22.00-06.00. Garis terakota: PM2.5 (ug/m3). Garis biru putus-putus: kecepatan angin (km/jam).",
      scopeAria: "Cakupan kurva diurnal",
      nationalToggle: "Rata-rata nasional 15 kota",
      localTimeSuffix: "waktu lokal",
      windLabel: "Angin",
      humidityLabel: "Kelembapan",
    },
    washout: {
      title: "Seberapa besar PM2.5 turun 1 hingga 6 jam setelah hujan mulai turun?",
      subtitle:
        "Studi kejadian yang memisahkan awal hujan setelah 3 jam kering berturut-turut (<0,2 mm/jam). Persentase negatif menandakan penurunan polusi di bawah baseline 3 jam pra-hujan.",
      cityScopeLabel: "Cakupan kota bilasan hujan",
      allCitiesOption: "Semua 15 Kota (Agregat Nasional)",
      focusedTag: "(aktif)",
      intensityAria: "Tingkat intensitas curah hujan",
      rainOnsetSuffix: "awal hujan",
      qualifyingEvents: "Jumlah kejadian valid",
      lowSamplePrefix: "min n =",
      lowSampleSuffix: "kejadian, sampel kecil (<5)",
      emptyTitlePrefix: "Tidak ada kejadian awal hujan",
      emptyTitleMid: "yang memenuhi syarat untuk",
      emptySubtitle:
        "Kejadian hujan harus didahului minimal 3 jam kering (<0,2 mm/jam) agar baseline PM2.5 pra-hujan tidak tercampur hujan sebelumnya.",
      btnAllCities: "Lihat Agregat 15 Kota",
      btnSwitchLight: "Pindah ke hujan Ringan",
      medianShort: "Med",
      toArrowWord: "menjadi",
    },
    signatures: {
      title: "Kota mana yang memuncak di jam sibuk kendaraan vs tinggi sepanjang hari?",
      subtitle:
        "Memisahkan karakter emisi transportasi (lonjakan rasio NO2 jam sibuk) dari koridor industri persisten (baseline median SO2 24 jam) menggunakan z-score dan rasio kohor yang transparan.",
      xAxisLabel: "Rasio NO2 Jam Sibuk / Siang (lebih tinggi = puncak lalu lintas lebih tajam)",
      yAxisLabel: "Median SO2 (ug/m3)",
      breakdownTitle: "Rincian klasifikasi transparan",
      breakdownSubtitle:
        "Klik kota mana saja untuk menyorotnya secara serentak di peta, grafik harian, dan plot sebar.",
      inspectPrefix: "Periksa karakter",
      inspectSuffix: "",
    },
    safeBrief: {
      title: "Kapan 3 jam luar ruangan paling bersih di setiap kota?",
      subtitle:
        "Matriks PM2.5 per jam lokal selama 24 jam di seluruh 15 kota (ug/m3). Garis tepi tebal menandai jendela 3 jam siang paling bersih (05.00 hingga 22.00 lokal).",
      dayTypeAria: "Filter jenis hari",
      dayAll: "Semua Hari",
      dayWeekday: "Hari Kerja",
      dayWeekend: "Akhir Pekan",
      scrollHint:
        "Geser matriks ke samping pada layar kecil; ketuk jam mana saja untuk melihat angka detail.",
      colCity: "Kota",
      colBestWindow: "Jendela 3j Terbaik",
      localAt: "pukul",
      localSuffix: "lokal",
      meanPm: "Rata-rata PM2.5",
      hoursWithinWho: "Jam dalam ambang WHO (<=15)",
      tempLabel: "Suhu",
      rainProbLabel: "Peluang hujan",
      briefTitle: "Ringkasan Eksekutif: Aksi Operasional & Kebijakan",
      briefSubtitlePrefix:
        "Seluruh rekomendasi di bawah dihitung otomatis dari Gold marts terpublikasi (",
      briefSubtitleSuffix: ") tanpa angka karangan.",
      evidencePrefix: "Bukti terukur",
      methodologyTitle: "Metodologi & Batasan Data",
      footerDesc:
        "Dibangun dengan Python (uv + httpx), DuckDB, dbt-duckdb, GitHub Actions, dan Next.js. Data atmosfer dan meteorologi terbuka berasal dari Open-Meteo (CAMS & ECMWF ERA5).",
    },
    drawer: {
      title: "Kesehatan Pipeline & Lineage Data",
      subtitle: "Telemetri verifikasi Medallion DuckDB + dbt-duckdb",
      close: "Tutup",
      lastRun: "Pembaruan pipeline terakhir",
      dbtGates: "Quality gate dbt",
      testsPassed: "tes lulus",
      modePrefix: "Mode",
      factVolume: "Volume baris per jam",
      activeRows: "baris aktif",
      totalRowsSuffix: "total termasuk buffer 7 hari",
      weatherStitch: "Gabungan sumber cuaca",
      completeness: "Kelengkapan data",
      servingMode: "Mode penyajian",
      modeLive: "Branch data live (ISR 1 jam)",
      modeBundled: "Snapshot lokal terverifikasi",
      fallbackTriggered: "Fallback otomatis aktif",
      sourcesText:
        "Sumber: Open-Meteo CAMS Air Quality API, ECMWF ERA5 Archive API, dan Open-Meteo Forecast API (menjembatani jeda publikasi ERA5 ~5 hari).",
      perCityTitle: "Kelengkapan per kota",
      hrsLabel: "jam",
    },
  },
};

export function buildLocalizedBrief(
  bundle: DashboardBundle,
  locale: Locale,
): ExecutiveBriefPayload {
  if (locale === "en") {
    return bundle.executiveBrief;
  }

  const { overview, nightTrapping, rainWashout, citySignatures, safeWindows } = bundle;
  const cities = overview.cities;
  const worst = cities[0];
  const cleanest = cities[cities.length - 1];
  const nat = overview.national_summary;

  const trappingSorted = [...nightTrapping.cities].sort(
    (a, b) => b.night_minus_day_ugm3 - a.night_minus_day_ugm3,
  );
  const strongestTrap = trappingSorted[0];
  const trappingPositiveCount = nightTrapping.cities.filter(
    (c) => c.night_minus_day_ugm3 > 0,
  ).length;

  const industrialCities = citySignatures.cities.filter(
    (c) => c.signature_archetype === "Industrial-Persistent",
  );
  const transportCities = citySignatures.cities.filter(
    (c) => c.signature_archetype === "Transport-Dominated",
  );

  const validSo2 = citySignatures.cities
    .map((c) => c.so2_median)
    .filter((v): v is number => v !== null);
  const maxSo2 = validSo2.length > 0 ? Math.max(...validSo2) : null;
  const topSo2Cities =
    maxSo2 !== null
      ? citySignatures.cities.filter((c) => c.so2_median === maxSo2)
      : [];
  const topSo2Label =
    topSo2Cities.length > 0
      ? topSo2Cities.map((c) => c.city_name).join(" dan ")
      : citySignatures.cities[0].city_name;
  const so2Phrase =
    topSo2Cities.length > 1 ? "sama-sama mencatat" : "mencatat";

  const worstCitySafe = safeWindows.city_summaries.find(
    (s) => s.day_type === "all" && s.city_id === worst.city_id,
  );

  const nationalWashout = rainWashout.events.filter((e) => e.city_id === "all_cities");
  const bestWashout =
    nationalWashout.length > 0
      ? nationalWashout.reduce((best, cur) =>
          cur.median_pct_change < best.median_pct_change ? cur : best,
        )
      : null;

  const tierIdMap: Record<RainIntensity, string> = {
    light: "ringan",
    moderate: "sedang",
    heavy: "lebat",
  };

  const lead_headline = `${worst.city_name} melewati ambang harian WHO PM2.5 pada ${worst.who_daily_exceedance_pct.toFixed(0)}% hari terpantau, dengan rata-rata ${worst.pm25_mean_180d.toFixed(1)} ug/m3`;

  const lead_summary = `Di ${nat.city_count} koridor kota dan industri Indonesia pada ${overview.window_start_date} s.d. ${overview.window_end_date}, data per jam CAMS dan meteorologi ERA5 mencatat ${nat.cities_exceeding_who_half_days} dari ${nat.city_count} kota melampaui ambang 24 jam WHO (15 ug/m3) pada minimal separuh hari. Penumpukan partikulat malam hari (22.00 hingga 06.00 waktu lokal) melampaui siang hari di ${trappingPositiveCount} dari ${nat.city_count} kota, tertinggi di ${strongestTrap.city_name} sebesar +${strongestTrap.night_minus_day_ugm3.toFixed(1)} ug/m3.`;

  const anchored_metrics = [
    {
      label: "Rata-rata PM2.5 180 hari tertinggi",
      value: `${worst.pm25_mean_180d.toFixed(1)} ug/m3`,
      context: `${worst.city_name} (${worst.who_daily_exceedance_pct.toFixed(0)}% hari di atas WHO 15 ug/m3, rekor beruntun ${worst.longest_who_exceedance_streak_days} hari)`,
    },
    {
      label: "Selisih jebakan malam terbesar",
      value: `${strongestTrap.night_minus_day_ugm3 >= 0 ? "+" : ""}${strongestTrap.night_minus_day_ugm3.toFixed(1)} ug/m3`,
      context:
        strongestTrap.night_to_day_ratio !== null
          ? `${strongestTrap.city_name} malam 22.00-06.00 vs siang (rasio ${strongestTrap.night_to_day_ratio.toFixed(2)}x)`
          : `${strongestTrap.city_name} malam 22.00-06.00 vs siang`,
    },
    {
      label: "Koridor terbersih terpantau",
      value: `${cleanest.pm25_mean_180d.toFixed(1)} ug/m3`,
      context: `${cleanest.city_name} (${cleanest.who_daily_exceedance_pct.toFixed(0)}% hari di atas WHO, vs rata-rata nasional ${nat.mean_pm25_180d.toFixed(1)} ug/m3)`,
    },
  ];

  const safeWinText =
    worstCitySafe &&
    worstCitySafe.best_outdoor_window_label &&
    worstCitySafe.best_window_pm25_mean !== null
      ? `${worstCitySafe.best_outdoor_window_label} (rata-rata ${worstCitySafe.best_window_pm25_mean.toFixed(1)} ug/m3)`
      : "jendela siang hari saat lapisan udara teraduk";

  const indNames = industrialCities
    .slice(0, 3)
    .map((c) => c.city_name)
    .join(", ");
  const trnNames = transportCities
    .slice(0, 3)
    .map((c) => c.city_name)
    .join(", ");

  const sharedPairs: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < citySignatures.cities.length; i++) {
    for (let j = i + 1; j < citySignatures.cities.length; j++) {
      const a = citySignatures.cities[i];
      const b = citySignatures.cities[j];
      if (a.pm25_mean_180d === b.pm25_mean_180d && a.so2_median === b.so2_median) {
        const pair = [a.city_name, b.city_name].sort().join(" dan ");
        if (!seen.has(pair)) {
          seen.add(pair);
          sharedPairs.push(pair);
        }
      }
    }
  }
  const sharedNote =
    sharedPairs.length > 0
      ? ` Koridor yang berdekatan (${sharedPairs.join(", ")}) berada dalam sel grid CAMS yang sama sehingga berbagi kurva polutan identik.`
      : "";

  const recommendations = [
    {
      audience: "Komuter & Olahraga Harian",
      title: "Geser olahraga luar ruang menjauhi jam inversi malam",
      action: `Jadwalkan lari dan bersepeda pada jendela siang dengan PM2.5 terendah di tiap kota, bukan saat dini hari sebelum matahari terbit. Di ${worst.city_name}, jendela 3 jam siang terbersih adalah ${safeWinText}; hindari aktivitas berat tanpa masker pada 22.00-06.00 saat angin melemah.`,
      evidence: `PM2.5 malam melampaui rata-rata siang di ${trappingPositiveCount} dari ${nat.city_count} kota pantauan; ${strongestTrap.city_name} mencatat ${strongestTrap.night_pm25_mean.toFixed(1)} ug/m3 pada malam hari vs ${strongestTrap.daytime_pm25_mean.toFixed(1)} ug/m3 siang hari.`,
    },
    {
      audience: "Pekerja Lapangan & Logistik",
      title: "Selaraskan jadwal kru lapangan dengan jam dispersi udara",
      action:
        "Jadwalkan pekerjaan fisik berat di ruang terbuka (konstruksi, pemeliharaan jalan, kurir) pada slot siang terbersih tiap kota, dan jangan mengandalkan hujan ringan untuk menyapu kabut polusi. Gunakan data PM2.5 per jam, bukan prakiraan hujan semata, untuk instruksi pemakaian masker N95.",
      evidence: bestWashout
        ? `Di seluruh 15 kota, kejadian awal hujan ${tierIdMap[bestWashout.intensity_tier]} (n=${bestWashout.event_count}) mencapai median perubahan PM2.5 sebesar ${bestWashout.median_pct_change >= 0 ? "+" : ""}${bestWashout.median_pct_change.toFixed(1)}% pada t+${bestWashout.lag_hour}j terhadap baseline 3 jam pra-hujan.`
        : "Jumlah kejadian hujan yang memenuhi syarat 3 jam kering belum mencukupi untuk agregat nasional.",
    },
    {
      audience: "Kebijakan Kota & Lingkungan",
      title: "Sesuaikan pengendalian emisi dengan karakter tiap kota",
      action:
        indNames && trnNames
          ? `Pisahkan kebijakan berdasarkan profil emisi alih-alih menerapkan pembatasan lalu lintas seragam. Fokuskan pengawasan cerobong industri 24 jam dan standar sulfur di ${indNames}, sambil memprioritaskan elektrifikasi angkutan umum dan pengaturan jam logistik di ${trnNames}.`
          : `Fokuskan pemantauan cerobong industri dan batas sulfur pada koridor SO2 tertinggi yang dipimpin ${topSo2Label}.`,
      evidence: `Segmentasi karakter mengidentifikasi ${industrialCities.length} kota Industri Persisten dan ${transportCities.length} kota Dominasi Transportasi; ${topSo2Label} ${so2Phrase} median SO2 tertinggi sebesar ${maxSo2 !== null ? `${maxSo2.toFixed(1)} ug/m3` : "N/A"}.`,
    },
  ];

  const caveats = [
    `Data kualitas udara berasal dari model atmosfer global Open-Meteo CAMS (resolusi grid ~40 km). Nilainya mencerminkan latar polusi tingkat koridor kota, bukan sensor mikro pinggir jalan tunggal.${sharedNote}`,
    "Data cuaca reanalisis ECMWF ERA5 memiliki jeda publikasi operasional sekitar 5 hari. Hari-hari terbaru dijembatani oleh Open-Meteo Forecast dan ditimpa otomatis di layer Silver begitu ERA5 terbit.",
    "Seluruh jendela diurnal dan agregasi harian memakai zona waktu lokal tiap kota (WIB UTC+7 untuk Jawa dan Sumatra; WITA UTC+8 untuk Denpasar, Makassar, Balikpapan, dan Manado).",
  ];

  return {
    generated_at_utc: overview.generated_at_utc,
    window_start_date: overview.window_start_date,
    window_end_date: overview.window_end_date,
    lead_headline,
    lead_summary,
    anchored_metrics,
    recommendations,
    caveats,
  };
}
