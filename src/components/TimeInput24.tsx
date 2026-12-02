import React from 'react';
import { Clock } from 'lucide-react';

interface TimeInput24Props {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  maxTime?: string;
  className?: string;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const BASE_MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

export function TimeInput24({
  id,
  value,
  onChange,
  disabled = false,
  maxTime,
  className = '',
}: TimeInput24Props) {
  const parts = value ? value.split(':') : [];
  const rawHour = parts[0] && HOURS.includes(parts[0]) ? parts[0] : '';
  const rawMinute =
    parts[1] && /^\d{2}$/.test(parts[1]) && Number(parts[1]) >= 0 && Number(parts[1]) <= 59
      ? parts[1]
      : '';

  let maxHour: number | null = null;
  let maxMinute: number | null = null;
  if (maxTime && /^\d{2}:\d{2}$/.test(maxTime)) {
    const [mh, mm] = maxTime.split(':').map(Number);
    if (!Number.isNaN(mh) && !Number.isNaN(mm)) {
      maxHour = mh;
      maxMinute = mm;
    }
  }

  const minuteOptions =
    rawMinute && !BASE_MINUTES.includes(rawMinute)
      ? [...BASE_MINUTES, rawMinute].sort()
      : BASE_MINUTES;

  const isHourDisabled = (h: string): boolean => {
    if (maxHour === null) return false;
    return Number(h) > maxHour;
  };

  const isMinuteDisabled = (m: string): boolean => {
    if (maxHour === null || maxMinute === null || !rawHour) return false;
    const hNum = Number(rawHour);
    if (hNum > maxHour) return true;
    if (hNum === maxHour) return Number(m) > maxMinute;
    return false;
  };

  const handleHourChange = (nextHour: string) => {
    if (!nextHour) {
      onChange('');
      return;
    }
    if (isHourDisabled(nextHour)) return;
    let nextMin = rawMinute || '00';
    if (maxHour !== null && maxMinute !== null && Number(nextHour) === maxHour && Number(nextMin) > maxMinute) {
      nextMin = String(maxMinute).padStart(2, '0');
    }
    onChange(`${nextHour}:${nextMin}`);
  };

  const handleMinuteChange = (nextMinute: string) => {
    if (!nextMinute) {
      onChange('');
      return;
    }
    if (isMinuteDisabled(nextMinute)) return;
    onChange(`${rawHour || '09'}:${nextMinute}`);
  };

  return (
    <div
      className={`w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono text-[#1C1917] flex items-center justify-between gap-1.5 focus-within:bg-white focus-within:border-[#9A3412] transition-colors ${
        disabled ? 'opacity-70 pointer-events-none' : ''
      } ${className}`}
    >
      <div className="flex items-center gap-1 flex-1 min-w-0">
        <select
          id={id}
          aria-label="Jam (format 24 jam)"
          disabled={disabled}
          value={rawHour}
          onChange={(e) => handleHourChange(e.target.value)}
          className="bg-transparent text-sm font-mono text-[#1C1917] focus:outline-none py-1.5 cursor-pointer"
        >
          <option value="">--</option>
          {HOURS.map((h) => {
            const hourDisabled = isHourDisabled(h);
            return (
              <option key={h} value={h} disabled={hourDisabled}>
                {h}
              </option>
            );
          })}
        </select>
        <span className="text-[#78716C] font-semibold select-none">:</span>
        <select
          aria-label="Menit"
          disabled={disabled}
          value={rawMinute}
          onChange={(e) => handleMinuteChange(e.target.value)}
          className="bg-transparent text-sm font-mono text-[#1C1917] focus:outline-none py-1.5 cursor-pointer"
        >
          <option value="">--</option>
          {minuteOptions.map((m) => {
            const minDisabled = isMinuteDisabled(m);
            return (
              <option key={m} value={m} disabled={minDisabled}>
                {m}
              </option>
            );
          })}
        </select>
      </div>
      <Clock className="w-4 h-4 text-[#78716C] shrink-0" aria-hidden="true" />
    </div>
  );
}
