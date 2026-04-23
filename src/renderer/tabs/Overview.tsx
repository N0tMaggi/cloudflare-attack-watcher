import React from "react";
import { motion } from "framer-motion";
import { Shield, Ban, Siren, Globe, Play, Square } from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";
import { ComposableMap, Geographies, Geography, ZoomableGroup } from "react-simple-maps";
import { format, subMinutes } from "date-fns";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import topology from "world-atlas/countries-110m.json";
import { useStore } from "../state/store";
import { useShallow } from "zustand/shallow";
import { StatCard } from "../components/StatCard";
import { EventRow } from "../components/EventRow";
import { invoke } from "../lib/api";
import { cn } from "../lib/cn";

const NUMERIC_TO_A2: Record<number, string> = {
  4:"AF",8:"AL",12:"DZ",20:"AD",24:"AO",28:"AG",31:"AZ",32:"AR",36:"AU",
  40:"AT",44:"BS",48:"BH",50:"BD",51:"AM",52:"BB",56:"BE",64:"BT",68:"BO",
  70:"BA",72:"BW",76:"BR",84:"BZ",90:"SB",96:"BN",100:"BG",104:"MM",
  108:"BI",112:"BY",116:"KH",120:"CM",124:"CA",132:"CV",140:"CF",144:"LK",
  148:"TD",152:"CL",156:"CN",158:"TW",170:"CO",174:"KM",178:"CG",180:"CD",
  188:"CR",191:"HR",192:"CU",196:"CY",203:"CZ",204:"BJ",208:"DK",212:"DM",
  214:"DO",218:"EC",222:"SV",226:"GQ",231:"ET",232:"ER",233:"EE",242:"FJ",
  246:"FI",250:"FR",262:"DJ",266:"GA",268:"GE",270:"GM",275:"PS",276:"DE",
  288:"GH",296:"KI",300:"GR",308:"GD",320:"GT",324:"GN",328:"GY",332:"HT",
  340:"HN",344:"HK",348:"HU",352:"IS",356:"IN",360:"ID",364:"IR",368:"IQ",
  372:"IE",376:"IL",380:"IT",384:"CI",388:"JM",392:"JP",398:"KZ",400:"JO",
  404:"KE",408:"KP",410:"KR",414:"KW",417:"KG",418:"LA",422:"LB",426:"LS",
  428:"LV",430:"LR",434:"LY",438:"LI",440:"LT",442:"LU",446:"MO",450:"MG",
  454:"MW",458:"MY",462:"MV",466:"ML",470:"MT",478:"MR",480:"MU",484:"MX",
  492:"MC",496:"MN",498:"MD",499:"ME",504:"MA",508:"MZ",512:"OM",516:"NA",
  520:"NR",524:"NP",528:"NL",548:"VU",554:"NZ",558:"NI",562:"NE",566:"NG",
  578:"NO",583:"FM",584:"MH",585:"PW",586:"PK",591:"PA",598:"PG",600:"PY",
  604:"PE",608:"PH",616:"PL",620:"PT",624:"GW",626:"TL",630:"PR",634:"QA",
  642:"RO",643:"RU",646:"RW",659:"KN",662:"LC",670:"VC",674:"SM",678:"ST",
  682:"SA",686:"SN",688:"RS",694:"SL",703:"SK",704:"VN",705:"SI",706:"SO",
  710:"ZA",716:"ZW",724:"ES",728:"SS",729:"SD",740:"SR",748:"SZ",752:"SE",
  756:"CH",760:"SY",762:"TJ",764:"TH",768:"TG",776:"TO",780:"TT",784:"AE",
  788:"TN",792:"TR",795:"TM",798:"TV",800:"UG",804:"UA",807:"MK",818:"EG",
  826:"GB",840:"US",854:"BF",858:"UY",860:"UZ",862:"VE",882:"WS",887:"YE",
  894:"ZM",
};

interface MapTooltip { a2: string; count: number; x: number; y: number }

function CountryAttackMap({ countryCounts }: { countryCounts: Record<string, number> }) {
  const [tip, setTip] = React.useState<MapTooltip | null>(null);
  const max = Math.max(1, ...Object.values(countryCounts));

  return (
    <div className="relative select-none" onMouseLeave={() => setTip(null)}>
      <ComposableMap
        projectionConfig={{ scale: 140 }}
        height={180}
        style={{ width: "100%", height: "auto" }}
      >
        <ZoomableGroup zoom={1}>
          <Geographies geography={topology as any}>
            {({ geographies }) =>
              geographies.map((geo) => {
                const a2 = NUMERIC_TO_A2[Number(geo.id)] ?? "";
                const count = a2 ? (countryCounts[a2] ?? 0) : 0;
                const alpha = count > 0 ? Math.min(1, 0.2 + 0.8 * (count / max)) : 0;
                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill={count > 0 ? `rgba(249,115,22,${alpha.toFixed(2)})` : "#1e2130"}
                    stroke="#0d0f18"
                    strokeWidth={0.3}
                    onMouseEnter={(e) => {
                      if (a2) setTip({ a2, count, x: e.clientX, y: e.clientY });
                    }}
                    onMouseMove={(e) => {
                      if (tip) setTip((t) => t ? { ...t, x: e.clientX, y: e.clientY } : null);
                    }}
                    onMouseLeave={() => setTip(null)}
                    style={{
                      default: { outline: "none" },
                      hover: { fill: count > 0 ? "#fb923c" : "#2a2d3e", outline: "none", cursor: "pointer" },
                      pressed: { outline: "none" },
                    }}
                  />
                );
              })
            }
          </Geographies>
        </ZoomableGroup>
      </ComposableMap>
      {tip && (
        <div
          className="fixed z-50 pointer-events-none bg-bg-700 border border-border rounded-lg px-2.5 py-1.5 text-xs shadow-lg"
          style={{ left: tip.x + 14, top: tip.y - 10 }}
        >
          <span className="font-mono font-medium text-white">{tip.a2}</span>
          {tip.count > 0 ? (
            <span className="text-orange-400 ml-2">
              {tip.count.toLocaleString()} event{tip.count !== 1 ? "s" : ""}
            </span>
          ) : (
            <span className="text-white/30 ml-2">no events</span>
          )}
        </div>
      )}
    </div>
  );
}

function TopCountriesChart({ topCountries }: { topCountries: { country: string; count: number }[] }) {
  if (topCountries.length === 0) {
    return (
      <div className="flex items-center justify-center h-36 text-white/20 text-xs">
        No data yet
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart
        data={topCountries}
        layout="vertical"
        margin={{ top: 0, right: 12, bottom: 0, left: 0 }}
      >
        <XAxis
          type="number"
          tick={{ fontSize: 10, fill: "#ffffff30" }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          type="category"
          dataKey="country"
          tick={{ fontSize: 11, fill: "#ffffff70", fontFamily: "monospace" }}
          tickLine={false}
          axisLine={false}
          width={28}
        />
        <Tooltip
          contentStyle={{ background: "#161820", border: "1px solid #1e2130", borderRadius: 8, fontSize: 12 }}
          labelStyle={{ color: "#ffffff80", fontFamily: "monospace" }}
          itemStyle={{ color: "#f97316" }}
        />
        <Bar dataKey="count" name="events" fill="#f97316" radius={[0, 3, 3, 0]} opacity={0.85} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function useSparklineData(events: ReturnType<typeof useStore>["events"]) {
  return React.useMemo(() => {
    const now = new Date();
    const buckets: { time: string; count: number }[] = [];
    for (let i = 59; i >= 0; i--) {
      const bucketStart = subMinutes(now, i + 1).getTime();
      const bucketEnd = subMinutes(now, i).getTime();
      const count = events.filter((e) => {
        const t = e.event.occurredAt ? new Date(e.event.occurredAt).getTime() : 0;
        return t >= bucketStart && t < bucketEnd;
      }).length;
      buckets.push({ time: format(subMinutes(now, i), "HH:mm"), count });
    }
    return buckets;
  }, [events]);
}

export function Overview() {
  const { events, status, config, setConfig } = useStore(useShallow((s) => ({
    events: s.events,
    status: s.status,
    config: s.config,
    setConfig: s.setConfig,
  })));

  const sparkData = useSparklineData(events);

  const stats = React.useMemo(() => {
    const since24h = Date.now() - 24 * 60 * 60 * 1000;
    const recent = events.filter((e) => {
      const t = e.event.occurredAt ? new Date(e.event.occurredAt).getTime() : 0;
      return t >= since24h;
    });
    const blocked = recent.filter((e) => e.event.action === "block").length;
    const challenged = recent.filter((e) =>
      ["challenge", "jschallenge", "managed_challenge"].includes(e.event.action ?? "")
    ).length;
    const countryCounts = recent.reduce<Record<string, number>>((acc, e) => {
      const c = e.event.country ?? "?";
      acc[c] = (acc[c] ?? 0) + 1;
      return acc;
    }, {});
    const topCountry = Object.entries(countryCounts).sort(([, a], [, b]) => b - a)[0]?.[0] ?? "—";
    const topCountries = Object.entries(countryCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([country, count]) => ({ country, count }));
    return { total: recent.length, blocked, challenged, topCountry, countryCounts, topCountries };
  }, [events]);

  const recentNotable = React.useMemo(() => {
    return [...events]
      .reverse()
      .filter((e) => e.matchedRules.length > 0 || e.event.action === "block")
      .slice(0, 10);
  }, [events]);

  async function toggleWatcher() {
    if (status.running) {
      await invoke("watcher.stop");
    } else {
      await invoke("watcher.start");
    }
  }

  return (
    <div className="flex flex-col gap-5 p-6 overflow-y-auto h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-white">Overview</h1>
          <p className="text-xs text-white/40 mt-0.5">
            Last 24 hours across {status.zoneCount} zone{status.zoneCount !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={toggleWatcher}
          className={cn(
            "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all",
            status.running
              ? "border border-red-400/30 bg-red-400/10 text-red-400 hover:bg-red-400/20"
              : "border border-accent/30 bg-accent/10 text-accent hover:bg-accent/20"
          )}
        >
          {status.running
            ? <><Square className="h-3.5 w-3.5" /> Stop Watching</>
            : <><Play className="h-3.5 w-3.5" /> Start Watching</>}
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Events (24h)" value={stats.total} icon={Shield} />
        <StatCard label="Blocked" value={stats.blocked} icon={Ban} color="red" />
        <StatCard label="Challenged" value={stats.challenged} icon={Siren} color="amber" />
        <StatCard label="Top Country" value={stats.topCountry} icon={Globe} color="blue" animate={false} />
      </div>

      <div className="rounded-xl border border-border bg-bg-700 p-4">
        <h2 className="text-xs font-medium text-white/50 uppercase tracking-widest mb-4">Events/min (last 60 min)</h2>
        <ResponsiveContainer width="100%" height={120}>
          <AreaChart data={sparkData} margin={{ top: 4, right: 0, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="time"
              tick={{ fontSize: 10, fill: "#ffffff30" }}
              tickLine={false}
              axisLine={false}
              interval={9}
            />
            <YAxis
              tick={{ fontSize: 10, fill: "#ffffff30" }}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={{ background: "#161820", border: "1px solid #1e2130", borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: "#ffffff80" }}
              itemStyle={{ color: "#f97316" }}
            />
            <Area
              type="monotone"
              dataKey="count"
              stroke="#f97316"
              strokeWidth={1.5}
              fill="url(#areaGrad)"
              dot={false}
              activeDot={{ r: 3, fill: "#f97316" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-5 gap-4">
        <div className="col-span-3 rounded-xl border border-border bg-bg-700 p-4">
          <h2 className="text-xs font-medium text-white/50 uppercase tracking-widest mb-2">
            Attack Origins
          </h2>
          <p className="text-xs text-white/20 mb-3">Drag to pan · Scroll to zoom</p>
          <CountryAttackMap countryCounts={stats.countryCounts} />
        </div>
        <div className="col-span-2 rounded-xl border border-border bg-bg-700 p-4">
          <h2 className="text-xs font-medium text-white/50 uppercase tracking-widest mb-4">Top Countries (24h)</h2>
          <TopCountriesChart topCountries={stats.topCountries} />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-bg-700 overflow-hidden flex-1">
        <div className="border-b border-border px-4 py-3 flex items-center justify-between">
          <h2 className="text-xs font-medium text-white/50 uppercase tracking-widest">Recent Notable Events</h2>
          <span className="text-xs text-white/30">{recentNotable.length}</span>
        </div>
        {recentNotable.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-white/20 text-sm">
            No notable events yet
          </div>
        ) : (
          recentNotable.map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
              <EventRow payload={p} isHighSeverity={false} />
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
