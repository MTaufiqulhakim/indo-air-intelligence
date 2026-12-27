"""Deterministic, evidence-grounded Executive Brief generator from Gold marts."""

from __future__ import annotations

from indo_air.export.contracts import (
    AnchoredMetric,
    CitySignaturesPayload,
    ExecutiveBriefPayload,
    NightTrappingPayload,
    OverviewPayload,
    PolicyRecommendation,
    RainWashoutPayload,
    SafeWindowsPayload,
)


def _best_national_washout(rain_washout: RainWashoutPayload) -> tuple[str, int, float, int] | None:
    """Return (intensity_tier, lag_hour, median_pct_change, event_count) with sharpest drop."""
    national = [p for p in rain_washout.events if p.city_id == "all_cities"]
    if not national:
        return None
    strongest = min(national, key=lambda p: p.median_pct_change)
    return (
        strongest.intensity_tier,
        strongest.lag_hour,
        strongest.median_pct_change,
        strongest.event_count,
    )


def build_executive_brief(
    *,
    overview: OverviewPayload,
    night_trapping: NightTrappingPayload,
    rain_washout: RainWashoutPayload,
    city_signatures: CitySignaturesPayload,
    safe_windows: SafeWindowsPayload,
) -> ExecutiveBriefPayload:
    """Synthesize real Gold mart results into concise, non-slop policy and operational guidance."""
    cities = overview.cities
    worst = cities[0]
    cleanest = cities[-1]
    nat = overview.national_summary

    trapping_sorted = sorted(
        night_trapping.cities,
        key=lambda c: c.night_minus_day_ugm3,
        reverse=True,
    )
    strongest_trap = trapping_sorted[0]
    trapping_positive_count = sum(1 for c in night_trapping.cities if c.night_minus_day_ugm3 > 0)

    industrial_cities = [
        c for c in city_signatures.cities if c.signature_archetype == "Industrial-Persistent"
    ]
    transport_cities = [
        c for c in city_signatures.cities if c.signature_archetype == "Transport-Dominated"
    ]
    max_so2_val = max(
        (c.so2_median for c in city_signatures.cities if c.so2_median is not None),
        default=None,
    )
    top_so2_cities = [
        c for c in city_signatures.cities if max_so2_val is not None and c.so2_median == max_so2_val
    ]
    top_so2_label = (
        " and ".join(c.city_name for c in top_so2_cities)
        if top_so2_cities
        else city_signatures.cities[0].city_name
    )
    so2_verb = "tie for" if len(top_so2_cities) > 1 else "records"

    all_day_summaries = [s for s in safe_windows.city_summaries if s.day_type == "all"]
    worst_city_safe = next((s for s in all_day_summaries if s.city_id == worst.city_id), None)

    washout_peak = _best_national_washout(rain_washout)

    lead_headline = (
        f"{worst.city_name} exceeded the WHO daily PM2.5 threshold on "
        f"{worst.who_daily_exceedance_pct:.0f}% of observed days, averaging "
        f"{worst.pm25_mean_180d:.1f} ug/m3"
    )
    lead_summary = (
        f"Across {nat.city_count} Indonesian urban and industrial corridors from "
        f"{overview.window_start_date} to {overview.window_end_date}, hourly CAMS air quality "
        f"and ERA5 meteorology show {nat.cities_exceeding_who_half_days} of {nat.city_count} "
        f"cities breaching the WHO 24-hour guideline (15 ug/m3) on at least half of all days. "
        f"Overnight particulate buildup (22:00 to 06:00 local time) exceeds daytime levels in "
        f"{trapping_positive_count} of {nat.city_count} cities, led by {strongest_trap.city_name} "
        f"at +{strongest_trap.night_minus_day_ugm3:.1f} ug/m3 overnight."
    )

    anchored_metrics = [
        AnchoredMetric(
            label="Highest 180-day PM2.5 average",
            value=f"{worst.pm25_mean_180d:.1f} ug/m3",
            context=(
                f"{worst.city_name} ({worst.who_daily_exceedance_pct:.0f}% days above WHO 15 ug/m3,"
                f" longest streak {worst.longest_who_exceedance_streak_days} days)"
            ),
        ),
        AnchoredMetric(
            label="Strongest overnight trapping delta",
            value=f"{strongest_trap.night_minus_day_ugm3:+.1f} ug/m3",
            context=(
                f"{strongest_trap.city_name} night 22:00-06:00 vs daytime "
                f"({strongest_trap.night_to_day_ratio:.2f}x ratio)"
                if strongest_trap.night_to_day_ratio is not None
                else f"{strongest_trap.city_name} night 22:00-06:00 vs daytime"
            ),
        ),
        AnchoredMetric(
            label="Cleanest observed corridor",
            value=f"{cleanest.pm25_mean_180d:.1f} ug/m3",
            context=(
                f"{cleanest.city_name} ({cleanest.who_daily_exceedance_pct:.0f}% days above WHO "
                f"guideline, vs national average {nat.mean_pm25_180d:.1f} ug/m3)"
            ),
        ),
    ]

    safe_win_text = (
        f"{worst_city_safe.best_outdoor_window_label} ({worst_city_safe.best_window_pm25_mean:.1f} "
        f"ug/m3 mean)"
        if worst_city_safe
        and worst_city_safe.best_outdoor_window_label
        and worst_city_safe.best_window_pm25_mean is not None
        else "midday mixed-boundary hours"
    )
    commuter_rec = PolicyRecommendation(
        audience="Commuters & Daily Exercise",
        title="Shift outdoor exercise away from nocturnal inversion windows",
        action=(
            f"Schedule outdoor runs and cycling during each city's lowest-PM2.5 daytime window "
            f"rather than early pre-dawn hours. In {worst.city_name}, the cleanest 3-hour daytime "
            f"window is {safe_win_text}; avoid unprotected outdoor exertion during 22:00-06:00 "
            f"when boundary-layer wind speeds fall."
        ),
        evidence=(
            f"Night-time PM2.5 exceeds daytime averages in {trapping_positive_count} of "
            f"{nat.city_count} tracked cities; {strongest_trap.city_name} averages "
            f"{strongest_trap.night_pm25_mean:.1f} ug/m3 overnight vs "
            f"{strongest_trap.daytime_pm25_mean:.1f} ug/m3 during daytime."
        ),
    )

    if washout_peak is not None:
        tier, lag_h, med_pct, ev_n = washout_peak
        washout_action = (
            "Dispatch high-exertion outdoor crews (construction, road maintenance, last-mile "
            "delivery) into each city's cleanest daytime slot, and do not rely on light showers "
            "alone to clear street-level haze. Use real hourly PM2.5 rather than rainfall "
            "forecasts alone when issuing N95 respirator guidance."
        )
        washout_evidence = (
            f"Across all 15 cities, {tier} rain onset events (n={ev_n}) reach a median PM2.5 change"
            f" of {med_pct:+.1f}% at t+{lag_h}h relative to the 3-hour pre-rain dry baseline."
        )
    else:
        washout_action = (
            "Schedule high-exertion outdoor crews into each city's lowest-PM2.5 daytime window and "
            "issue particulate protection guidance based on hourly PM2.5 thresholds."
        )
        washout_evidence = (
            "Insufficient qualifying dry-preceded rain onset events in the current window to "
            "quantify national washout lag."
        )

    workers_rec = PolicyRecommendation(
        audience="Outdoor Workers & Logistics",
        title="Align field crew schedules with hourly dispersion windows",
        action=washout_action,
        evidence=washout_evidence,
    )

    ind_names = ", ".join(c.city_name for c in industrial_cities[:3])
    trn_names = ", ".join(c.city_name for c in transport_cities[:3])
    so2_val = f"{max_so2_val:.1f} ug/m3" if max_so2_val is not None else "NA"
    if ind_names and trn_names:
        policy_action = (
            "Split abatement policy by emission signature instead of applying uniform traffic "
            f"bans. Target continuous industrial stack monitoring and sulfur controls in "
            f"{ind_names}, while prioritizing rush-hour transit electrification and freight "
            f"timing in {trn_names}."
        )
    elif ind_names:
        policy_action = (
            f"Focus continuous industrial emissions inspection and sulfur fuel standards on "
            f"persistent-SO2 corridors ({ind_names}) alongside urban transit abatement."
        )
    else:
        policy_action = (
            f"Target rush-hour vehicle emission controls in peak-NO2 metros and enforce sulfur "
            f"monitoring around high-SO2 corridors led by {top_so2_label}."
        )

    policy_rec = PolicyRecommendation(
        audience="Municipal & Environmental Policy",
        title="Match emissions enforcement to city signature archetypes",
        action=policy_action,
        evidence=(
            f"Signature segmentation identifies {len(industrial_cities)} Industrial-Persistent and "
            f"{len(transport_cities)} Transport-Dominated cities; {top_so2_label} {so2_verb} "
            f"the highest median SO2 at {so2_val}."
        ),
    )

    shared_grid_pairs: list[str] = []
    seen_pairs: set[tuple[str, str]] = set()
    for i, c1 in enumerate(city_signatures.cities):
        for c2 in city_signatures.cities[i + 1 :]:
            if c1.pm25_mean_180d == c2.pm25_mean_180d and c1.so2_median == c2.so2_median:
                pair = tuple(sorted((c1.city_name, c2.city_name)))
                if pair not in seen_pairs:
                    seen_pairs.add(pair)
                    shared_grid_pairs.append(f"{pair[0]} and {pair[1]}")

    shared_note = (
        f" Closely adjacent corridors ({', '.join(shared_grid_pairs)}) resolve to the same "
        f"CAMS grid cell and therefore share identical modeled pollutant curves."
        if shared_grid_pairs
        else ""
    )

    caveats = [
        (
            "Air quality readings come from the Open-Meteo CAMS global atmospheric composition "
            "model (~40 km grid resolution). Values represent urban-corridor background levels "
            f"rather than single roadside micro-sensors.{shared_note}"
        ),
        (
            "ECMWF ERA5 reanalysis weather carries an operational publication lag of roughly 5 days"
            ". Recent days are bridged with Open-Meteo Forecast actuals and overwritten "
            "automatically in Silver once ERA5 publishes."
        ),
        (
            "All diurnal windows and daily aggregates use each city's local wall-clock timezone "
            "(WIB UTC+7 for Java/Sumatra cities; WITA UTC+8 for Denpasar, Makassar, Balikpapan, "
            "and Manado)."
        ),
    ]

    return ExecutiveBriefPayload(
        generated_at_utc=overview.generated_at_utc,
        window_start_date=overview.window_start_date,
        window_end_date=overview.window_end_date,
        lead_headline=lead_headline,
        lead_summary=lead_summary,
        anchored_metrics=anchored_metrics,
        recommendations=[commuter_rec, workers_rec, policy_rec],
        caveats=caveats,
    )
