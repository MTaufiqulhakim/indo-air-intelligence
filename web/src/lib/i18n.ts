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
    footerRepoLink: string;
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
    themeLight: "Light",
    themeDark: "Dark",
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
      footerRepoLink: "View ELT pipeline & source on GitHub",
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
    skipToMain: "Langsung ke laporan utama",
    brandSubtitle: "Pantauan Kualitas Udara & Cuaca Ekstrem Perkotaan Indonesia",
    statusShort: "Status",
    statusAriaPrefix: "Buka panel status pipeline dan kualitas data.",
    servingModeAria: "Sumber data aktif",
    themeLight: "Terang",
    themeDark: "Gelap",
    themeFallback: "Tema",
    themeAriaToLight: "Ubah ke tampilan terang",
    themeAriaToDark: "Ubah ke tampilan gelap",
    menuOpen: "Menu",
    menuClose: "Tutup",
    navAriaPrimary: "Navigasi bagian laporan",
    navAriaMobile: "Menu navigasi seluler",
    nav: {
      ledger: "Daftar Kota",
      trapping: "Polusi Malam Hari",
      washout: "Dampak Hujan",
      signatures: "Sumber Emisi",
      brief: "Jam Aman & Kebijakan",
    },
    windowSuffixCities: "15 kota",
    windowLabelMobile: "Rentang data",
    toWord: "s.d.",
    corridors: {
      megacity_metro: "Kota Metropolitan",
      industrial_corridor: "Kawasan Industri",
      regional_urban: "Kota Regional",
      coastal_baseline: "Pesisir Bersih",
    },
    archetypes: {
      "Industrial-Persistent": "Kawasan Industri",
      "Transport-Dominated": "Dominan Kendaraan",
      "Mixed Urban-Industrial": "Campuran Kota & Industri",
      "Coastal Clean Baseline": "Pesisir Relatif Bersih",
    },
    severity: {
      clean: "Aman WHO",
      elevated: "Melebihi WHO",
      severe: "Tinggi",
    },
    intensity: {
      light: { label: "Ringan", range: "0,5-2,5 mm/jam" },
      moderate: { label: "Sedang", range: "2,5-7,5 mm/jam" },
      heavy: { label: "Lebat", range: ">=7,5 mm/jam" },
    },
    lead: {
      ctaLedger: "Lihat daftar 15 kota",
      ctaBrief: "Baca rekomendasi kebijakan",
    },
    map: {
      title: "Kota mana dengan kadar PM2.5 tertinggi di Indonesia?",
      subtitle:
        "Rata-rata PM2.5 selama 180 hari di 15 kota besar dan kawasan industri. Klik titik peta atau nama kota untuk melihat detailnya.",
      legendSevere: ">35 Tinggi",
      filterAll: "Semua 15 Kota",
      filterAria: "Filter kota di peta menurut jenis wilayah",
      emptyTitle: "Belum ada kota yang sesuai dengan filter wilayah ini.",
      emptyReset: "Tampilkan semua kota",
      equatorLabel: "0° Khatulistiwa",
      quickSelectAria: "Pilih cepat kota",
      selectCityPrefix: "Pilih",
      focusedCity: "Kota dipilih",
      mean180d: "Rata-rata PM2.5 (180h)",
      avg24h: "24 jam terakhir",
      whoDays: "Hari di atas batas WHO",
      maxStreak: "Berturut-turut",
      cleanestWindow: "Waktu paling aman di luar",
      meanSuffix: "ug/m3",
    },
    ledger: {
      title: "Perbandingan 15 Kota & Tren Harian",
      subtitle:
        "Urutkan kota berdasarkan rata-rata PM2.5, jumlah hari yang melewati batas WHO, lonjakan polusi malam, atau perubahan mingguan. Klik salah satu kota untuk melihat grafik hariannya.",
      sortBy: "Urutkan",
      sortHigh: "Tertinggi ↓",
      sortLow: "Terendah ↑",
      sortDirectionAria: "Ubah urutan data",
      colCity: "Kota & Wilayah",
      colPm180: "PM2.5 180h",
      colWhoDays: "Hari > WHO",
      colMaxStreak: "Berturut-turut",
      colNightDay: "Malam/Siang",
      colSafeWindow: "Jam Terbaik (3j)",
      colDelta7d: "Perubahan 7h",
      selectedTag: "(aktif)",
      sortOptPm180: "Rata-rata PM2.5 (180 hari)",
      sortOptWho: "Hari di atas WHO (>15)",
      sortOptStreak: "Hari Berturut-turut > WHO",
      sortOptNightDay: "Rasio Malam/Siang",
      sortOptDelta7d: "Perubahan 7 Hari",
      cardWho: "WHO",
      cardStreak: "Beruntun",
      cardNight: "Malam",
      cardDelta7d: "7h",
      cardSafe: "Jam aman",
    },
    timeline: {
      titlePrefix: "Tren PM2.5 harian dan curah hujan di",
      subtitle:
        "Garis oranye tebal menunjukkan rata-rata 7 hari, garis tipis adalah angka harian, dan batang biru adalah curah hujan (mm). Klik grafik untuk mengecek angka per tanggal.",
      rangeAria: "Pilih rentang hari",
      emptyPrefix: "Data tren harian belum tersedia untuk",
      whoLineLabel: "Batas WHO 15 ug/m3",
      dailyPm: "PM2.5 harian",
      rolling7d: "Rata-rata 7 hari",
      rain: "Hujan",
      wind: "Angin",
    },
    trapping: {
      title: "Apakah polusi PM2.5 memburuk pada malam hari saat angin melemah?",
      subtitlePrefix: "Di",
      subtitleMid: "dari",
      subtitleSuffix:
        "kota yang dipantau, kadar PM2.5 pukul 22.00 hingga 06.00 waktu lokal justru lebih tinggi daripada siang hari. Saat malam, angin melemah dan udara lembap sehingga polutan menumpuk dekat permukaan tanah.",
      mechanicsSuffix: "(pola udara malam)",
      nightVsDay: "Malam vs siang",
      overnightDelta: "Selisih malam vs siang",
      corrWind: "Korelasi PM2.5 & angin (r)",
      corrHumidity: "Korelasi PM2.5 & kelembapan (r)",
      strongestTitle: "Kota dengan lonjakan malam terbesar",
      chartTitlePrefix: "Pola PM2.5 dan angin per jam lokal",
      allCitiesLabel: "Rata-rata 15 Kota",
      chartSubtitle:
        "Area berbayang menandai jam malam (22.00-06.00). Garis terakota: PM2.5 (ug/m3). Garis biru putus-putus: kecepatan angin (km/jam).",
      scopeAria: "Pilih cakupan grafik diurnal",
      nationalToggle: "Rata-rata 15 kota",
      localTimeSuffix: "waktu lokal",
      windLabel: "Angin",
      humidityLabel: "Kelembapan",
    },
    washout: {
      title: "Seberapa efektif hujan menurunkan PM2.5 dalam 1 sampai 6 jam?",
      subtitle:
        "Analisis ini hanya menghitung awal hujan yang didahului minimal 3 jam kering (<0,2 mm/jam) agar penurunan polusi benar-benar terukur dari kondisi sebelum hujan. Angka negatif berarti kadar PM2.5 turun.",
      cityScopeLabel: "Pilih wilayah analisis hujan",
      allCitiesOption: "Semua 15 Kota (Nasional)",
      focusedTag: "(aktif)",
      intensityAria: "Pilih intensitas hujan",
      rainOnsetSuffix: "kejadian hujan",
      qualifyingEvents: "Jumlah kejadian hujan",
      lowSamplePrefix: "min n =",
      lowSampleSuffix: "kejadian, sampel kecil (<5)",
      emptyTitlePrefix: "Belum ada kejadian hujan",
      emptyTitleMid: "yang memenuhi kriteria untuk",
      emptySubtitle:
        "Agar perbandingannya adil, hujan harus didahului minimal 3 jam kering (<0,2 mm/jam) sehingga kondisi awal belum terbilas hujan sebelumnya.",
      btnAllCities: "Lihat Data Gabungan 15 Kota",
      btnSwitchLight: "Coba Hujan Ringan",
      medianShort: "Median",
      toArrowWord: "ke",
    },
    signatures: {
      title: "Kota mana yang didominasi emisi kendaraan vs kawasan industri?",
      subtitle:
        "Perbandingan lonjakan NO2 pada jam berangkat dan pulang kerja (emisi kendaraan) melawan tingkat SO2 harian yang terus tinggi sepanjang hari (emisi industri).",
      xAxisLabel: "Rasio NO2 Jam Sibuk dibanding Siang (makin tinggi = dominan kendaraan)",
      yAxisLabel: "Median SO2 (ug/m3)",
      breakdownTitle: "Rincian profil emisi per kota",
      breakdownSubtitle:
        "Klik nama kota untuk langsung menyorot datanya di peta, grafik harian, dan plot sebar.",
      inspectPrefix: "Lihat profil emisi",
      inspectSuffix: "",
    },
    safeBrief: {
      title: "Jam berapa waktu paling aman untuk beraktivitas di luar?",
      subtitle:
        "Peta rata-rata PM2.5 per jam selama 24 jam waktu lokal di 15 kota (ug/m3). Kotak bergaris tebal menandai 3 jam siang paling bersih antara pukul 05.00 hingga 22.00.",
      dayTypeAria: "Pilih jenis hari",
      dayAll: "Semua Hari",
      dayWeekday: "Hari Kerja",
      dayWeekend: "Akhir Pekan",
      scrollHint:
        "Geser ke samping di layar HP untuk melihat semua jam; ketuk salah satu kotak jam untuk detailnya.",
      colCity: "Kota",
      colBestWindow: "Jam Terbaik (3j)",
      localAt: "pukul",
      localSuffix: "waktu lokal",
      meanPm: "Rata-rata PM2.5",
      hoursWithinWho: "Peluang aman WHO (<=15)",
      tempLabel: "Suhu",
      rainProbLabel: "Peluang hujan",
      briefTitle: "Ringkasan Eksekutif & Rekomendasi Aksi",
      briefSubtitlePrefix:
        "Seluruh rekomendasi di bawah disusun otomatis langsung dari data periode ",
      briefSubtitleSuffix: " tanpa angka buatan.",
      evidencePrefix: "Dasar data",
      methodologyTitle: "Catatan Metodologi & Batasan Data",
      footerDesc:
        "Dibangun dengan Python (uv, httpx), DuckDB, dbt-duckdb, GitHub Actions, dan Next.js. Data terbuka kualitas udara dan cuaca bersumber dari Open-Meteo (CAMS & ECMWF ERA5).",
      footerRepoLink: "Lihat pipeline ELT & kode di GitHub",
    },
    drawer: {
      title: "Status Pipeline & Kualitas Data",
      subtitle: "Ringkasan pembaruan data DuckDB dan hasil pengujian otomatis dbt",
      close: "Tutup",
      lastRun: "Pembaruan data terakhir",
      dbtGates: "Pengujian kualitas dbt",
      testsPassed: "tes lolos",
      modePrefix: "Mode",
      factVolume: "Jumlah data per jam",
      activeRows: "baris aktif",
      totalRowsSuffix: "total termasuk buffer 7 hari",
      weatherStitch: "Sumber data cuaca",
      completeness: "Kelengkapan data",
      servingMode: "Sumber data aktif",
      modeLive: "Branch data live (diperbarui tiap 1 jam)",
      modeBundled: "Snapshot lokal terverifikasi",
      fallbackTriggered: "Fallback otomatis aktif",
      sourcesText:
        "Sumber: Open-Meteo CAMS Air Quality API, ECMWF ERA5 Archive API, dan Open-Meteo Forecast API untuk mengisi jeda publikasi ERA5 sekitar 5 hari.",
      perCityTitle: "Kelengkapan data per kota",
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

  const lead_headline = `PM2.5 di ${worst.city_name} melampaui batas harian WHO pada ${worst.who_daily_exceedance_pct.toFixed(0)}% hari pantauan (rata-rata ${worst.pm25_mean_180d.toFixed(1)} ug/m3)`;

  const lead_summary = `Sepanjang ${overview.window_start_date} s.d. ${overview.window_end_date} di ${nat.city_count} kota besar dan kawasan industri Indonesia, sebanyak ${nat.cities_exceeding_who_half_days} dari ${nat.city_count} kota melewati batas harian WHO (15 ug/m3) pada minimal separuh hari. Polusi malam hari (22.00 hingga 06.00 waktu lokal) juga lebih tinggi dibanding siang hari di ${trappingPositiveCount} dari ${nat.city_count} kota, dengan lonjakan terbesar di ${strongestTrap.city_name} (+${strongestTrap.night_minus_day_ugm3.toFixed(1)} ug/m3).`;

  const anchored_metrics = [
    {
      label: "Rata-rata PM2.5 tertinggi (180 hari)",
      value: `${worst.pm25_mean_180d.toFixed(1)} ug/m3`,
      context: `${worst.city_name} (${worst.who_daily_exceedance_pct.toFixed(0)}% hari di atas batas WHO 15 ug/m3, ${worst.longest_who_exceedance_streak_days} hari berturut-turut)`,
    },
    {
      label: "Lonjakan polusi malam tertinggi",
      value: `${strongestTrap.night_minus_day_ugm3 >= 0 ? "+" : ""}${strongestTrap.night_minus_day_ugm3.toFixed(1)} ug/m3`,
      context:
        strongestTrap.night_to_day_ratio !== null
          ? `${strongestTrap.city_name} pada pukul 22.00-06.00 vs siang (${strongestTrap.night_to_day_ratio.toFixed(2)}x lebih tinggi)`
          : `${strongestTrap.city_name} pada pukul 22.00-06.00 vs siang`,
    },
    {
      label: "Kota dengan udara terbersih",
      value: `${cleanest.pm25_mean_180d.toFixed(1)} ug/m3`,
      context: `${cleanest.city_name} (${cleanest.who_daily_exceedance_pct.toFixed(0)}% hari di atas batas WHO, dibanding rata-rata 15 kota ${nat.mean_pm25_180d.toFixed(1)} ug/m3)`,
    },
  ];

  const safeWinText =
    worstCitySafe &&
    worstCitySafe.best_outdoor_window_label &&
    worstCitySafe.best_window_pm25_mean !== null
      ? `pukul ${worstCitySafe.best_outdoor_window_label} (rata-rata ${worstCitySafe.best_window_pm25_mean.toFixed(1)} ug/m3)`
      : "siang hari saat udara lebih bergerak";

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
      ? ` Kota yang jaraknya sangat berdekatan (${sharedPairs.join(", ")}) jatuh pada petak grid CAMS yang sama sehingga angka polusinya identik.`
      : "";

  const recommendations = [
    {
      audience: "Warga & Aktivitas Olahraga",
      title: "Hindari olahraga luar ruang pada jam puncak polusi malam",
      action: `Pilih jam siang yang udaranya lebih bersih untuk lari atau bersepeda, bukan dini hari sebelum matahari terbit. Di ${worst.city_name}, waktu 3 jam paling bersih ada pada ${safeWinText}. Jika harus beraktivitas berat pukul 22.00-06.00 saat angin tenang, gunakan masker pelindung.`,
      evidence: `Kadar PM2.5 malam lebih tinggi dari siang hari di ${trappingPositiveCount} dari ${nat.city_count} kota; di ${strongestTrap.city_name}, rata-rata malam mencapai ${strongestTrap.night_pm25_mean.toFixed(1)} ug/m3 dibanding ${strongestTrap.daytime_pm25_mean.toFixed(1)} ug/m3 pada siang hari.`,
    },
    {
      audience: "Pekerja Lapangan & Logistik",
      title: "Atur jadwal kerja luar ruang di jam udara lebih bersih",
      action:
        "Tempatkan pekerjaan fisik berat di ruang terbuka (proyek konstruksi, perbaikan jalan, pengiriman) pada jam siang terbersih di masing-masing kota. Jangan menganggap hujan gerimis otomatis membersihkan udara; patokan penggunaan masker N95 sebaiknya tetap mengacu pada kadar PM2.5 per jam.",
      evidence: bestWashout
        ? `Pada gabungan 15 kota, hujan ${tierIdMap[bestWashout.intensity_tier]} (n=${bestWashout.event_count} kejadian) menurunkan median PM2.5 sebesar ${bestWashout.median_pct_change >= 0 ? "+" : ""}${bestWashout.median_pct_change.toFixed(1)}% pada ${bestWashout.lag_hour} jam setelah hujan mulai.`
        : "Jumlah kejadian hujan yang memenuhi syarat 3 jam kering belum cukup untuk menghitung rata-rata nasional.",
    },
    {
      audience: "Pemerintah Daerah & Kebijakan",
      title: "Bedakan kebijakan pengendalian emisi sesuai sumber utamanya",
      action:
        indNames && trnNames
          ? `Penanganan polusi tidak bisa disamaratakan lewat pembatasan kendaraan saja. Perketat pengawasan emisi cerobong industri dan kandungan sulfur bahan bakar di ${indNames}, sambil mempercepat angkutan umum listrik dan pengaturan jam truk di ${trnNames}.`
          : `Prioritaskan pengawasan cerobong industri dan batas sulfur pada wilayah dengan kadar SO2 tertinggi di ${topSo2Label}.`,
      evidence: `Klasifikasi profil emisi menemukan ${industrialCities.length} kota berciri Kawasan Industri dan ${transportCities.length} kota Dominan Kendaraan; ${topSo2Label} ${so2Phrase} median SO2 tertinggi sebesar ${maxSo2 !== null ? `${maxSo2.toFixed(1)} ug/m3` : "N/A"}.`,
    },
  ];

  const caveats = [
    `Data polusi udara bersumber dari model global Open-Meteo CAMS dengan resolusi grid sekitar 40 km, sehingga menggambarkan kondisi rata-rata tingkat kawasan kota, bukan satu titik sensor pinggir jalan.${sharedNote}`,
    "Data cuaca historis ECMWF ERA5 memiliki jeda terbit sekitar 5 hari. Untuk hari-hari paling baru, pipeline menggunakan data Open-Meteo Forecast dan otomatis menimpanya begitu data ERA5 tersedia.",
    "Seluruh perhitungan jam malam, jam sibuk, dan ringkasan harian memakai zona waktu lokal tiap kota (WIB UTC+7 untuk Jawa dan Sumatra; WITA UTC+8 untuk Denpasar, Makassar, Balikpapan, dan Manado).",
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
