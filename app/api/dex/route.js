export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const addresses = searchParams.get("addresses") || "";
  const search = searchParams.get("search") || "";

  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
  };

  try {
    let data = [];

    if (addresses) {
      // Fetch by token addresses
      const url = `https://api.dexscreener.com/tokens/v1/solana/${addresses}`;
      const res = await fetch(url, { next: { revalidate: 15 } });
      if (!res.ok) throw new Error(`DexScreener API error: ${res.status}`);
      const json = await res.json();
      data = Array.isArray(json) ? json : json.pairs || [];
    } else if (search) {
      // Search endpoint
      const url = `https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(search)}`;
      const res = await fetch(url, { next: { revalidate: 15 } });
      if (!res.ok) throw new Error(`DexScreener API error: ${res.status}`);
      const json = await res.json();
      data = json.pairs || [];
      // Filter Solana only
      data = data.filter((p) => p.chainId === "solana");
    }

    return Response.json({ pairs: data, timestamp: Date.now() }, { headers });
  } catch (err) {
    return Response.json(
      { error: err.message, pairs: [], timestamp: Date.now() },
      { status: 500, headers }
    );
  }
}
