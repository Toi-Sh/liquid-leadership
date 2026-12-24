#!/usr/bin/env python3
"""Research fields for the desk: days on the list, industry rank, buy point, and review lists."""

from __future__ import annotations

import json
import re
from datetime import date, datetime
from pathlib import Path

import pandas as pd

PROJECT_DIR = Path(__file__).resolve().parent
BUY_ZONE = 5.0
PIVOT_SESSIONS = 20
POSITION_DAYS = 5
POSITION_EARNINGS_DAYS = 15


def latest_stamp(output_dir: Path, prefix: str) -> str | None:
    stamps = []
    for path in output_dir.glob(f"{prefix}_*.csv"):
        match = re.search(r"(\d{4}-\d{2}-\d{2})\.csv$", path.name)
        if match:
            stamps.append(match.group(1))
    return max(stamps) if stamps else None


def names_on(path: Path) -> list[str]:
    if not path.exists():
        return []
    frame = pd.read_csv(path)
    if "name" not in frame.columns:
        return []
    return [str(name).strip() for name in frame["name"].dropna() if str(name).strip()]


def streak(symbol: str, dated_names: list[tuple[str, set[str]]]) -> dict:
    """Consecutive sessions, ending at the latest snapshot, that the symbol stayed on the list."""
    days = 0
    first = ""
    for stamp, names in reversed(dated_names):
        if symbol not in names:
            break
        days += 1
        first = stamp
    return {"days": days, "since": first}


def history_names(output_dir: Path, prefix: str) -> list[tuple[str, set[str]]]:
    rows = []
    for path in sorted(output_dir.glob(f"{prefix}_*.csv")):
        match = re.search(r"(\d{4}-\d{2}-\d{2})\.csv$", path.name)
        if match:
            rows.append((match.group(1), set(names_on(path))))
    return rows


def industry_ranks(universe: pd.DataFrame) -> dict[str, dict]:
    """Median 1-, 3-, and 6-month return of liquid names in each industry."""
    ranks: dict[str, dict] = {}
    if universe.empty or "industry" not in universe.columns:
        return ranks
    grouped = universe.groupby(universe["industry"].fillna("Unclassified"))
    medians = []
    for industry, frame in grouped:
        row = {"industry": str(industry), "names": int(len(frame))}
        for column, key in (("Perf.1M", "m1"), ("Perf.3M", "m3"), ("Perf.6M", "m6")):
            values = pd.to_numeric(frame.get(column), errors="coerce").dropna()
            row[key] = None if values.empty else round(float(values.median()), 2)
        medians.append(row)
    # A one-name industry is that stock's return, not a group rank.
    ranked = [row for row in medians if row["names"] >= 3 and row["m1"] is not None]
    ranked.sort(key=lambda item: (-item["m1"], item["industry"]))
    for index, row in enumerate(ranked, start=1):
        row["rank"] = index
    for row in medians:
        ranks[row["industry"]] = row
    return ranks


def buy_point(highs: pd.Series, close: float) -> dict | None:
    """Pivot is the highest high of the prior 20 sessions. The buy zone is the pivot through 5% above it."""
    prior = pd.to_numeric(highs, errors="coerce").dropna()
    if len(prior) < PIVOT_SESSIONS or not pd.notna(close) or close <= 0:
        return None
    pivot = float(prior.iloc[-PIVOT_SESSIONS:].max())
    if pivot <= 0:
        return None
    distance = (float(close) / pivot - 1.0) * 100.0
    if distance < 0:
        zone = "under"
    elif distance <= BUY_ZONE:
        zone = "in"
    else:
        zone = "past"
    return {"pivot": round(pivot, 2), "distance": round(distance, 2), "zone": zone}


def stop_from_low(close: float, low: float) -> dict | None:
    if not pd.notna(close) or not pd.notna(low) or close <= 0 or low <= 0 or low > close:
        return None
    return {"stop": round(float(low), 2), "risk": round((float(close) - float(low)) / float(close) * 100.0, 2)}


def posture_line(stage: str) -> str:
    lines = {
        "Washout": "No new longs. Breadth is washed out.",
        "Bounce": "Adds only, and only in names already working.",
        "Recovery": "New buys are allowed in leaders that are not extended.",
        "Strength": "New buys are allowed.",
        "Extended": "Adds only. Breadth is extended.",
        "Rolling over": "No new longs. Breadth is rolling over.",
        "Weak": "No new longs. Breadth is weak.",
    }
    return lines.get(stage, "Read the stage before adding risk.")


def distribution_days(close: pd.Series, volume: pd.Series, window: int = 25) -> int:
    """Sessions in the window that closed down at least 0.2% on higher volume than the day before."""
    close = pd.to_numeric(close, errors="coerce")
    volume = pd.to_numeric(volume, errors="coerce")
    frame = pd.DataFrame({"close": close, "volume": volume}).dropna()
    if len(frame) < 2:
        return 0
    down = frame["close"] <= frame["close"].shift(1) * 0.998
    heavier = frame["volume"] > frame["volume"].shift(1)
    flagged = down & heavier
    return int(flagged.iloc[-window:].sum())


def _download_bars(symbols: list[str]) -> dict[str, pd.DataFrame]:
    if not symbols:
        return {}
    import yfinance as yf

    raw = yf.download(symbols, period="3mo", auto_adjust=True, progress=False, threads=True, group_by="ticker")
    bars = {}
    if raw is None or raw.empty:
        return bars
    if len(symbols) == 1:
        bars[symbols[0]] = raw
        return bars
    for symbol in symbols:
        if symbol in raw.columns.get_level_values(0):
            bars[symbol] = raw[symbol]
    return bars


def _levels(symbols: list[str], closes: dict[str, float]) -> dict[str, dict]:
    levels = {}
    try:
        bars = _download_bars(symbols)
    except Exception as error:  # noqa: BLE001 — the desk still works without a fresh pivot
        print(f"Buy points skipped ({error})", flush=True)
        return levels
    for symbol, frame in bars.items():
        if frame is None or frame.empty or "High" not in frame.columns:
            continue
        close = closes.get(symbol)
        if close is None and "Close" in frame.columns and frame["Close"].dropna().size:
            close = float(frame["Close"].dropna().iloc[-1])
        point = buy_point(frame["High"].iloc[:-1], close) if close else None
        low = float(frame["Low"].dropna().iloc[-1]) if "Low" in frame.columns and frame["Low"].dropna().size else None
        stop = stop_from_low(close, low) if close and low else None
        if point or stop:
            levels[symbol] = {**(point or {}), **(stop or {})}
    return levels


def _earnings_clear(value, as_of: date, days: int) -> bool:
    if value is None or (isinstance(value, float) and pd.isna(value)) or str(value).strip() == "":
        return True
    try:
        when = datetime.fromisoformat(str(value)[:10]).date()
    except ValueError:
        return True
    return (when - as_of).days > days


def build(output_dir: Path, download: bool = True) -> dict:
    stamp = latest_stamp(output_dir, "momentum_leaders")
    if not stamp:
        return {}
    universe_path = output_dir / f"filtered_universe_{stamp}.csv"
    universe = pd.read_csv(universe_path) if universe_path.exists() else pd.DataFrame()
    liquid = history_names(output_dir, "momentum_leaders")
    nel = history_names(output_dir, "non_extended_leaders")
    focus = history_names(output_dir, "focus_candidates")
    lists = {
        "liquid": set(names_on(output_dir / f"momentum_leaders_{stamp}.csv")),
        "nel": set(names_on(output_dir / f"non_extended_leaders_{stamp}.csv")),
        "focus": set(names_on(output_dir / f"focus_candidates_{stamp}.csv")),
        "rs": set(names_on(output_dir / f"rs_leads_{stamp}.csv")),
        "ema8": set(names_on(output_dir / f"ema8_pullbacks_{stamp}.csv")),
        "flags": set(names_on(output_dir / f"a_plus_flags_{stamp}.csv")),
    }
    watched = sorted(set().union(*lists.values()))
    closes = {}
    if not universe.empty and "name" in universe.columns and "close" in universe.columns:
        for record in universe.to_dict(orient="records"):
            closes[str(record["name"])] = record.get("close")
    levels = _levels(watched, closes) if download else {}
    ranks = industry_ranks(universe)
    stocks = {}
    if not universe.empty:
        for record in universe.to_dict(orient="records"):
            symbol = str(record.get("name") or "").strip()
            if not symbol:
                continue
            industry = str(record.get("industry") or "")
            stocks[symbol] = {
                "industry": industry,
                "close": record.get("close"),
                "m1": record.get("Perf.1M"),
                "m3": record.get("Perf.3M"),
                "m6": record.get("Perf.6M"),
                "stretch": record.get("atr_extension_from_50d"),
                "earnings": None if pd.isna(record.get("earnings_date")) else str(record.get("earnings_date"))[:10],
                "earnings_soon": bool(record.get("earnings_soon")),
                "lod_ok": bool(record.get("lod_ok")),
                "lists": [name for name, members in lists.items() if symbol in members],
                "liquid_days": streak(symbol, liquid),
                "nel_days": streak(symbol, nel),
                "focus_days": streak(symbol, focus),
                **levels.get(symbol, {}),
            }
    as_of = date.fromisoformat(stamp)
    swing = []
    position = []
    for symbol, row in stocks.items():
        zone = row.get("zone")
        if symbol in lists["focus"] and not row["earnings_soon"] and row["lod_ok"] and zone in {"under", "in", None}:
            swing.append(symbol)
        nel_days = row["nel_days"]["days"]
        if (
            symbol in lists["nel"]
            and nel_days >= POSITION_DAYS
            and _earnings_clear(row["earnings"], as_of, POSITION_EARNINGS_DAYS)
            and (symbol in lists["ema8"] or nel_days >= 10)
        ):
            position.append(symbol)
    swing.sort(key=lambda symbol: (-(stocks[symbol]["m1"] or 0), symbol))
    position.sort(key=lambda symbol: (-stocks[symbol]["nel_days"]["days"], symbol))
    return {
        "date": stamp,
        "industries": ranks,
        "stocks": stocks,
        "swing": swing,
        "position": position,
    }


def write_research(output_dir: Path, download: bool = True) -> Path:
    payload = build(output_dir, download=download)
    path = output_dir / "research.json"
    path.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    print(f"Research: {len(payload.get('stocks', {}))} names, {len(payload.get('swing', []))} swing, {len(payload.get('position', []))} position", flush=True)
    return path


def load_research(output_dir: Path) -> dict:
    path = output_dir / "research.json"
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return build(output_dir, download=False)


if __name__ == "__main__":
    write_research(PROJECT_DIR / "outputs")
