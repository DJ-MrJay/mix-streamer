import { Readable } from "node:stream";
import { NextRequest } from "next/server";
import { getContentType } from "@/lib/audio-files";
import { getDrive } from "@/lib/google-drive";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 60;
const MAX_RATE_LIMIT_ENTRIES = 10_000;
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

const getRequestKey = (request: NextRequest) => {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");

  return forwardedFor?.split(",")[0]?.trim() || realIp || "unknown";
};

const pruneRateLimitMap = (now: number) => {
  for (const [key, entry] of rateLimitMap) {
    if (entry.resetAt <= now) {
      rateLimitMap.delete(key);
    }
  }

  while (rateLimitMap.size >= MAX_RATE_LIMIT_ENTRIES) {
    const oldestKey = rateLimitMap.keys().next().value;

    if (oldestKey === undefined) break;
    rateLimitMap.delete(oldestKey);
  }
};

const enforceRateLimit = (request: NextRequest) => {
  const key = getRequestKey(request);
  const now = Date.now();

  if (rateLimitMap.size >= MAX_RATE_LIMIT_ENTRIES) {
    pruneRateLimitMap(now);
  }

  const entry = rateLimitMap.get(key);

  if (!entry || entry.resetAt <= now) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }

  entry.count += 1;
  return true;
};

const getAllowedOrigin = (request: NextRequest) => {
  const origin = request.headers.get("origin");

  if (!origin) {
    return null;
  }

  try {
    const parsedOrigin = new URL(origin);
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.SITE_URL;
    const allowedOrigins = new Set<string>([
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:3001",
      "http://127.0.0.1:3001",
    ]);

    if (siteUrl) {
      allowedOrigins.add(new URL(siteUrl).origin);
    }

    return allowedOrigins.has(parsedOrigin.origin) ? parsedOrigin.origin : null;
  } catch {
    return null;
  }
};

const addCorsHeaders = (headers: Headers, request: NextRequest) => {
  const allowedOrigin = getAllowedOrigin(request);

  if (allowedOrigin) {
    headers.set("Access-Control-Allow-Origin", allowedOrigin);
  }

  headers.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Range, Content-Type");
  headers.set("Vary", "Origin");
};

type AudioFileDetails = {
  fileId: string;
  fileName: string;
  fileSize: number;
  contentType: string;
};

type DriveFileLookupResult = {
  data: { drive_file_id: string; published: boolean } | null;
  error: { message: string } | null;
};

type MixDriveLookupTable = {
  select: (columns: "drive_file_id, published") => {
    eq: (
      column: "id" | "published",
      value: string | boolean,
    ) => {
      eq: (
        column: "id" | "published",
        value: string | boolean,
      ) => {
        single: () => PromiseLike<DriveFileLookupResult>;
      };
    };
  };
};

const getContentDisposition = (fileName: string, isDownload: boolean) => {
  const fallbackFileName =
    fileName
      .replace(/[\r\n"]/g, "")
      .replace(/[\\/]/g, "-")
      .trim() || "mix";
  const disposition = isDownload ? "attachment" : "inline";

  return `${disposition}; filename="${fallbackFileName}"; filename*=UTF-8''${encodeURIComponent(fileName || fallbackFileName)}`;
};

const getAudioFileDetails = async (
  mixId: string,
): Promise<AudioFileDetails | null> => {
  const supabase = getSupabase();
  const drive = getDrive();
  const mixesTable = supabase.from("mixes") as unknown as MixDriveLookupTable;
  const { data: mix, error } = await mixesTable
    .select("drive_file_id, published")
    .eq("id", mixId)
    .eq("published", true)
    .single();

  if (error || !mix) {
    return null;
  }

  const fileMetadata = await drive.files.get({
    fileId: mix.drive_file_id,
    fields: "size, mimeType, name",
  });

  return {
    fileId: mix.drive_file_id,
    fileName: fileMetadata.data.name || "",
    fileSize: Number.parseInt(fileMetadata.data.size || "0", 10),
    contentType: getContentType(
      fileMetadata.data.name || "",
      fileMetadata.data.mimeType || "",
    ),
  };
};

const buildResponseHeaders = ({
  contentType,
  fileSize,
  start,
  end,
  isPartial,
  fileName,
  isDownload,
  request,
}: {
  contentType: string;
  fileSize: number;
  start: number;
  end: number;
  isPartial: boolean;
  fileName: string;
  isDownload: boolean;
  request: NextRequest;
}) => {
  const headers = new Headers();
  headers.set("Content-Type", contentType);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Length", String(end - start + 1));
  headers.set(
    "Content-Disposition",
    getContentDisposition(fileName, isDownload),
  );
  headers.set("Cache-Control", "no-store");
  addCorsHeaders(headers, request);

  if (isPartial) {
    headers.set("Content-Range", `bytes ${start}-${end}/${fileSize}`);
  }

  return headers;
};

const parseRange = (rangeHeader: string | null, fileSize: number) => {
  if (!rangeHeader) {
    return {
      start: 0,
      end: fileSize - 1,
      status: 200,
      isPartial: false,
    };
  }

  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());

  if (!match) {
    return null;
  }

  const [, startValue, endValue] = match;
  let start = startValue ? Number.parseInt(startValue, 10) : Number.NaN;
  let end = endValue ? Number.parseInt(endValue, 10) : fileSize - 1;

  if (!startValue && endValue) {
    const suffixLength = Number.parseInt(endValue, 10);

    if (Number.isNaN(suffixLength) || suffixLength <= 0) {
      return null;
    }

    start = Math.max(fileSize - suffixLength, 0);
    end = fileSize - 1;
  }

  if (
    Number.isNaN(start) ||
    Number.isNaN(end) ||
    start < 0 ||
    start >= fileSize
  ) {
    return null;
  }

  end = Math.min(end, fileSize - 1);

  if (end < start) {
    return null;
  }

  return {
    start,
    end,
    status: 206,
    isPartial: true,
  };
};

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    if (!enforceRateLimit(req)) {
      return new Response("Too many requests", {
        status: 429,
        headers: {
          "Retry-After": "60",
          "Cache-Control": "no-store",
        },
      });
    }

    const drive = getDrive();
    const params = await context.params;
    const fileDetails = await getAudioFileDetails(params.id);

    if (!fileDetails) {
      return new Response("Not found", { status: 404 });
    }

    if (fileDetails.fileSize <= 0) {
      return new Response("Stream unavailable", { status: 502 });
    }

    const range = parseRange(req.headers.get("range"), fileDetails.fileSize);
    const isDownload = req.nextUrl.searchParams.get("download") === "1";

    if (!range) {
      return new Response("Requested range not satisfiable", {
        status: 416,
        headers: {
          "Content-Range": `bytes */${fileDetails.fileSize}`,
        },
      });
    }

    const headers = buildResponseHeaders({
      contentType: fileDetails.contentType,
      fileSize: fileDetails.fileSize,
      start: range.start,
      end: range.end,
      isPartial: range.isPartial,
      fileName: fileDetails.fileName,
      isDownload,
      request: req,
    });

    const response = await drive.files.get(
      {
        fileId: fileDetails.fileId,
        alt: "media",
      },
      {
        responseType: "stream",
        retry: false,
        headers: range.isPartial
          ? { Range: `bytes=${range.start}-${range.end}` }
          : undefined,
      },
    );

    const upstream = response.data as Readable;
    const abortUpstream = () => upstream.destroy();
    const detachAbortListener = () =>
      req.signal.removeEventListener("abort", abortUpstream);

    upstream.once("end", detachAbortListener);
    upstream.once("close", detachAbortListener);

    if (req.signal.aborted) {
      abortUpstream();
    } else {
      req.signal.addEventListener("abort", abortUpstream, { once: true });
    }

    const stream = Readable.toWeb(upstream) as unknown as BodyInit;

    return new Response(stream, {
      status: range.status,
      headers,
    });
  } catch (error) {
    console.error("Stream error:", error);
    const upstreamError = error as {
      code?: number;
      response?: { status?: number };
    };
    const status =
      upstreamError.code === 403 || upstreamError.response?.status === 403
        ? 502
        : 500;
    const message =
      status === 502
        ? "The media file is temporarily unavailable because its storage provider rejected the download."
        : "Internal server error";

    return new Response(message, { status });
  }
}

export async function HEAD(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    if (!enforceRateLimit(req)) {
      return new Response(null, {
        status: 429,
        headers: {
          "Retry-After": "60",
          "Cache-Control": "no-store",
        },
      });
    }

    const params = await context.params;
    const fileDetails = await getAudioFileDetails(params.id);

    if (!fileDetails) {
      return new Response(null, { status: 404 });
    }

    if (fileDetails.fileSize <= 0) {
      return new Response(null, { status: 502 });
    }

    const range = parseRange(req.headers.get("range"), fileDetails.fileSize);
    const isDownload = req.nextUrl.searchParams.get("download") === "1";

    if (!range) {
      return new Response(null, {
        status: 416,
        headers: {
          "Content-Range": `bytes */${fileDetails.fileSize}`,
        },
      });
    }

    return new Response(null, {
      status: range.status,
      headers: buildResponseHeaders({
        contentType: fileDetails.contentType,
        fileSize: fileDetails.fileSize,
        start: range.start,
        end: range.end,
        isPartial: range.isPartial,
        fileName: fileDetails.fileName,
        isDownload,
        request: req,
      }),
    });
  } catch (error) {
    console.error("Stream head error:", error);
    return new Response(null, { status: 500 });
  }
}

// Handle OPTIONS requests for CORS preflight.
export async function OPTIONS(req: NextRequest) {
  const headers = new Headers();
  addCorsHeaders(headers, req);
  return new Response(null, { status: 204, headers });
}
