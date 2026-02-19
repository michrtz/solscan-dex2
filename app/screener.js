"use client";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";

// ─── Known Solana token addresses ────────────────────────────────────────────
const SOLANA_TOKENS = [
  "So11111111111111111111111111111111111111112",
  "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
  "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R",
  "orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE",
  "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3",
  "jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL",
  "TNSRxcUxoT9xBG3de7PiJyTDYu7kskLqcpddxnEJAS6",
  "85VBFQZC9TZkfaptBWjvUw7YbZjy52A6mjtPGjstQAmQ",
  "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
  "7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr",
  "rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof",
  "hntyVP6YFm1Hg25TN9WGLqM12b8TQmcknKrdu1oxWux",
  "DRIFT9GFe31BQAQ7rqZ42Fv4hT5EBms62viMKLqiXBe6",
  "KMNo3nJsBXfcpJTVhZcXLW7RmTwTt4GVFE7suUBo9sS",
];

const SEARCH_QUERIES = ["BONK SOL", "WIF SOL", "POPCAT SOL", "BOME SOL", "SLERF SOL", "SAMO SOL"];

// ─── Formatters ──────────────────────────────────────────────────────────────
function fmt(n) {
  if (n == null || isNaN(n)) return "—";
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(2)}K`;
  return `$${n.toFixed(2)}`;
}

function fmtPrice(n) {
  if (n == null || isNaN(n)) return "—";
  if (n < 0.00001) return `$${n.toExponential(2)}`;
  if (n < 0.01) return `$${n.toFixed(8)}`;
  if (n < 1) return `$${n.toFixed(6)}`;
  if (n < 100) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(2)}`;
}

function fmtPct(n) {
  if (n == null || isNaN(n)) return "—";
  const sign = n >= 0 ? "+" : "";
  return `${sign}${n.toFixed(2)}%`;
}

function fmtNum(n) {
  if (n == null || isNaN(n)) return "—";
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return n.toString();
}

function timeAgo(ts) {
  if (!ts) return "—";
  const d = Math.floor((Date.now() - ts) / 86400000);
  if (d > 365) return `${Math.floor(d / 365)}y`;
  if (d > 30) return `${Math.floor(d / 30)}mo`;
  if (d > 0) return `${d}d`;
  const h = Math.floor((Date.now() - ts) / 3600000);
  return h > 0 ? `${h}h` : "<1h";
}

// ─── Parse pair from DexScreener ─────────────────────────────────────────────
function parsePair(pair) {
  const buys = pair.txns?.h24?.buys || 0;
  const sells = pair.txns?.h24?.sells || 0;
  const v24 = pair.volume?.h24 || 0;
  const v6 = pair.volume?.h6 || 0;
  const v1 = pair.volume?.h1 || 0;
  const r24 = v24 / 24;
  const r6 = v6 / 6;
  const volGrowth = r24 > 0 ? ((r6 - r24) / r24) * 100 : 0;

  return {
    id: pair.pairAddress,
    pairAddress: pair.pairAddress,
    name: pair.baseToken?.name || "Unknown",
    symbol: pair.baseToken?.symbol || "???",
    pair: `${pair.baseToken?.symbol || "?"}/${pair.quoteToken?.symbol || "?"}`,
    address: pair.baseToken?.address || "",
    price: parseFloat(pair.priceUsd) || 0,
    mcap: pair.marketCap || pair.fdv || 0,
    vol24h: v24,
    vol6h: v6,
    vol1h: v1,
    liq: pair.liquidity?.usd || 0,
    change1h: pair.priceChange?.h1 || 0,
    change6h: pair.priceChange?.h6 || 0,
    change24h: pair.priceChange?.h24 || 0,
    buys,
    sells,
    txns: buys + sells,
    volGrowth,
    chain: "solana",
    dex: pair.dexId || "unknown",
    url: pair.url || `https://dexscreener.com/solana/${pair.pairAddress}`,
    createdAt: pair.pairCreatedAt,
    imageUrl: pair.info?.imageUrl || null,
  };
}

// ─── Components ──────────────────────────────────────────────────────────────

function Sparkline({ positive, width = 80, height = 28 }) {
  const points = useMemo(() => {
    const pts = [];
    let y = height / 2;
    const trend = positive ? -0.3 : 0.3;
    for (let i = 0; i < 20; i++) {
      y += trend + (Math.random() - 0.5) * 5;
      y = Math.max(3, Math.min(height - 3, y));
      pts.push(`${(i / 19) * width},${y}`);
    }
    return pts.join(" ");
  }, [positive, width, height]);
  const c = positive ? "#00e99b" : "#ff4d6a";
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <linearGradient id={`sp-${positive}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={c} stopOpacity="0.3" />
          <stop offset="100%" stopColor={c} stopOpacity="1" />
        </linearGradient>
      </defs>
      <polyline points={points} fill="none" stroke={`url(#sp-${positive})`} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChangeBadge({ value }) {
  if (value == null || isNaN(value)) return <span style={{ color: "var(--text-muted)", fontSize: 13 }}>—</span>;
  const pos = value >= 0;
  return (
    <span style={{ color: pos ? "var(--green)" : "var(--red)", fontWeight: 600, fontSize: 13, fontFamily: "var(--mono)" }}>
      {fmtPct(value)}
    </span>
  );
}

function VolGrowthBar({ value }) {
  if (value == null || isNaN(value)) return <span style={{ color: "var(--text-muted)", fontSize: 12 }}>—</span>;
  const pos = value >= 0;
  const w = Math.min(Math.abs(value), 200) / 2;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div style={{ width: 60, height: 6, borderRadius: 3, background: "#1a1f2e", overflow: "hidden", position: "relative" }}>
        <div style={{
          position: "absolute", left: pos ? "50%" : `${50 - w}%`,
          width: `${w}%`, height: "100%", borderRadius: 3,
          background: pos ? "linear-gradient(90deg, #00e99b, #00c9ff)" : "linear-gradient(90deg, #ff4d6a, #ff8a3d)",
          transition: "width 0.5s",
        }} />
      </div>
      <span style={{ fontSize: 12, fontWeight: 600, color: pos ? "var(--green)" : "var(--red)", fontFamily: "var(--mono)", minWidth: 55 }}>
        {fmtPct(value)}
      </span>
    </div>
  );
}

function TxnBar({ buys, sells }) {
  const total = (buys || 0) + (sells || 0);
  const bp = total ? (buys / total) * 100 : 50;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 90 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontFamily: "var(--mono)" }}>
        <span style={{ color: "var(--green)" }}>{fmtNum(buys)}</span>
        <span style={{ color: "var(--red)" }}>{fmtNum(sells)}</span>
      </div>
      <div style={{ display: "flex", height: 4, borderRadius: 2, overflow: "hidden" }}>
        <div style={{ width: `${bp}%`, background: "var(--green)", borderRadius: "2px 0 0 2px", transition: "width 0.5s" }} />
        <div style={{ width: `${100 - bp}%`, background: "var(--red)", borderRadius: "0 2px 2px 0", transition: "width 0.5s" }} />
      </div>
    </div>
  );
}

function StarBtn({ active, onClick }) {
  return (
    <button onClick={(e) => { e.stopPropagation(); onClick(); }} style={{
      background: "none", border: "none", cursor: "pointer", padding: 4, fontSize: 16,
      color: active ? "var(--yellow)" : "#3a4057",
      transition: "all 0.2s",
      transform: active ? "scale(1.15)" : "scale(1)",
      filter: active ? "drop-shadow(0 0 6px rgba(251,191,36,0.5))" : "none",
    }} title={active ? "Remove" : "Add to watchlist"}>
      {active ? "★" : "☆"}
    </button>
  );
}

function TokenAvatar({ token, size = 30 }) {
  const [imgErr, setImgErr] = useState(false);
  if (token.imageUrl && !imgErr) {
    return <img src={token.imageUrl} alt="" style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} onError={() => setImgErr(true)} />;
  }
  const hue = (token.symbol || "").charCodeAt(0) * 7 % 360;
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", flexShrink: 0,
      background: `linear-gradient(135deg, hsl(${hue}, 65%, 50%), hsl(${(hue + 70) % 360}, 65%, 40%))`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontWeight: 800, fontSize: size * 0.4, color: "#fff",
    }}>
      {(token.symbol || "?").charAt(0)}
    </div>
  );
}

function SkeletonRow() {
  return (
    <tr>
      {Array.from({ length: 12 }).map((_, i) => (
        <td key={i} style={{ padding: "14px 12px" }}>
          <div style={{
            height: 14, borderRadius: 4, width: i === 1 ? 100 : 60,
            background: "linear-gradient(90deg, #111530 25%, #1a1f3a 50%, #111530 75%)",
            backgroundSize: "200% 100%",
            animation: "shimmer 1.5s infinite",
          }} />
        </td>
      ))}
    </tr>
  );
}

// ─── Token Detail Modal ──────────────────────────────────────────────────────
function TokenDetail({ token, onClose, isWatched, onToggleWatch }) {
  if (!token) return null;
  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)",
      backdropFilter: "blur(10px)", display: "flex", alignItems: "center",
      justifyContent: "center", zIndex: 1000, animation: "fadeIn 0.2s ease",
    }}>
      <div onClick={(e) => e.stopPropagation()} style={{
        background: "linear-gradient(150deg, #12162b, #0d1020)",
        border: "1px solid var(--border-light)", borderRadius: 16, padding: 28,
        width: "92%", maxWidth: 540,
        boxShadow: "0 25px 80px rgba(0,0,0,0.7), 0 0 60px rgba(0,233,155,0.04)",
        maxHeight: "90vh", overflowY: "auto",
      }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <TokenAvatar token={token} size={40} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 20, color: "var(--text-primary)" }}>{token.name}</div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{token.symbol} · {token.dex} · {timeAgo(token.createdAt)} old</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
            <StarBtn active={isWatched} onClick={onToggleWatch} />
            <button onClick={onClose} style={{
              background: "#1a1f35", border: "1px solid #2a3050", borderRadius: 8,
              color: "var(--text-secondary)", cursor: "pointer", padding: "4px 10px", fontSize: 18,
            }}>×</button>
          </div>
        </div>

        {/* Price */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 30, fontWeight: 800, fontFamily: "var(--mono)", color: "var(--text-primary)" }}>{fmtPrice(token.price)}</div>
          <div style={{ display: "flex", gap: 20, marginTop: 10 }}>
            {[["1h", token.change1h], ["6h", token.change6h], ["24h", token.change24h]].map(([l, v]) => (
              <div key={l}>
                <div style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 3 }}>{l}</div>
                <ChangeBadge value={v} />
              </div>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
          {[
            ["Market Cap", fmt(token.mcap)], ["Volume 24h", fmt(token.vol24h)],
            ["Volume 6h", fmt(token.vol6h)], ["Volume 1h", fmt(token.vol1h)],
            ["Liquidity", fmt(token.liq)], ["Vol Growth", fmtPct(token.volGrowth)],
            ["Buys 24h", fmtNum(token.buys)], ["Sells 24h", fmtNum(token.sells)],
          ].map(([l, v]) => (
            <div key={l} style={{ background: "var(--bg-card)", borderRadius: 10, padding: "10px 14px", border: "1px solid #171d38" }}>
              <div style={{ fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 3 }}>{l}</div>
              <div style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--mono)", color: "var(--text-secondary)" }}>{v}</div>
            </div>
          ))}
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 6, letterSpacing: 0.5 }}>Buy / Sell Ratio (24h)</div>
          <TxnBar buys={token.buys} sells={token.sells} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{
            background: "#0a0e1f", borderRadius: 8, padding: "8px 12px",
            fontSize: 11, color: "var(--text-dim)", fontFamily: "var(--mono)",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>CA: {token.address}</div>
          <a href={token.url} target="_blank" rel="noopener noreferrer" style={{
            display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            padding: "10px 16px", borderRadius: 10,
            background: "linear-gradient(135deg, #00e99b20, #00c9ff10)",
            border: "1px solid #00e99b30", color: "var(--green)",
            fontWeight: 600, fontSize: 13, textDecoration: "none", transition: "all 0.2s",
          }}>View on DexScreener ↗</a>
        </div>
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MAIN SCREENER
// ═════════════════════════════════════════════════════════════════════════════
export default function Screener() {
  const [tokens, setTokens] = useState([]);
  const [watchlist, setWatchlist] = useState(() => {
    if (typeof window !== "undefined") {
      try { return new Set(JSON.parse(localStorage.getItem("solscan-watchlist") || "[]")); } catch { return new Set(); }
    }
    return new Set();
  });
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [sortKey, setSortKey] = useState("vol24h");
  const [sortDir, setSortDir] = useState("desc");
  const [tab, setTab] = useState("all");
  const [selectedToken, setSelectedToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [searching, setSearching] = useState(false);
  const searchTimer = useRef(null);

  // Persist watchlist
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("solscan-watchlist", JSON.stringify([...watchlist]));
    }
  }, [watchlist]);

  // ─── Fetch data via our own API proxy ────────────────────────────
  const fetchTokens = useCallback(async () => {
    try {
      setError(null);
      const results = [];
      const seen = new Set();

      // 1. Fetch by known addresses
      const res1 = await fetch(`/api/dex?addresses=${SOLANA_TOKENS.join(",")}`);
      if (res1.ok) {
        const data = await res1.json();
        for (const p of (data.pairs || [])) {
          if (p.chainId === "solana" && p.baseToken?.address && !seen.has(p.baseToken.address)) {
            seen.add(p.baseToken.address);
            results.push(parsePair(p));
          }
        }
      }

      // 2. Search for more tokens
      for (const q of SEARCH_QUERIES) {
        try {
          const res = await fetch(`/api/dex?search=${encodeURIComponent(q)}`);
          if (res.ok) {
            const data = await res.json();
            for (const p of (data.pairs || [])) {
              if (p.baseToken?.address && !seen.has(p.baseToken.address)) {
                seen.add(p.baseToken.address);
                results.push(parsePair(p));
              }
            }
          }
        } catch {}
      }

      if (results.length > 0) {
        setTokens(results);
        setLastUpdate(new Date());
      } else if (tokens.length === 0) {
        throw new Error("No data");
      }
      setLoading(false);
    } catch (err) {
      setError("Gagal mengambil data. Coba refresh halaman.");
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTokens();
    const iv = setInterval(fetchTokens, 30000);
    return () => clearInterval(iv);
  }, [fetchTokens]);

  // ─── Live search ─────────────────────────────────────────────────
  const handleSearch = useCallback((val) => {
    setSearchInput(val);
    setSearch(val);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (val.length < 2) return;

    searchTimer.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/dex?search=${encodeURIComponent(val)}`);
        if (res.ok) {
          const data = await res.json();
          const seen = new Set(tokens.map((t) => t.address));
          const newTokens = [];
          for (const p of (data.pairs || [])) {
            if (p.baseToken?.address && !seen.has(p.baseToken.address)) {
              seen.add(p.baseToken.address);
              newTokens.push(parsePair(p));
            }
          }
          if (newTokens.length) setTokens((prev) => [...prev, ...newTokens]);
        }
      } catch {}
      setSearching(false);
    }, 500);
  }, [tokens]);

  const toggleWatch = useCallback((id) => {
    setWatchlist((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }, []);

  const handleSort = (key) => {
    if (sortKey === key) setSortDir((d) => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  };

  const filtered = useMemo(() => {
    let list = [...tokens];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((t) => t.name.toLowerCase().includes(q) || t.symbol.toLowerCase().includes(q) || t.address.toLowerCase().includes(q));
    }
    if (tab === "watchlist") list = list.filter((t) => watchlist.has(t.id));
    else if (tab === "gainers") list = list.filter((t) => t.change24h > 0);
    else if (tab === "losers") list = list.filter((t) => t.change24h < 0);

    if (tab === "gainers") list.sort((a, b) => b.change24h - a.change24h);
    else if (tab === "losers") list.sort((a, b) => a.change24h - b.change24h);
    else if (tab === "volume") list.sort((a, b) => b.volGrowth - a.volGrowth);
    else {
      const m = sortDir === "asc" ? 1 : -1;
      list.sort((a, b) => ((a[sortKey] || 0) - (b[sortKey] || 0)) * m);
    }
    return list;
  }, [tokens, search, tab, watchlist, sortKey, sortDir]);

  // ─── Render ──────────────────────────────────────────────────────
  const SortH = ({ label, field }) => {
    const active = sortKey === field && !["gainers", "losers", "volume"].includes(tab);
    return (
      <th onClick={() => handleSort(field)} style={{
        padding: "10px 12px", textAlign: "right", fontSize: 11,
        textTransform: "uppercase", letterSpacing: 0.8, cursor: "pointer",
        color: active ? "var(--green)" : "var(--text-muted)", fontWeight: 600,
        whiteSpace: "nowrap", userSelect: "none",
        borderBottom: "1px solid var(--border)", position: "sticky", top: 0,
        background: "var(--bg-secondary)", zIndex: 2,
      }}>
        {label} {active ? (sortDir === "desc" ? "↓" : "↑") : ""}
      </th>
    );
  };

  const tabs = [
    { k: "all", l: "All Tokens", i: "" },
    { k: "watchlist", l: `Watchlist${watchlist.size ? ` (${watchlist.size})` : ""}`, i: "★ " },
    { k: "gainers", l: "Gainers", i: "🚀 " },
    { k: "losers", l: "Losers", i: "📉 " },
    { k: "volume", l: "Vol Growth", i: "📊 " },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(180deg, #080b18, #0a0e1f)" }}>
      {/* HEADER */}
      <header style={{
        padding: "14px 24px", borderBottom: "1px solid var(--border)",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexWrap: "wrap", gap: 12,
        background: "linear-gradient(180deg, #0d1128, var(--bg-secondary))",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "linear-gradient(135deg, var(--green), var(--blue))",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontWeight: 800, fontSize: 17, color: "#080b18",
            boxShadow: "0 0 20px rgba(0,233,155,0.2)",
          }}>S</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 18, color: "var(--text-primary)", letterSpacing: -0.5 }}>
              SolScan<span style={{ color: "var(--green)" }}>DEX</span>
            </div>
            <div style={{ fontSize: 11, color: "var(--text-dim)" }}>Solana DEX Screener · Live Data</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          {lastUpdate && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "var(--text-muted)" }}>
              <div style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--green)", animation: "pulse 2s infinite", boxShadow: "0 0 8px rgba(0,233,155,0.5)" }} />
              Live · {lastUpdate.toLocaleTimeString()}
            </div>
          )}
          <div style={{ fontSize: 11, color: "var(--text-dim)", padding: "4px 10px", borderRadius: 6, background: "var(--bg-card)", border: "1px solid #171d38" }}>
            {tokens.length} tokens
          </div>
          <div style={{ position: "relative" }}>
            <input
              type="text" placeholder="Search token or paste CA..."
              value={searchInput} onChange={(e) => handleSearch(e.target.value)}
              style={{
                background: "var(--bg-card)", border: "1px solid #1a2040", borderRadius: 10,
                padding: "8px 14px 8px 34px", color: "var(--text-primary)", fontSize: 13,
                width: 260, outline: "none", fontFamily: "var(--sans)", transition: "border-color 0.2s",
              }}
              onFocus={(e) => (e.target.style.borderColor = "#00e99b40")}
              onBlur={(e) => (e.target.style.borderColor = "#1a2040")}
            />
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", fontSize: 14, color: "var(--text-dim)" }}>
              {searching ? <span style={{ display: "inline-block", animation: "spin 1s linear infinite" }}>⟳</span> : "🔍"}
            </span>
          </div>
        </div>
      </header>

      {/* TABS */}
      <nav style={{ padding: "10px 24px", display: "flex", gap: 6, borderBottom: "1px solid var(--border)", overflowX: "auto" }}>
        {tabs.map((t) => (
          <button key={t.k} onClick={() => setTab(t.k)} style={{
            padding: "7px 16px", borderRadius: 8, border: "none", cursor: "pointer",
            fontSize: 13, fontWeight: 600, whiteSpace: "nowrap",
            color: tab === t.k ? "var(--text-primary)" : "var(--text-muted)",
            background: tab === t.k ? "linear-gradient(135deg, #1a2245, #161d3a)" : "transparent",
            boxShadow: tab === t.k ? "0 0 12px rgba(0,233,155,0.08), inset 0 1px 0 rgba(255,255,255,0.04)" : "none",
            transition: "all 0.2s",
          }}>{t.i}{t.l}</button>
        ))}
      </nav>

      {/* ERROR */}
      {error && (
        <div style={{
          margin: "16px 24px", padding: "14px 20px",
          background: "#1a0a0e", border: "1px solid #3d1520", borderRadius: 12,
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <span style={{ color: "#ff6b8a", fontSize: 13 }}>⚠️ {error}</span>
          <button onClick={fetchTokens} style={{
            background: "#2d1018", border: "1px solid #4d1828", borderRadius: 8,
            padding: "6px 14px", color: "#ff8a9e", fontSize: 12, fontWeight: 600, cursor: "pointer",
          }}>Retry</button>
        </div>
      )}

      {/* TABLE */}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1100 }}>
          <thead>
            <tr>
              <th style={{ padding: "10px 8px 10px 16px", width: 40, borderBottom: "1px solid var(--border)", position: "sticky", top: 0, background: "var(--bg-secondary)", zIndex: 2 }} />
              <th style={{ padding: "10px 12px", textAlign: "left", fontSize: 11, textTransform: "uppercase", letterSpacing: 0.8, color: "var(--text-muted)", fontWeight: 600, borderBottom: "1px solid var(--border)", position: "sticky", top: 0, background: "var(--bg-secondary)", zIndex: 2 }}>Token</th>
              <SortH label="Price" field="price" />
              <SortH label="1h" field="change1h" />
              <SortH label="6h" field="change6h" />
              <SortH label="24h" field="change24h" />
              <th style={{ padding: "10px 8px", textAlign: "center", fontSize: 11, textTransform: "uppercase", letterSpacing: 0.8, color: "var(--text-muted)", fontWeight: 600, borderBottom: "1px solid var(--border)", position: "sticky", top: 0, background: "var(--bg-secondary)", zIndex: 2 }}>Chart</th>
              <SortH label="Volume 24h" field="vol24h" />
              <SortH label="Vol Growth" field="volGrowth" />
              <SortH label="Liquidity" field="liq" />
              <SortH label="MCap" field="mcap" />
              <th style={{ padding: "10px 12px", textAlign: "center", fontSize: 11, textTransform: "uppercase", letterSpacing: 0.8, color: "var(--text-muted)", fontWeight: 600, borderBottom: "1px solid var(--border)", position: "sticky", top: 0, background: "var(--bg-secondary)", zIndex: 2 }}>Txns (B/S)</th>
            </tr>
          </thead>
          <tbody>
            {loading ? Array.from({ length: 10 }).map((_, i) => <SkeletonRow key={i} />) : filtered.length === 0 ? (
              <tr><td colSpan={12} style={{ textAlign: "center", padding: 60, color: "var(--text-dim)", fontSize: 14 }}>
                {tab === "watchlist" ? "Watchlist kosong. Klik ☆ untuk menambahkan." : search ? `"${search}" tidak ditemukan.` : "Tidak ada data."}
              </td></tr>
            ) : filtered.map((t, idx) => (
              <tr key={t.id} onClick={() => setSelectedToken(t)} style={{
                cursor: "pointer", borderBottom: "1px solid #0e1228", transition: "background 0.15s",
                animation: `slideUp 0.25s ease ${Math.min(idx * 0.02, 0.5)}s both`,
              }}>
                <td style={{ padding: "10px 8px 10px 16px", textAlign: "center" }}>
                  <StarBtn active={watchlist.has(t.id)} onClick={() => toggleWatch(t.id)} />
                </td>
                <td style={{ padding: "10px 12px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <TokenAvatar token={t} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.symbol}</div>
                      <div style={{ fontSize: 11, color: "var(--text-dim)", whiteSpace: "nowrap" }}>{t.pair} · {t.dex}</div>
                    </div>
                  </div>
                </td>
                <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "var(--mono)", fontWeight: 600, fontSize: 13, color: "var(--text-primary)" }}>{fmtPrice(t.price)}</td>
                <td style={{ padding: "10px 12px", textAlign: "right" }}><ChangeBadge value={t.change1h} /></td>
                <td style={{ padding: "10px 12px", textAlign: "right" }}><ChangeBadge value={t.change6h} /></td>
                <td style={{ padding: "10px 12px", textAlign: "right" }}><ChangeBadge value={t.change24h} /></td>
                <td style={{ padding: "10px 8px", textAlign: "center" }}><Sparkline positive={t.change24h >= 0} /></td>
                <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "var(--mono)", fontWeight: 500, fontSize: 13, color: "var(--text-secondary)" }}>{fmt(t.vol24h)}</td>
                <td style={{ padding: "10px 12px" }}><VolGrowthBar value={t.volGrowth} /></td>
                <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "var(--mono)", fontWeight: 500, fontSize: 13, color: "var(--text-secondary)" }}>{fmt(t.liq)}</td>
                <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "var(--mono)", fontWeight: 500, fontSize: 13, color: "var(--text-secondary)" }}>{fmt(t.mcap)}</td>
                <td style={{ padding: "10px 12px" }}><TxnBar buys={t.buys} sells={t.sells} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* FOOTER */}
      <footer style={{
        padding: "14px 24px", borderTop: "1px solid var(--border)",
        display: "flex", justifyContent: "space-between", fontSize: 11,
        color: "#2e3555", flexWrap: "wrap", gap: 8,
      }}>
        <span>Showing {filtered.length} of {tokens.length} tokens on Solana</span>
        <span>Powered by DexScreener API · Auto-refresh 30s</span>
      </footer>

      {selectedToken && (
        <TokenDetail token={selectedToken} onClose={() => setSelectedToken(null)}
          isWatched={watchlist.has(selectedToken.id)} onToggleWatch={() => toggleWatch(selectedToken.id)} />
      )}
    </div>
  );
}
