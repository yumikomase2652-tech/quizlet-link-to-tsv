function sanitizeCell(value) {
  return String(value ?? "")
    .replace(/\t/g, "    ")
    .replace(/\r?\n/g, "<br>");
}

function getPlainText(side) {
  const media = Array.isArray(side?.media) ? side.media : [];
  return media
    .map((item) => item && typeof item === "object" ? item.plainText || "" : "")
    .filter(Boolean)
    .join("\n")
    .trim();
}

function looksLikeStudiableItems(value) {
  return Array.isArray(value) &&
    value.length > 0 &&
    value.some((item) =>
      Array.isArray(item?.cardSides) &&
      item.cardSides.some((side) =>
        side?.label === "word" || side?.label === "definition"
      )
    );
}

function findStudiableItems(root) {
  const seen = new Set();

  function walk(value) {
    if (!value || typeof value !== "object") return null;
    if (seen.has(value)) return null;
    seen.add(value);

    if (looksLikeStudiableItems(value)) return value;
    if (looksLikeStudiableItems(value.studiableItems)) {
      return value.studiableItems;
    }

    for (const child of Object.values(value)) {
      const found = walk(child);
      if (found) return found;
    }
    return null;
  }

  return walk(root);
}

function decodeHtmlEntities(text) {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function extractNextData(html) {
  const match = html.match(
    /<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i
  );
  if (!match) {
    throw new Error("Quizletページ内に __NEXT_DATA__ が見つかりませんでした。");
  }
  return JSON.parse(decodeHtmlEntities(match[1].trim()));
}

function extractRows(nextData) {
  const pageProps = nextData?.props?.pageProps;
  if (!pageProps) {
    throw new Error("Quizletページの pageProps が見つかりませんでした。");
  }

  const candidates = [pageProps];

  for (const key of ["dehydratedReduxStateKey", "dehydratedState"]) {
    const value = pageProps[key];
    if (typeof value === "string") {
      try {
        candidates.push(JSON.parse(value));
      } catch {
        // 別の候補を探します。
      }
    } else if (value && typeof value === "object") {
      candidates.push(value);
    }
  }

  let items = null;
  for (const candidate of candidates) {
    items = findStudiableItems(candidate);
    if (items) break;
  }

  if (!items) {
    throw new Error("カード本体（studiableItems）が見つかりませんでした。");
  }

  const rows = [];
  for (const item of items) {
    let front = "";
    let back = "";

    for (const side of item.cardSides || []) {
      const text = getPlainText(side);
      if (side.label === "word") front = text;
      if (side.label === "definition") back = text;
    }

    if (front || back) {
      rows.push([sanitizeCell(front), sanitizeCell(back)]);
    }
  }

  if (!rows.length) {
    throw new Error("用語と定義を抽出できませんでした。");
  }

  const title =
    pageProps.setTitle ||
    pageProps.set?.title ||
    pageProps.title ||
    "quizlet_cards";

  return { rows, title };
}

function safeFilename(name) {
  return String(name || "quizlet_cards")
    .replace(/[\\/:*?"<>|]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100) || "quizlet_cards";
}

async function fetchQuizletPage(inputUrl) {
  let url;
  try {
    url = new URL(inputUrl);
  } catch {
    throw new Error("URLの形式が正しくありません。");
  }

  const hostname = url.hostname.toLowerCase();
  if (hostname !== "quizlet.com" && !hostname.endsWith(".quizlet.com")) {
    throw new Error("quizlet.com のURLを入力してください。");
  }

  const response = await fetch(url, {
    redirect: "follow",
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) " +
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36",
      "Accept":
        "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "ja,en-US;q=0.9,en;q=0.8",
      "Cache-Control": "no-cache",
      "Pragma": "no-cache"
    }
  });

  if (!response.ok) {
    throw new Error(`Quizletの取得に失敗しました（HTTP ${response.status}）。`);
  }

  const html = await response.text();

  if (
    /cloudflare|captcha|verify you are human|セキュリティーチェック/i.test(html) &&
    !html.includes("__NEXT_DATA__")
  ) {
    throw new Error("Quizlet側のセキュリティーチェックに止められました。");
  }

  return html;
}

export default {
  async fetch(request) {
    if (request.method !== "POST") {
      return Response.json(
        { error: "POSTのみ対応しています。" },
        { status: 405, headers: { Allow: "POST" } }
      );
    }

    try {
      const { url = "" } = await request.json();
      if (!String(url).trim()) {
        throw new Error("QuizletのURLを入力してください。");
      }

      const html = await fetchQuizletPage(String(url).trim());
      const nextData = extractNextData(html);
      const { rows, title } = extractRows(nextData);

      const tsv = "\uFEFF" + rows.map(([a, b]) => `${a}\t${b}`).join("\n");
      const filename = `${safeFilename(title)}.tsv`;

      return new Response(tsv, {
        status: 200,
        headers: {
          "Content-Type": "text/tab-separated-values; charset=utf-8",
          "Content-Disposition":
            `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
          "X-Card-Count": String(rows.length),
          "Cache-Control": "no-store"
        }
      });
    } catch (error) {
      return Response.json(
        { error: error?.message || "変換に失敗しました。" },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }
  }
};
