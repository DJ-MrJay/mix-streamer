const TIMESTAMP_PATTERN = /^(\d{1,3}):([0-5]\d)(?::([0-5]\d))?$/;
const TIMESTAMP_LINE_PATTERN =
  /^[[(]?(\d{1,3}:[0-5]\d(?::[0-5]\d)?)[)\]]?\s*(?:[-–—|]\s*)?(.+)$/;
const LIST_NUMBER_PREFIX = /^\d{1,3}[.)]\s+/;
const ARTIST_TITLE_SEPARATOR = /^(.+?)\s+[-–—]\s+(.+)$/;

export interface ParsedTracklistRow {
  position: number;
  title: string;
  artist: string | null;
  startTimeSeconds: number | null;
}

export interface TracklistParseResult {
  rows: ParsedTracklistRow[];
  errors: string[];
}

export const parseTimestamp = (value: string): number | null => {
  const match = value.trim().match(TIMESTAMP_PATTERN);

  if (!match) {
    return null;
  }

  const [, first, second, third] = match;

  if (third === undefined) {
    return Number(first) * 60 + Number(second);
  }

  return Number(first) * 3600 + Number(second) * 60 + Number(third);
};

export const formatTimestamp = (seconds: number | null): string => {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) {
    return "";
  }

  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds,
    ).padStart(2, "0")}`;
  }

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
};

const splitDigitGroups = (digits: string) => {
  if (digits.length <= 2) {
    return { hours: null, minutes: null, seconds: digits };
  }

  if (digits.length <= 4) {
    return {
      hours: null,
      minutes: digits.slice(0, -2),
      seconds: digits.slice(-2),
    };
  }

  return {
    hours: digits.slice(0, -4),
    minutes: digits.slice(-4, -2),
    seconds: digits.slice(-2),
  };
};

export const formatTypedDigits = (value: string): string => {
  const digits = value.replace(/\D/g, "");

  if (!digits) {
    return "";
  }

  const { hours, minutes, seconds } = splitDigitGroups(digits);

  if (hours !== null) {
    return `${Number(hours)}:${minutes}:${seconds}`;
  }

  if (minutes !== null) {
    return `${Number(minutes)}:${seconds}`;
  }

  return seconds;
};

export const normalizeTimestampInput = (value: string): string => {
  const trimmed = value.trim();

  if (!/^\d+$/.test(trimmed)) {
    return trimmed;
  }

  const { hours, minutes, seconds } = splitDigitGroups(trimmed);
  const paddedSeconds = seconds.padStart(2, "0");

  if (hours !== null) {
    return `${Number(hours)}:${minutes}:${paddedSeconds}`;
  }

  if (minutes !== null) {
    return `${Number(minutes)}:${paddedSeconds}`;
  }

  return `0:${paddedSeconds}`;
};

export const parseTracklistText = (
  text: string,
  durationSeconds?: number | null,
): TracklistParseResult => {
  const rows: ParsedTracklistRow[] = [];
  const errors: string[] = [];
  let previousStartTime: number | null = null;

  text.split(/\r?\n/).forEach((rawLine, lineIndex) => {
    const line = rawLine.trim();

    if (!line) {
      return;
    }

    const lineNumber = lineIndex + 1;
    const withoutNumbering = line.replace(LIST_NUMBER_PREFIX, "");
    const timestampMatch = withoutNumbering.match(TIMESTAMP_LINE_PATTERN);
    const startTimeSeconds = timestampMatch
      ? parseTimestamp(timestampMatch[1])
      : null;
    const content = (
      timestampMatch ? timestampMatch[2] : withoutNumbering
    ).trim();

    if (!content) {
      errors.push(`Line ${lineNumber}: missing track name.`);
      return;
    }

    if (timestampMatch && startTimeSeconds === null) {
      errors.push(
        `Line ${lineNumber}: invalid timestamp "${timestampMatch[1]}".`,
      );
      return;
    }

    if (startTimeSeconds !== null) {
      if (previousStartTime !== null && startTimeSeconds <= previousStartTime) {
        errors.push(
          `Line ${lineNumber}: start time ${formatTimestamp(
            startTimeSeconds,
          )} must be after the previous track (${formatTimestamp(
            previousStartTime,
          )}).`,
        );
        return;
      }

      if (durationSeconds && startTimeSeconds >= durationSeconds) {
        errors.push(
          `Line ${lineNumber}: start time ${formatTimestamp(
            startTimeSeconds,
          )} is beyond the mix duration (${formatTimestamp(durationSeconds)}).`,
        );
        return;
      }

      previousStartTime = startTimeSeconds;
    }

    const separatorMatch = content.match(ARTIST_TITLE_SEPARATOR);

    rows.push({
      position: rows.length + 1,
      artist: separatorMatch ? separatorMatch[1].trim() : null,
      title: separatorMatch ? separatorMatch[2].trim() : content,
      startTimeSeconds,
    });
  });

  if (!rows.length && !errors.length) {
    errors.push("Paste a tracklist with one track per line.");
  }

  return { rows, errors };
};
