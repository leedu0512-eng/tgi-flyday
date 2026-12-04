const __tgiFlyDayUrl = require("url").pathToFileURL(__filename).href;
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server/main.ts
var import_node_http = require("node:http");
var import_promises2 = require("node:fs/promises");
var import_node_fs10 = require("node:fs");
var import_node_os2 = require("node:os");
var import_node_path10 = require("node:path");
var import_node_url = require("node:url");
var sea = __toESM(require("node:sea"), 1);

// server/screenfeed.ts
var import_node_fs = require("node:fs");
var import_node_path = require("node:path");
var SCREEN_TAILNET = "https://flyday.tail543cf5.ts.net:8443/api/hz/tgiflyday/screen";
var str = (v, max = 200) => typeof v === "string" ? v.trim().slice(0, max) : "";
function text(v, max = 200) {
  if (v && typeof v === "object") {
    const o = v;
    const out = {};
    if (str(o.et, max)) out.et = str(o.et, max);
    if (str(o.en, max)) out.en = str(o.en, max);
    return out;
  }
  return str(v, max);
}
var isDate = (v) => typeof v === "string" && !Number.isNaN(Date.parse(v));
var LOOKS = /* @__PURE__ */ new Set(["ring", "race", "club", "open", "closed", "off", "period"]);
var KIND = { trackday: "track", drone_practice: "drone", class: "class", birthday: "birthday", milestone: "milestone" };
function hobizoneUrl(v) {
  try {
    const u = new URL(str(v, 300));
    return u.protocol === "https:" && /^(www\.)?hobizone\.org$/.test(u.hostname) ? u.href : null;
  } catch {
    return null;
  }
}
function cleanScreen(body, now = Date.now()) {
  if (!body || typeof body !== "object" || !Array.isArray(body.events)) return null;
  const events = [];
  for (const e of body.events.slice(0, 500)) {
    if (!e || !isDate(e.start)) continue;
    events.push({
      id: str(e.id, 80) || String(events.length),
      start: e.start,
      end: isDate(e.end) ? e.end : null,
      all_day: !!e.all_day,
      kind: KIND[e.kind] ?? "other",
      title: text(e.title, 80),
      cancelled: !!e.cancelled || e.look === "off",
      color: typeof e.color === "string" && /^#[0-9a-f]{6}$/i.test(e.color) ? e.color : null,
      look: LOOKS.has(e.look) ? e.look : null
    });
  }
  let join_url = null;
  if (body.join_url && typeof body.join_url === "object") {
    const et = hobizoneUrl(body.join_url.et), en = hobizoneUrl(body.join_url.en);
    if (et || en) join_url = { ...et ? { et } : {}, ...en ? { en } : {} };
  } else if (hobizoneUrl(body.join_url)) join_url = hobizoneUrl(body.join_url);
  let thanks = null;
  if (body.thanks && Array.isArray(body.thanks.names)) {
    const names = body.thanks.names.slice(0, 400).map((n) => typeof n === "string" ? { name: str(n, 60), new: false } : { name: str(n?.name, 60), new: n?.new === true }).filter((n) => n.name);
    thanks = { title: text(body.thanks.title, 120), names, updated: isDate(body.thanks.updated) ? body.thanks.updated : null };
  }
  const every = Number(body.refresh_after_s);
  return {
    events,
    join_url,
    thanks,
    updated: new Date(now).toISOString(),
    refresh_after_s: Number.isFinite(every) ? Math.min(3600, Math.max(60, every)) : 600
  };
}
var KIOSK_PAD_MS = 60 * 6e4;
var KIOSK_ACTIVE_MS = 15 * 6e4;
function kioskHours(data, now, pad = KIOSK_PAD_MS) {
  if (!data) return null;
  const d = new Date(now);
  const day0 = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const day1 = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
  let from = Infinity, to = -Infinity;
  for (const e of data.events) {
    if (e.all_day || e.cancelled || e.kind === "birthday" || e.kind === "milestone" || e.look === "closed" || e.look === "off") continue;
    const s = Date.parse(e.start);
    const en = e.end ? Date.parse(e.end) : s + 2 * 36e5;
    if (en <= day0 || s >= day1) continue;
    from = Math.min(from, s - pad);
    to = Math.max(to, en + pad);
  }
  return from === Infinity ? null : { from, to };
}
function kioskScreen(o) {
  const h = kioskHours(o.data, o.now);
  const base = { from: h?.from ?? null, to: h?.to ?? null };
  if (!o.sleep) return { awake: true, why: "off", ...base };
  if (o.practice) return { awake: true, why: "practice", ...base };
  if (o.lastActivity !== null && o.now - o.lastActivity < KIOSK_ACTIVE_MS) return { awake: true, why: "activity", ...base };
  if (!o.data) return { awake: true, why: "no calendar", ...base };
  if (h && o.now >= h.from && o.now < h.to) return { awake: true, why: "calendar", ...base };
  return { awake: false, why: h ? "calendar" : "nothing on", ...base };
}
var ScreenFeed = class {
  data = null;
  lastError = "";
  lastTry = 0;
  file;
  constructor(dataDir) {
    this.file = (0, import_node_path.join)(dataDir, "trackday-screen.json");
    try {
      const saved2 = (0, import_node_fs.existsSync)(this.file) ? JSON.parse((0, import_node_fs.readFileSync)(this.file, "utf8")) : null;
      if (Array.isArray(saved2?.events)) this.data = saved2;
    } catch {
    }
  }
  /** Due again? Every refresh_after_s (10 minutes by default), or a minute after a failure. */
  due(now = Date.now()) {
    const every = this.lastError ? 6e4 : (this.data?.refresh_after_s ?? 600) * 1e3;
    return now - this.lastTry >= every;
  }
  /** Ask the portal (its address on this PC, then the tailnet one). Keeps the last good answer on failure. */
  async refresh(base, token, now = Date.now()) {
    this.lastTry = now;
    const urls = [.../* @__PURE__ */ new Set([base.replace(/\/?$/, "/") + "screen", SCREEN_TAILNET])];
    const errors = [];
    for (const url of urls) {
      try {
        const res = await fetch(url, { headers: { authorization: `Bearer ${token}`, accept: "application/json" }, signal: AbortSignal.timeout(15e3) });
        const body = await res.json().catch(() => null);
        const data = res.ok ? cleanScreen(body, now) : null;
        if (!data) {
          errors.push(`${new URL(url).host}: ${res.status}${body?.error ? ` ${body.error}` : ""}`);
          continue;
        }
        this.data = data;
        this.lastError = "";
        try {
          (0, import_node_fs.mkdirSync)((0, import_node_path.join)(this.file, ".."), { recursive: true });
          (0, import_node_fs.writeFileSync)(this.file + ".tmp", JSON.stringify(data));
          (0, import_node_fs.renameSync)(this.file + ".tmp", this.file);
        } catch {
        }
        return true;
      } catch (err) {
        errors.push(`${(() => {
          try {
            return new URL(url).host;
          } catch {
            return url;
          }
        })()}: ${err?.name === "TimeoutError" ? "no answer" : err?.cause?.code ?? err?.message ?? err}`);
      }
    }
    this.lastError = errors.join("; ");
    return false;
  }
};
function isoWeek(now) {
  const d = new Date(now), day = (d.getDay() + 6) % 7;
  const th = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day + 3);
  const jan4 = new Date(th.getFullYear(), 0, 4), w1 = new Date(jan4.getFullYear(), 0, 4 - (jan4.getDay() + 6) % 7);
  const week = 1 + Math.round((th.getTime() - w1.getTime()) / (7 * 864e5));
  return `${th.getFullYear()}-W${String(week).padStart(2, "0")}`;
}
var WallNames = class {
  week = "";
  names = [];
  file;
  constructor(dataDir) {
    this.file = (0, import_node_path.join)(dataDir, "wall-names.json");
    try {
      const saved2 = (0, import_node_fs.existsSync)(this.file) ? JSON.parse((0, import_node_fs.readFileSync)(this.file, "utf8")) : null;
      if (typeof saved2?.week === "string" && Array.isArray(saved2.names)) {
        this.week = saved2.week;
        this.names = saved2.names.filter((n) => typeof n === "string");
      }
    } catch {
    }
  }
  now(now, latest2) {
    const week = isoWeek(now);
    const fresh = [...new Set((latest2 ?? []).map((n) => String(n).trim()).filter(Boolean))].slice(0, 120);
    if (fresh.length && (week !== this.week || !this.names.length)) {
      this.week = week;
      this.names = fresh;
      try {
        (0, import_node_fs.writeFileSync)(this.file, JSON.stringify({ week, names: fresh }));
      } catch {
      }
    }
    return this.names;
  }
};

// server/launch.ts
var import_node_child_process = require("node:child_process");
var import_node_fs2 = require("node:fs");
var import_node_os = require("node:os");
var import_promises = require("node:readline/promises");
var import_node_path2 = require("node:path");
var PROFILES = (0, import_node_path2.join)(process.env.LOCALAPPDATA ?? ".", "TGI-FlyDay");
var EDGE_FLAGS = ["--no-first-run", "--hide-crash-restore-bubble", "--disable-session-crashed-bubble", "--disable-features=Translate"];
function ps(script, inherit = false) {
  const encoded = Buffer.from(script, "utf16le").toString("base64");
  try {
    return String((0, import_node_child_process.execFileSync)("powershell", ["-NoProfile", "-NonInteractive", "-EncodedCommand", encoded], {
      stdio: inherit ? "inherit" : ["ignore", "pipe", "ignore"],
      windowsHide: !inherit,
      timeout: 2e4
    }) ?? "").trim();
  } catch {
    return "";
  }
}
function edgePath() {
  for (const base of [process.env["ProgramFiles(x86)"], process.env.ProgramFiles, process.env.LOCALAPPDATA]) {
    const p = base && (0, import_node_path2.join)(base, "Microsoft", "Edge", "Application", "msedge.exe");
    if (p && (0, import_node_fs2.existsSync)(p)) return p;
  }
  return "msedge";
}
function edge(args) {
  const exe = edgePath();
  const child = exe === "msedge" ? (0, import_node_child_process.spawn)("cmd", ["/c", "start", '""', "msedge", ...args], { detached: true, stdio: "ignore", windowsHide: true }) : (0, import_node_child_process.spawn)(exe, args, { detached: true, stdio: "ignore" });
  child.on("error", () => console.log("  Could not open Microsoft Edge. Open the addresses above in a browser."));
  child.unref();
}
function closeOldWindows() {
  ps(`$w = Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'msedge.exe' -and $_.CommandLine -like '*TGI-FlyDay*' }
foreach ($x in $w) { $p = Get-Process -Id $x.ProcessId -ErrorAction SilentlyContinue; if ($p -and $p.MainWindowHandle -ne 0) { [void]$p.CloseMainWindow() } }
if ($w) { Start-Sleep -Seconds 2 }
Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'msedge.exe' -and $_.CommandLine -like '*TGI-FlyDay*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`);
}
function tameConsole() {
  ps(`$sig = @'
[DllImport("kernel32.dll")] public static extern IntPtr GetStdHandle(int h);
[DllImport("kernel32.dll")] public static extern bool GetConsoleMode(IntPtr h, out uint m);
[DllImport("kernel32.dll")] public static extern bool SetConsoleMode(IntPtr h, uint m);
[DllImport("kernel32.dll")] public static extern IntPtr GetConsoleWindow();
[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr w, int c);
'@
$k = Add-Type -MemberDefinition $sig -Name tgiFlyDayConsole -Namespace W -PassThru
$h = $k::GetStdHandle(-10); $m = 0
if ($k::GetConsoleMode($h, [ref]$m)) { [void]$k::SetConsoleMode($h, (($m -band (-bnot 0x40)) -bor 0x80)) }
[void]$k::ShowWindow($k::GetConsoleWindow(), 6)`, true);
}
function keepAwake() {
  if (process.platform !== "win32") return;
  const script = `$sig = '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);'
$k = Add-Type -MemberDefinition $sig -Name tgiFlyDayAwake -Namespace W -PassThru
# ES_CONTINUOUS | ES_SYSTEM_REQUIRED | ES_DISPLAY_REQUIRED
while (Get-Process -Id ${process.pid} -ErrorAction SilentlyContinue) {
  [void]$k::SetThreadExecutionState([uint32]2147483651)
  Start-Sleep -Seconds 20
}
[void]$k::SetThreadExecutionState([uint32]2147483648)`;
  try {
    const child = (0, import_node_child_process.spawn)(
      "powershell",
      ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(script, "utf16le").toString("base64")],
      { stdio: "ignore", windowsHide: true }
    );
    child.on("error", () => {
    });
    child.unref();
  } catch {
  }
}
function psAsync(script, timeout = 3e4) {
  const encoded = Buffer.from(script, "utf16le").toString("base64");
  return new Promise((done) => {
    (0, import_node_child_process.execFile)(
      "powershell",
      ["-NoProfile", "-NonInteractive", "-EncodedCommand", encoded],
      { windowsHide: true, timeout },
      (err, out) => done(err ? "" : String(out ?? "").trim())
    );
  });
}
async function firewallStatus(port = 8080) {
  if (process.platform !== "win32") return null;
  const q = (x) => `'${x.replace(/'/g, "''")}'`;
  const out = await psAsync(`$ErrorActionPreference = 'SilentlyContinue'
$cats = @(Get-NetConnectionProfile | Where-Object { $_.IPv4Connectivity -ne 'Disconnected' } | ForEach-Object { if ([string]$_.NetworkCategory -eq 'DomainAuthenticated') { 'Domain' } else { [string]$_.NetworkCategory } } | Select-Object -Unique)
if (-not $cats.Count) { $cats = @('Public') }
$on = @($cats | Where-Object { [string](Get-NetFirewallProfile -Name $_).Enabled -eq 'True' })
$closed = @($on | Where-Object { [string](Get-NetFirewallProfile -Name $_).AllowInboundRules -eq 'False' })
$hit = { param($r) $p = [string]$r.Profile; $p -eq 'Any' -or @($on | Where-Object { $p -match $_ }).Count -gt 0 }
$denied = 0
try { $null = Get-NetFirewallRule -Direction Inbound -ErrorAction Stop | Select-Object -First 1; $null = Get-NetFirewallPortFilter -Protocol TCP -ErrorAction Stop | Select-Object -First 1 } catch { $denied = 1 }
if ($denied) { 'FW|denied'; return }
$rules = @(Get-NetFirewallApplicationFilter -Program ${q(process.execPath)} | Get-NetFirewallRule | Where-Object { [string]$_.Enabled -eq 'True' -and [string]$_.Direction -eq 'Inbound' })
$ports = @(Get-NetFirewallPortFilter -Protocol TCP | Where-Object { [string]$_.LocalPort -eq '${port}' } | Get-NetFirewallRule | Where-Object { [string]$_.Enabled -eq 'True' -and [string]$_.Direction -eq 'Inbound' -and [string]$_.Action -eq 'Allow' })
$allow = @($rules | Where-Object { [string]$_.Action -eq 'Allow' -and (& $hit $_) }).Count + @($ports | Where-Object { & $hit $_ }).Count
$block = @($rules | Where-Object { [string]$_.Action -eq 'Block' -and (& $hit $_) }).Count
"FW|$($cats -join ',')|$($on.Count)|$allow|$block|$($closed -join ',')"`, 6e4);
  if (/^FW\|denied$/m.test(out)) return null;
  const m = out.match(/^FW\|([\w,]*)\|(\d+)\|(\d+)\|(\d+)\|([\w,]*)$/m);
  if (!m) return null;
  const [, cats, on, allow, block, closed] = m;
  const network = cats.split(",").join(" / ");
  if (Number(on) === 0) return { ok: true, network, reason: "firewall off" };
  if (closed) return { ok: false, network, closed: true, reason: `Windows is set to block all incoming connections on the ${closed.toLowerCase().split(",").join(" / ")} network, allowed apps too` };
  if (Number(block) > 0) return { ok: false, network, reason: "a firewall rule blocks tgiFlyDay" };
  if (Number(allow) === 0) return { ok: false, network, reason: "no firewall rule lets tgiFlyDay in" };
  return { ok: true, network, reason: "allowed" };
}
async function firewallAllow(port = 8080) {
  if (process.platform !== "win32") return { accepted: false, error: "" };
  const q = (x) => `'${x.replace(/'/g, "''")}'`;
  const log = (0, import_node_path2.join)((0, import_node_os.tmpdir)(), `tgiflyday-firewall-${process.pid}.txt`);
  try {
    (0, import_node_fs2.rmSync)(log, { force: true });
  } catch {
  }
  const inner = `$ErrorActionPreference = 'Stop'
$exe = ${q(process.execPath)}
$log = ${q(log)}
try {
  Get-NetFirewallApplicationFilter -Program $exe -ErrorAction SilentlyContinue | Get-NetFirewallRule -ErrorAction SilentlyContinue | Where-Object { [string]$_.Action -eq 'Block' } | Remove-NetFirewallRule
  Get-NetFirewallRule -DisplayName 'tgiFlyDay','TGI FlyDay','tgiFlyDay (port ${port})' -ErrorAction SilentlyContinue | Remove-NetFirewallRule
  New-NetFirewallRule -DisplayName 'tgiFlyDay' -Description 'Phones and the pilot kiosk reach tgiFlyDay' -Direction Inbound -Program $exe -Action Allow -Profile Any | Out-Null
  New-NetFirewallRule -DisplayName 'tgiFlyDay (port ${port})' -Description 'Phones and the pilot kiosk reach tgiFlyDay' -Direction Inbound -Protocol TCP -LocalPort ${port} -Action Allow -Profile Any | Out-Null
  'ok' | Out-File -FilePath $log -Encoding utf8
} catch {
  ('error: ' + $_.Exception.Message) | Out-File -FilePath $log -Encoding utf8
}`;
  const encoded = Buffer.from(inner, "utf16le").toString("base64");
  const out = await psAsync(`try { Start-Process powershell -Verb RunAs -Wait -WindowStyle Hidden -ArgumentList '-NoProfile','-NonInteractive','-EncodedCommand','${encoded}'; 'yes' } catch { 'no' }`, 12e4);
  const accepted = out.endsWith("yes");
  let said = "";
  try {
    said = (0, import_node_fs2.readFileSync)(log, "utf8").replace(/^﻿/, "").trim();
    (0, import_node_fs2.rmSync)(log, { force: true });
  } catch {
  }
  const error = !accepted ? "" : said.startsWith("error: ") ? said.slice(7).replace(/\s+/g, " ").slice(0, 300) : said === "ok" ? "" : "the change ran but did not report back";
  return { accepted, error };
}
function relaunch(args) {
  if (process.platform === "win32") {
    const q = (x) => `'${x.replace(/'/g, "''")}'`;
    ps(`Start-Process -FilePath ${q(process.execPath)} -ArgumentList ${args.map(q).join(",")} -WorkingDirectory ${q((0, import_node_path2.join)(process.execPath, ".."))} -WindowStyle Minimized`);
  } else {
    (0, import_node_child_process.spawn)(process.execPath, args, { detached: true, stdio: "ignore" }).unref();
  }
}
function secondMonitor() {
  const out = ps(`Add-Type -AssemblyName System.Windows.Forms
$o = @([System.Windows.Forms.Screen]::AllScreens | Where-Object { -not $_.Primary })
if ($o.Count) { [string]$o[0].Bounds.X + ',' + $o[0].Bounds.Y } else { 'none' }`);
  return /^-?\d+,-?\d+$/.test(out) ? out : null;
}
function openRdWindows(port) {
  edge([`--app=http://localhost:${port}/console`, "--autoplay-policy=no-user-gesture-required", ...EDGE_FLAGS, `--user-data-dir=${(0, import_node_path2.join)(PROFILES, "console-2")}`]);
}
function openBigScreen(port) {
  ps(`Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'msedge.exe' -and $_.CommandLine -like '*TGI-FlyDay*screen-2*' } | ForEach-Object { $p = Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue; if ($p -and $p.MainWindowHandle -ne 0) { [void]$p.CloseMainWindow() } }`);
  const base = `http://localhost:${port}`;
  const second = secondMonitor();
  if (second) edge(["--kiosk", `${base}/screen`, "--edge-kiosk-type=fullscreen", `--window-position=${second}`, "--use-fake-ui-for-media-stream", ...EDGE_FLAGS, `--user-data-dir=${(0, import_node_path2.join)(PROFILES, "screen-2")}`]);
  else edge([`--app=${base}/screen`, ...EDGE_FLAGS, `--user-data-dir=${(0, import_node_path2.join)(PROFILES, "screen-2")}`]);
  return { second: !!second };
}

// server/update.ts
var import_node_crypto = require("node:crypto");
var import_node_fs3 = require("node:fs");
var import_node_path3 = require("node:path");
var tls = __toESM(require("node:tls"), 1);
var REPO = process.env.TGIFLYDAY_REPO ?? "leedu0512-eng/tgi-flyday";
var API = process.env.TGIFLYDAY_UPDATE_API ?? `https://api.github.com/repos/${REPO}`;
var RAW = process.env.TGIFLYDAY_UPDATE_RAW ?? `https://raw.githubusercontent.com/${REPO}`;
var systemCertsAdded = false;
function trustSystemCerts() {
  if (systemCertsAdded) return;
  systemCertsAdded = true;
  try {
    const t = tls;
    if (typeof t.getCACertificates === "function" && typeof t.setDefaultCACertificates === "function") {
      t.setDefaultCACertificates([.../* @__PURE__ */ new Set([...t.getCACertificates("default"), ...t.getCACertificates("system")])]);
    }
  } catch {
  }
}
function why(err) {
  const c = err?.cause;
  const cause = c ? c.code ? `${c.code}${c.hostname ? ` ${c.hostname}` : ""}` : c.message : "";
  return [err?.message ?? String(err), cause].filter(Boolean).join(": ");
}
async function get(url, accept) {
  trustSystemCerts();
  const res = await fetch(url, {
    headers: { Accept: accept, "User-Agent": "tgiFlyDay-updater" },
    signal: AbortSignal.timeout(2e4)
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}
async function latest() {
  let commit = "main";
  try {
    const sha = (await get(`${API}/commits/main`, "application/vnd.github.sha")).toString().trim();
    if (/^[0-9a-f]{40}$/.test(sha)) commit = sha;
  } catch {
  }
  const release = JSON.parse((await get(`${RAW}/${commit}/release/version.json`, "*/*")).toString());
  if (typeof release?.version !== "string" || !Array.isArray(release.files)) throw new Error("No release found in the repo.");
  return { release, commit };
}
var safe = (p) => /^[A-Za-z0-9._/-]+$/.test(p) && !p.split("/").includes("..");
async function install(dir, release, commit, onFile) {
  if (!/^[0-9A-Za-z.-]+$/.test(release.version)) throw new Error(`Odd version: ${release.version}`);
  const versions = (0, import_node_path3.join)(dir, "versions");
  const target = (0, import_node_path3.join)(versions, release.version);
  const fresh = `${target}.new-${Date.now()}`;
  for (const f of release.files) {
    if (!safe(f.path)) throw new Error(`Odd file name in the release: ${f.path}`);
    const data = await get(`${RAW}/${commit}/release/app/${f.path}`, "*/*");
    if ((0, import_node_crypto.createHash)("sha256").update(data).digest("hex") !== f.sha256) throw new Error(`${f.path} didn't download correctly.`);
    const out = (0, import_node_path3.join)(fresh, ...f.path.split("/"));
    (0, import_node_fs3.mkdirSync)((0, import_node_path3.dirname)(out), { recursive: true });
    (0, import_node_fs3.writeFileSync)(out, data);
    onFile?.(release.files.indexOf(f) + 1, release.files.length);
  }
  (0, import_node_fs3.writeFileSync)((0, import_node_path3.join)(fresh, "version.json"), JSON.stringify(release, null, 1));
  if ((0, import_node_fs3.existsSync)(target)) (0, import_node_fs3.rmSync)(target, { recursive: true, force: true });
  (0, import_node_fs3.renameSync)(fresh, target);
  const pointer = (0, import_node_path3.join)(dir, "app.json");
  (0, import_node_fs3.writeFileSync)(`${pointer}.tmp`, JSON.stringify({ version: release.version, dir: `versions/${release.version}` }, null, 1));
  (0, import_node_fs3.renameSync)(`${pointer}.tmp`, pointer);
}
function tidy(dir, keep) {
  const versions = (0, import_node_path3.join)(dir, "versions");
  let names = [];
  try {
    names = (0, import_node_fs3.readdirSync)(versions);
  } catch {
    return;
  }
  for (const n of names) {
    if (keep.includes(n)) continue;
    try {
      (0, import_node_fs3.rmSync)((0, import_node_path3.join)(versions, n), { recursive: true, force: true });
    } catch {
    }
  }
  for (const old of ["app.new", "app.old"]) try {
    (0, import_node_fs3.rmSync)((0, import_node_path3.join)(dir, old), { recursive: true, force: true });
  } catch {
  }
}

// server/version.ts
var VERSION = true ? "2026.12.04-1833" : "dev";

// server/types.ts
var DEFAULT_CONFIG = {
  heatSeconds: 180,
  changeoverSeconds: 120,
  heatCount: 4,
  channels: ["R1", "R2", "F2", "F4", "R7", "R8"],
  armMinMs: 2e3,
  armMaxMs: 4e3,
  dropAfterMissed: 2,
  freeFlight: true,
  autoStart: true,
  nightStop: true,
  nightStopAt: 20 * 60 + 30,
  kioskSleep: true,
  clubQuads: [
    { name: "Club 1", channel: "R1", broken: false },
    { name: "Club 2", channel: "R2", broken: false },
    { name: "Club 3", channel: "F2", broken: false },
    { name: "Club 4", channel: "F4", broken: false }
  ],
  timer: { enabled: false, host: "", user: "admin", password: "rotorhazard" },
  sessionDefaults: null,
  lights: { enabled: true, dark: 40 },
  spectrum: { enabled: true, gain: 48 },
  cloud: { enabled: false, url: "", key: "", venue: "" },
  callouts: {
    sessionStartStop: true,
    lineup: true,
    changeoverAt: [60, 30, 10],
    arm: true,
    readyBeeps: false,
    heatAt: [30],
    finalBeeps: true,
    timeUp: true,
    pauseResume: true,
    freeFlight: true,
    heatsChanged: true,
    sessionEnd: true,
    cardTaps: true,
    gatePassBeep: false,
    gatePassVoice: true,
    texts: {
      sessionStart: "Practice session starting.",
      sessionStop: "Practice is over. Thank you all for flying! Please take your gear and rubbish with you and leave the club cleaner than you found it. See you next time!",
      waiting: "Waiting for pilots. Join a heat at the kiosk.",
      lineup: "Heat {heat}. {pilots}",
      lineupPilot: "{name} on {channel}.",
      changeover: "{time} to heat {heat}.",
      arm: "Pilots, arm your quads. Race will start in less than five.",
      heat: "{time} remaining.",
      timeUp: "Time.",
      freeFlight: "Free flight. Only heat {heat} is left, fly as you like.",
      freeFlightEnd: "Free flight is over. Please land.",
      heatsChanged: "Attention pilots, your heats and channels may have changed. Check the big screen.",
      clubQuadBroken: "{quad} is out of action. {pilots}, check the big screen for your new quad and heat.",
      finishWarn: "Practice ends in {minutes} minutes.",
      finishLastRound: "Practice time is up. This round will be flown to the end, then practice is over.",
      finishDone: "That was the last round. Thank you all for flying, it was a great session! Please take your gear and rubbish with you and leave the club cleaner than you found it. See you next time!",
      finishNow: "Practice time is up, please land. Thank you all for flying! Please take your gear and rubbish with you and leave the club cleaner than you found it. See you next time!",
      freeFlightOpen: "Practice is on. Free flight in heat {heat}, fly as you like. When more pilots sign in, the heats will take turns.",
      heatsForm: "More pilots are here, so there are {heats} heats now. Free flight is over, please land. Heat {next} is up next, then the heats take turns.",
      nightAsk: "Practice is about to end for today. Is anyone still flying? If you are, tap Still flying on the big screen within five minutes.",
      lightsOffAsk: "The lights are off. Is anyone still flying? If you are, tap Still flying on the big screen within five minutes.",
      nightSnooze: "OK, carry on. I will ask again in an hour.",
      nightEnd: "Practice is over for today. Thank you all for flying! Please leave the club cleaner than you found it. Good night!",
      gatePass: "{name}, {laptime}",
      paused: "Paused.",
      pausedAfterHeat: "Paused after this heat. Hold on, the heats are being sorted out.",
      resumed: "Resumed.",
      cardIn: "Welcome, {name}.",
      cardOut: "Bye, {name}. See you next time!"
    }
  },
  sound: {
    voice: "",
    voiceRate: 1.05,
    voiceVolume: 1,
    beep: "standard",
    beepVolume: 0.8
  }
};
var CHANGEOVER_CALLOUT_CHOICES = [120, 90, 60, 45, 30, 20, 10, 5];
var HEAT_CALLOUT_CHOICES = [120, 90, 60, 30, 10];

// server/timing.ts
function lapsFrom(passes) {
  const laps = [];
  for (let i = 1; i < passes.length; i++) laps.push(passes[i] - passes[i - 1]);
  return laps;
}
function bestConsecutive(laps, n = 3) {
  if (laps.length < n) return null;
  let sum = laps.slice(0, n).reduce((a, b) => a + b, 0);
  let best = sum;
  for (let i = n; i < laps.length; i++) {
    sum += laps[i] - laps[i - n];
    best = Math.min(best, sum);
  }
  return best;
}
function bestWindow(laps, n = 3) {
  if (laps.length < n) return -1;
  let sum = laps.slice(0, n).reduce((a, b) => a + b, 0);
  let best = sum, at = 0;
  for (let i = n; i < laps.length; i++) {
    sum += laps[i] - laps[i - n];
    if (sum < best) {
      best = sum;
      at = i - n + 1;
    }
  }
  return at;
}
function bestLap(laps) {
  return laps.length ? Math.min(...laps) : null;
}
function spokenLapTime(ms) {
  const tenths = Math.floor(ms / 100);
  const s = Math.floor(tenths / 10);
  if (s >= 60) return `${Math.floor(s / 60)} ${String(s % 60).padStart(2, "0")} point ${tenths % 10}`;
  return `${s}.${tenths % 10}`;
}
function pilotTimes(pilotId, slot, passes) {
  const laps = lapsFrom(passes);
  return {
    pilotId,
    slot,
    passes: passes.length,
    laps,
    last: laps.length ? laps[laps.length - 1] : null,
    bestLap: bestLap(laps),
    best3: bestConsecutive(laps, 3)
  };
}

// server/engine.ts
var FINISH_WINDOW_MS = 3e4;
var MIN_LAP_MS = 2e3;
var NIGHT_GRACE_MS = 5 * 6e4;
var LIGHTS_OFF_AFTER_MS = 6e4;
var LIGHT_MARGIN = 10;
var PRESENCE_EVERY_MS = 15 * 6e4;
var SPECTRUM_STALE_MS = 5e3;
var SPECTRUM_HALF_MHZ = 8;
function spectrumLevels(f0, db) {
  const out = {};
  for (const [ch, mhz] of Object.entries(CHANNEL_MHZ)) {
    let sum = 0, n = 0;
    for (let f = mhz - SPECTRUM_HALF_MHZ; f <= mhz + SPECTRUM_HALF_MHZ; f++) {
      const i = Math.round(f - f0);
      if (i >= 0 && i < db.length) {
        sum += 10 ** (db[i] / 10);
        n++;
      }
    }
    if (n >= SPECTRUM_HALF_MHZ) out[ch] = Math.round(10 * Math.log10(sum / n) * 10) / 10;
  }
  return out;
}
var CARD_AGAIN_MS = 2e4;
var ACTIVE_MS = 15 * 6e4;
var PRESENCE_START_WAIT_MS = 2 * 6e4;
var LIGHT_STALE_MS = 3 * 6e4;
var OLD_DEFAULT_TEXTS = {
  nightEnd: "Practice is over for today. Thanks for flying, good night.",
  sessionStop: "Practice session stopped."
};
var FINISH_WARN_MIN = [30, 20, 10];
var NIGHT_SNOOZE_MS = 60 * 6e4;
var EngineError = class extends Error {
};
var MAX_HEATS = 40;
var SAVE_VERSION = 2;
var JUMP_TO_START_MS = 2e4;
var CHANNEL_MHZ = {
  R1: 5658,
  R2: 5695,
  R3: 5732,
  R4: 5769,
  R5: 5806,
  R6: 5843,
  R7: 5880,
  R8: 5917,
  F1: 5740,
  F2: 5760,
  F3: 5780,
  F4: 5800,
  F5: 5820,
  F6: 5840,
  F7: 5860,
  F8: 5880,
  L1: 5362,
  L2: 5399,
  L3: 5436,
  L4: 5473,
  L5: 5510,
  L6: 5547,
  L7: 5584,
  L8: 5621
};
var ALL_CHANNELS = Object.keys(CHANNEL_MHZ);
function cleanChannel(c) {
  const ch = String(c ?? "").trim().toUpperCase();
  if (!(ch in CHANNEL_MHZ)) throw new EngineError(`"${String(c ?? "")}" isn't one of our channels: R1\u2013R8, F1\u2013F8 or L1\u2013L8.`);
  return ch;
}
function sameFrequency(a, b) {
  return a === b || CHANNEL_MHZ[a] !== void 0 && CHANNEL_MHZ[a] === CHANNEL_MHZ[b];
}
function channelGap(ch, others) {
  let gap = Infinity;
  for (const o of others) if (CHANNEL_MHZ[ch] !== void 0 && CHANNEL_MHZ[o] !== void 0) gap = Math.min(gap, Math.abs(CHANNEL_MHZ[ch] - CHANNEL_MHZ[o]));
  return gap;
}
var CLEAR_MHZ = 37;
var CHANNEL_PREFERENCE = ["R1", "R2", "F2", "F4", "R7", "R8", "R3", "R4", "R5", "R6", "F1", "F3", "F5", "F6", "F7", "F8", "L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8"];
function bestChannels(taken, count = 3) {
  const score2 = (c) => Math.min(channelGap(c, taken), CLEAR_MHZ);
  return CHANNEL_PREFERENCE.filter((c) => !taken.some((t) => sameFrequency(c, t))).filter((c, i, list) => list.findIndex((x) => CHANNEL_MHZ[x] === CHANNEL_MHZ[c]) === i).sort((a, b) => score2(b) - score2(a) || CHANNEL_PREFERENCE.indexOf(a) - CHANNEL_PREFERENCE.indexOf(b)).slice(0, count);
}
function fillText(template, vars) {
  const out = template.replace(/\{(\w+)\}/g, (m, k) => k in vars ? String(vars[k]) : m).replace(/\s+/g, " ").trim();
  return out.charAt(0).toUpperCase() + out.slice(1);
}
function durationWords(seconds) {
  if (seconds % 60 === 0) return seconds === 60 ? "one minute" : `${seconds / 60} minutes`;
  if (seconds > 60) return `${Math.floor(seconds / 60)} minute${seconds >= 120 ? "s" : ""} ${seconds % 60}`;
  return `${seconds} seconds`;
}
var Engine = class {
  config;
  pilots = /* @__PURE__ */ new Map();
  heats = [];
  autoStartPending = false;
  /** End of the day: the "still flying?" question is up until this time (ms), or null. */
  night = null;
  /**
   * The spectrum analyser as the RD PC's console reads it (web/assets/spectrum.js): a trace in
   * dB above the noise floor, 1 MHz bins from f0, and per-channel levels worked out from it.
   * No reading for SPECTRUM_STALE_MS = not connected.
   */
  spectrum = { state: "off", f0: null, db: [], channels: {}, at: null, problem: "", readerAt: null };
  /** Room lights as the kiosk webcam sees them. */
  light = { state: "unknown", level: null, at: null, darkSince: null, problem: "", kioskAt: null, exposure: null };
  /** Last presence sent to the outbox (true: somebody is here, false: nobody, null: can't tell). */
  /** What the last presence row said (present|lights|practice), to send only on a change. */
  presence = void 0;
  /** When presence last went out (lightTick's clock); null before the first. */
  presenceAt = null;
  /** The first lightTick: the start row waits a little for the kiosk's first light reading. */
  firstTickAt = null;
  /** The last presence row that went to the outbox, for the RD console. */
  presenceSent = null;
  /** When somebody last used tgiFlyDay (kiosk, phone, console) or a lap was timed: somebody is here. */
  lastActivity = null;
  /** The latest time lightTick saw, for presence decisions made without a clock at hand. */
  seenNow = 0;
  nightSnoozeUntil = 0;
  clock = {
    phase: "stopped",
    heat: 0,
    endsAt: null,
    paused: false,
    pausedRemaining: null,
    round: 0,
    heatsRun: 0,
    startedAt: null,
    freeSince: null,
    pauseAfter: false,
    finishAt: null,
    lastRound: false
  };
  /** End-time warnings already given (minutes before). */
  finishWarned = /* @__PURE__ */ new Set();
  /** The next heat's line-up still has to be said (it was paused straight away, or compacted while paused). */
  lineupPending = false;
  /** Heats in a row each pilot has not started (only counted when a timer is connected). */
  missed = /* @__PURE__ */ new Map();
  random;
  newId;
  onAudio;
  onChange;
  onEvent;
  onTimer;
  /** Lap timer connection, as reported by the timer link. */
  timer = { state: "off", nodes: 0, message: "" };
  live = null;
  /** Times of the heat that flew last, shown until the next one starts. */
  lastTimes = null;
  /** Each pilot's best of the session. */
  sessionBest = /* @__PURE__ */ new Map();
  /** This session's timed heats, oldest first (saved with the session). */
  runs = [];
  /** Per-heat channel choices: heatChannels[heat][slot], null = the session's channel for that slot. */
  heatChannels = [];
  calloutsDone = /* @__PURE__ */ new Set();
  /** When the two ready beeps are due during the start sequence. */
  readyAt = null;
  constructor(data = {}, opts = {}) {
    const saved2 = data.config ?? {};
    this.config = {
      ...DEFAULT_CONFIG,
      ...saved2,
      callouts: {
        ...DEFAULT_CONFIG.callouts,
        ...saved2.callouts ?? {},
        texts: {
          ...DEFAULT_CONFIG.callouts.texts,
          // Arm wording saved by an earlier version.
          ...saved2.callouts?.armText ? { arm: saved2.callouts.armText } : {},
          // Saved wording still the old default: take the new default instead (an edited one stays).
          ...Object.fromEntries(Object.entries(saved2.callouts?.texts ?? {}).filter(([k, v]) => OLD_DEFAULT_TEXTS[k] !== v))
        }
      },
      sound: { ...DEFAULT_CONFIG.sound, ...saved2.sound ?? {} },
      timer: { ...DEFAULT_CONFIG.timer, ...saved2.timer ?? {} },
      lights: { ...DEFAULT_CONFIG.lights, ...saved2.lights ?? {} },
      spectrum: { ...DEFAULT_CONFIG.spectrum, ...saved2.spectrum ?? {} },
      cloud: { ...DEFAULT_CONFIG.cloud, ...saved2.cloud ?? {} }
    };
    if ((data.version ?? 1) < 2 && data.config) this.config.callouts.readyBeeps = false;
    for (const p of data.pilots ?? []) this.pilots.set(p.id, { ...p });
    this.heats = data.heats ?? [];
    this.heatChannels = data.heatChannels ?? [];
    this.runs = Array.isArray(data.runs) ? data.runs.filter((r) => r && Array.isArray(r.laps)) : [];
    this.random = opts.random ?? Math.random;
    this.newId = opts.newId ?? (() => Math.random().toString(36).slice(2, 10));
    this.onAudio = opts.onAudio ?? (() => {
    });
    this.onChange = opts.onChange ?? (() => {
    });
    this.onEvent = opts.onEvent ?? (() => {
    });
    this.onTimer = opts.onTimer ?? (() => {
    });
    this.normaliseHeats();
  }
  // ---------- saved data ----------
  toSaved() {
    return { config: this.config, pilots: [...this.pilots.values()], heats: this.heats, heatChannels: this.heatChannels, clock: this.clock, runs: this.runs, version: SAVE_VERSION };
  }
  /**
   * After a server restart: carry on with the session that was running. A phase that
   * is still on continues as it was; one that ran out while the server was down starts
   * over cleanly (a heat that should have ended goes to the next changeover), so the
   * screens never race through missed callouts.
   */
  resume(saved2, now) {
    if (!saved2 || saved2.phase === "stopped") return;
    this.clock = { ...this.clock, ...saved2 };
    const c = this.clock;
    if (c.heat >= this.config.heatCount) c.heat = 0;
    if (c.paused) {
      this.onChange();
      return;
    }
    const over = c.endsAt !== null && c.endsAt <= now;
    if (["changeover", "arming", "running"].includes(c.phase) && this.heatIsEmpty(c.heat)) this.goToNextHeat(now, c.heat + 1);
    else if (c.phase === "arming") this.enterArming(now);
    else if (c.phase === "running" && over) this.goToNextHeat(now, c.heat + 1);
    else if (c.phase === "changeover" && over) this.enterArming(now);
    else {
      const left = c.endsAt === null ? 0 : (c.endsAt - now) / 1e3;
      for (const s of [...this.config.callouts.changeoverAt, ...this.config.callouts.heatAt]) if (s >= left) this.calloutsDone.add(s);
      for (const s of [4, 3, 2, 1]) if (s >= left) this.calloutsDone.add(-s);
      this.onChange();
    }
  }
  /** Keep heats[][] in shape with heatCount and the channel set; drop unknown pilots. */
  normaliseHeats() {
    const slots = this.config.channels.length;
    const out = [];
    for (let h = 0; h < this.config.heatCount; h++) {
      const row = this.heats[h] ?? [];
      const fixed = [];
      for (let s = 0; s < slots; s++) {
        const id = row[s] ?? null;
        fixed.push(id && this.pilots.has(id) ? id : null);
      }
      out.push(fixed);
    }
    this.heats = out;
    this.heatChannels = out.map((row, h) => {
      const used = /* @__PURE__ */ new Set();
      const res = row.map((_, s) => {
        const o = this.heatChannels[h]?.[s] ?? null;
        return o && o !== this.config.channels[s] ? o : null;
      });
      return res.map((o, s) => {
        const ch = o ?? this.config.channels[s];
        const f = CHANNEL_MHZ[ch] ?? ch;
        if (used.has(String(f))) return null;
        used.add(String(f));
        return o;
      });
    });
  }
  // ---------- the clock ----------
  /** Advance the session. Call often; phases change when their time is up. */
  tick(now) {
    const c = this.clock;
    if (this.live?.endAt != null && now >= this.live.endAt + FINISH_WINDOW_MS) this.closeTiming(true);
    if (this.autoStartPending) {
      this.autoStartPending = false;
      if (c.phase === "stopped" && this.config.autoStart && this.heatsInUse() > 0) return this.autoStart(now);
    }
    if (c.phase === "waiting") {
      if (!c.paused && this.nextHeat(c.heat) >= 0) this.enterChangeover(now, this.nextHeat(c.heat));
      return;
    }
    if (c.phase === "freeflight") {
      if (this.heatIsEmpty(c.heat) || this.heatsInUse() > 1 || !this.config.freeFlight) {
        const co2 = this.config.callouts;
        if (co2.freeFlight && !this.heatIsEmpty(c.heat)) {
          this.say(this.heatsInUse() > 1 ? fillText(co2.texts.heatsForm, { heats: this.heatsInUse(), next: this.nextHeat(c.heat + 1) + 1 }) : co2.texts.freeFlightEnd);
        }
        this.clock.heatsRun++;
        this.endTiming(now);
        this.goToNextHeat(now, c.heat + 1);
      }
      return;
    }
    if (c.phase === "changeover" && !c.paused && c.heatsRun > 0 && this.config.freeFlight && this.heatsInUse() === 1) {
      this.clock.heat = this.nextHeat(c.heat);
      this.enterFreeFlight(now);
      return;
    }
    if ((c.phase === "arming" || c.phase === "running") && !c.paused && this.heatIsEmpty(c.heat)) {
      this.closeTiming(true);
      this.goToNextHeat(now, c.heat + 1);
      return;
    }
    if (c.phase === "running" && !c.paused && this.onlyHeatLeft(c.heat)) {
      this.enterFreeFlight(now);
      return;
    }
    if (c.phase === "stopped" || c.paused || c.endsAt === null) return;
    const remaining = c.endsAt - now;
    const co = this.config.callouts;
    if (c.phase === "changeover")
      this.fireCallouts(remaining, co.changeoverAt.map((s) => [s, fillText(co.texts.changeover, { time: durationWords(s), heat: c.heat + 1 })]));
    if (c.phase === "running") this.fireCallouts(remaining, co.heatAt.map((s) => [s, fillText(co.texts.heat, { time: durationWords(s) })]));
    if (c.phase === "running" && co.finalBeeps && this.phaseLengthMs() > 6e3) {
      for (const s of [4, 3, 2, 1]) {
        if (remaining <= s * 1e3 && !this.calloutsDone.has(-s)) {
          this.calloutsDone.add(-s);
          this.tone("tick");
        }
      }
    }
    if (c.phase === "arming" && this.readyAt !== null && now >= this.readyAt) {
      this.readyAt = null;
      if (co.readyBeeps) this.tone("ready");
    }
    if (remaining > 0) return;
    const at = c.endsAt;
    if (c.phase === "changeover") {
      if (this.heatIsEmpty(c.heat)) this.goToNextHeat(at, c.heat + 1);
      else this.enterArming(at);
    } else if (c.phase === "arming") this.enterRunning(at);
    else if (c.phase === "running") this.finishHeat(at);
  }
  fireCallouts(remainingMs, callouts) {
    const phaseMs = this.phaseLengthMs();
    for (const [seconds, text2] of callouts) {
      if (phaseMs <= (seconds + 5) * 1e3) continue;
      if (remainingMs <= seconds * 1e3 && !this.calloutsDone.has(seconds)) {
        this.calloutsDone.add(seconds);
        this.say(text2);
      }
    }
  }
  phaseLengthMs() {
    const c = this.clock;
    if (c.phase === "changeover") return this.config.changeoverSeconds * 1e3;
    if (c.phase === "running") return this.config.heatSeconds * 1e3;
    return 0;
  }
  setPhase(phase, endsAt) {
    this.clock.phase = phase;
    this.clock.endsAt = endsAt;
    this.clock.paused = false;
    this.clock.pausedRemaining = null;
    this.clock.freeSince = null;
    this.calloutsDone.clear();
    this.presenceNow("session");
    this.onChange();
  }
  enterChangeover(now, heat) {
    this.clock.heat = heat;
    this.setPhase("changeover", now + this.config.changeoverSeconds * 1e3);
    this.lineupPending = false;
    if (!this.holdLineup) this.announceLineup(heat);
  }
  /**
   * The start sequence: the arm call ("Pilots, arm your quads. Race will start in
   * less than five."), then two short ready beeps once the voice has finished, then
   * the start tone a random 2–4 s later.
   */
  enterArming(now) {
    const { armMinMs, armMaxMs, callouts } = this.config;
    const delay = armMinMs + Math.round(this.random() * (armMaxMs - armMinMs));
    const ready = now + this.armCallMs();
    this.setPhase("arming", ready + delay);
    this.readyAt = ready;
    if (callouts.arm) this.say(callouts.texts.arm);
    this.startTiming(ready + delay);
  }
  /** How long the RD PC's voice really took to say the arm call, measured by the console. */
  armMeasured = null;
  armKey() {
    const { callouts, sound } = this.config;
    return `${callouts.texts.arm}|${sound.voice}|${sound.voiceRate}`;
  }
  /** Console: the arm call (with the current wording, voice and speed) took this long to say. */
  setArmMeasured(text2, ms) {
    const n = Math.round(Number(ms));
    if (String(text2) !== this.config.callouts.texts.arm || !(n >= 300 && n <= 2e4)) return;
    this.armMeasured = { key: this.armKey(), ms: n };
  }
  /**
   * How long the voice takes to say the arm call (0 when it's switched off): measured on
   * the RD PC when we have it, else estimated from the number of words. The random wait
   * before the start BEEP begins after this.
   */
  armCallMs() {
    const { callouts, sound } = this.config;
    if (!callouts.arm) return 0;
    if (this.armMeasured?.key === this.armKey()) return this.armMeasured.ms + 150;
    const words = callouts.texts.arm.split(/\s+/).filter(Boolean).length;
    return Math.round((400 + words * 330) / sound.voiceRate);
  }
  enterRunning(now) {
    this.tone("start");
    if (this.onlyHeatLeft(this.clock.heat)) this.enterFreeFlight(now);
    else this.setPhase("running", now + this.config.heatSeconds * 1e3);
  }
  /**
   * Started by the first sign-in: with one heat of pilots (and free flight on) straight into
   * free flight, no changeover or start sequence; otherwise the usual start.
   */
  autoStart(now) {
    const c = this.clock;
    if (!(this.config.freeFlight && this.heatsInUse() === 1)) return this.action("start", now);
    this.newSessionTimes();
    c.round = 1;
    c.heatsRun = 0;
    c.startedAt = now;
    this.onEvent("session.start", { startedAt: now });
    c.heat = this.nextHeat(0);
    this.setPhase("freeflight", null);
    c.freeSince = now;
    this.startTiming(now, true);
    const co = this.config.callouts;
    if (co.sessionStartStop || co.freeFlight) this.say(fillText(co.texts.freeFlightOpen, { heat: c.heat + 1 }));
  }
  /**
   * End of the day, called with local time (minutes after midnight): from config.nightStopAt
   * until 05:00 a running session asks once if anyone is still flying. "Still flying" puts the
   * question off for an hour; no answer for NIGHT_GRACE_MS stops the session and takes
   * everyone off the list, as if they had all gone home.
   */
  nightTick(now, localMinutes) {
    const c = this.clock;
    if (c.phase === "stopped" || !this.config.nightStop && this.night?.why !== "lights") {
      if (this.night) {
        this.night = null;
        this.onChange();
      }
      return;
    }
    if (this.night) {
      if (now >= this.night.deadline) this.endOfDay();
      return;
    }
    const late = localMinutes >= this.config.nightStopAt || localMinutes < 5 * 60;
    if (!this.config.nightStop || !late || now < this.nightSnoozeUntil) return;
    if (c.startedAt != null && now - c.startedAt < NIGHT_SNOOZE_MS) return;
    this.night = { deadline: now + NIGHT_GRACE_MS, why: "late" };
    this.say(this.config.callouts.texts.nightAsk);
    this.onChange();
  }
  /**
   * RD: when this session ends (epoch ms, the next time the clock shows the time asked for), or
   * null for no end time. Warnings at 30, 20 and 10 minutes before (only those still ahead).
   */
  setFinish(at, now) {
    const c = this.clock;
    c.finishAt = at === null || !Number.isFinite(Number(at)) ? null : Number(at);
    c.lastRound = false;
    this.finishWarned.clear();
    if (c.finishAt !== null) {
      for (const m of FINISH_WARN_MIN) if (c.finishAt - now <= m * 6e4) this.finishWarned.add(m);
    }
    this.onChange();
  }
  /**
   * The end time, called every second. Before it: the warnings. When it comes: in a heat loop,
   * the round being flown is finished first (lastRound; goToNextHeat ends it when the loop
   * would start over); still in the changeover before the round's first heat, or in free
   * flight, or with nobody in a heat: practice ends now.
   */
  finishTick(now) {
    const c = this.clock;
    if (c.finishAt === null || c.phase === "stopped") return;
    const co = this.config.callouts;
    if (c.lastRound) {
      if (c.phase === "freeflight" || c.phase === "waiting") this.finishSession(co.texts.finishNow);
      return;
    }
    const left = c.finishAt - now;
    if (left > 0) {
      const due = FINISH_WARN_MIN.filter((m) => left <= m * 6e4 && !this.finishWarned.has(m));
      if (!due.length) return;
      for (const m of FINISH_WARN_MIN) if (left <= m * 6e4) this.finishWarned.add(m);
      if (co.sessionEnd) this.say(fillText(co.texts.finishWarn, { minutes: Math.ceil(left / 6e4) }));
      this.onChange();
      return;
    }
    const roundNotStarted = c.phase === "changeover" && c.heat === this.nextHeat(0);
    if (c.phase === "freeflight" || c.phase === "waiting" || roundNotStarted) return this.finishSession(co.texts.finishNow);
    c.lastRound = true;
    if (co.sessionEnd) this.say(co.texts.finishLastRound);
    this.onChange();
  }
  /** The end time's done: practice stops and the next session starts clean. */
  finishSession(text2) {
    this.sessionEnded("endTime");
    this.closeTiming(true);
    this.setPhase("stopped", null);
    this.cleanSlate();
    if (this.config.callouts.sessionEnd) this.say(text2);
    this.onChange();
  }
  /** Someone tapped "Still flying": carry on, ask again in an hour. */
  stillFlying(now) {
    if (!this.night) return;
    this.night = null;
    this.nightSnoozeUntil = now + NIGHT_SNOOZE_MS;
    this.say(this.config.callouts.texts.nightSnooze);
    this.onChange();
  }
  /** For the outbox: practice ended, and why. Before the clean start, while the pilots are still known. */
  sessionEnded(reason) {
    const c = this.clock;
    if (c.phase === "stopped") return;
    this.onEvent("session.end", {
      reason,
      startedAt: c.startedAt,
      rounds: c.round,
      heatsRun: c.heatsRun,
      pilots: [...this.pilots.values()].map((p) => p.callsign).sort((a, b) => a.localeCompare(b))
    });
  }
  /**
   * The kiosk webcam's brightness reading (0–255, the picture's average). Dark for a minute
   * means the lights are off; one bright reading means they're on. Readings stop coming
   * (kiosk off, no camera): unknown after three minutes (lightTick).
   */
  lightReading(level, now, exposure) {
    const n = Number(level);
    if (!Number.isFinite(n) || n < 0 || n > 255) throw new EngineError("Brightness is 0 to 255.");
    const l = this.light;
    l.exposure = exposure === "fixed" ? "fixed" : exposure === "auto" ? "auto" : null;
    l.kioskAt = now;
    l.problem = "";
    l.level = Math.round(n);
    l.at = now;
    const dark = this.config.lights.dark;
    if (n < dark) {
      l.darkSince ??= now;
      if (l.state !== "off" && now - l.darkSince >= LIGHTS_OFF_AFTER_MS) this.lightsChanged("off", now);
    } else {
      l.darkSince = null;
      if (l.state !== "on" && (l.state === "unknown" || n >= dark + LIGHT_MARGIN)) this.lightsChanged("on", now);
    }
    this.onChange();
  }
  /**
   * A sweep from the spectrum analyser: `db` = dB above the noise floor in 1 MHz bins starting at
   * `f0` MHz. Levels per channel (mean power within ±8 MHz of its centre) are worked out here.
   */
  spectrumReading(f0, db, now) {
    const start = Number(f0);
    if (!Number.isFinite(start) || start < 4e3 || start > 7e3) throw new EngineError("f0 is the first bin in MHz.");
    if (!Array.isArray(db) || db.length < 1 || db.length > 1e3) throw new EngineError("db is a list of up to 1000 levels.");
    const levels = db.map((v) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(-20, Math.min(100, Math.round(n * 10) / 10)) : 0;
    });
    const sp = this.spectrum;
    Object.assign(sp, { state: "connected", f0: Math.round(start), db: levels, channels: spectrumLevels(Math.round(start), levels), at: now, problem: "", readerAt: now });
    this.onChange();
  }
  /** The reader on the RD PC couldn't read the board, and says why. */
  spectrumProblem(problem, now) {
    this.spectrum.problem = String(problem).replace(/\s+/g, " ").trim().slice(0, 300);
    this.spectrum.readerAt = now;
    this.onChange();
  }
  /** Every second: no sweep for a few seconds = the analyser isn't connected. */
  spectrumTick(now) {
    const sp = this.spectrum;
    if (sp.state === "connected" && (sp.at === null || now - sp.at > SPECTRUM_STALE_MS)) {
      sp.state = "off";
      this.onChange();
    }
  }
  /** The kiosk couldn't read the light, and says why (shown on the console). The light state isn't touched. */
  lightProblem(problem, now) {
    this.light.problem = String(problem).replace(/\s+/g, " ").trim().slice(0, 300);
    this.light.kioskAt = now;
    this.onChange();
  }
  /**
   * Every second: no reading for a while means nobody can tell. Presence also goes out once
   * at start and then every PRESENCE_EVERY_MS even without a change, so Flyday can tell
   * "nobody there" from "tgiFlyDay is off".
   */
  lightTick(now) {
    const l = this.light;
    if (l.state !== "unknown" && l.at !== null && now - l.at > LIGHT_STALE_MS) {
      l.state = "unknown";
      l.darkSince = null;
      this.presenceNow("lights", now);
      this.onChange();
    }
    this.firstTickAt ??= now;
    this.seenNow = now;
    if (this.presenceAt !== null) this.presenceNow("change", now);
    if (this.presenceAt === null) {
      if (this.light.state !== "unknown" || this.clock.phase !== "stopped" || now - this.firstTickAt >= PRESENCE_START_WAIT_MS) {
        this.presenceNow("start", now);
        this.onChange();
      }
    } else if (now - this.presenceAt >= PRESENCE_EVERY_MS) {
      this.presenceNow("heartbeat", now);
      this.onChange();
    }
  }
  lightsChanged(to, now) {
    this.light.state = to;
    this.onEvent("lights", { on: to === "on", level: this.light.level });
    this.presenceNow("lights", now);
    if (to === "off") {
      if (this.config.lights.enabled && this.clock.phase !== "stopped" && !this.night) {
        this.night = { deadline: now + NIGHT_GRACE_MS, why: "lights" };
        this.say(this.config.callouts.texts.lightsOffAsk);
      }
    } else if (this.night?.why === "lights") {
      this.night = null;
    }
    this.onChange();
  }
  /** Somebody used tgiFlyDay just now (kiosk, phone, console): somebody is here. */
  noteActivity(now) {
    this.lastActivity = now;
    this.seenNow = Math.max(this.seenNow, now);
    if (this.presenceAt !== null) this.presenceNow("change", now);
  }
  /**
   * For Flyday: is anybody at the venue? Every clue counts, strongest first: practice running;
   * somebody used tgiFlyDay or flew a timed lap in the last ACTIVE_MS; the kiosk webcam sees the
   * lights on. Lights off with none of those = nobody; no clue at all = can't tell (null).
   * A row goes out when the answer changes (and as a heartbeat); the lights and practice ride along.
   */
  presenceNow(source, now = null) {
    const t = now ?? this.seenNow;
    const flying = this.clock.phase !== "stopped";
    const l = this.light.state;
    const recent = this.lastActivity !== null && t - this.lastActivity < ACTIVE_MS;
    const why2 = flying ? "practice" : recent ? "activity" : l === "on" ? "lights on" : l === "off" ? "lights off" : "no clue";
    const present = flying || recent || l === "on" ? true : l === "off" ? false : null;
    const key = String(present);
    if (key === this.presence && source !== "heartbeat" && source !== "start") return;
    this.presence = key;
    if (now !== null) this.presenceAt = now;
    this.presenceSent = { present, lights: l, practice: flying, why: why2, source, at: now ?? this.presenceSent?.at ?? null };
    const { note: lightsNote, seenAt: kioskSeenAt } = this.kioskNote(t);
    this.onEvent("presence", { present, why: why2, source, lights: l, level: this.light.level, practice: flying, lightsNote, kioskSeenAt });
  }
  /**
   * Why there's no light reading, for Flyday (null while the webcam reads fine): the kiosk's own
   * reason when it spoke in the last 3 minutes, else that it isn't reporting. With the last time
   * the kiosk spoke at all (null: not since tgiFlyDay started).
   */
  kioskNote(now) {
    const k = this.light;
    const seenAt = k.kioskAt;
    if (k.state !== "unknown") return { note: null, seenAt };
    const fresh = seenAt !== null && now - seenAt < LIGHT_STALE_MS;
    const note = fresh && k.problem ? k.problem : seenAt === null ? "the kiosk hasn't reported since tgiFlyDay started" : fresh ? "no light reading yet" : "the kiosk isn't reporting";
    return { note: note.slice(0, 120), seenAt };
  }
  /** Nobody is flying any more: stop, everyone off the list (photos and usual channels stay remembered). */
  endOfDay() {
    this.sessionEnded(this.night?.why === "lights" ? "lights" : "night");
    this.night = null;
    this.nightSnoozeUntil = 0;
    this.closeTiming(true);
    this.clock.startedAt = null;
    this.clock.finishAt = null;
    this.clock.lastRound = false;
    this.setPhase("stopped", null);
    this.cleanSlate();
    this.say(this.config.callouts.texts.nightEnd);
    this.onChange();
  }
  /** The setup a clean start goes back to: the RD's saved defaults when they're sound, else the built-in ones. */
  setupDefaults() {
    const b = DEFAULT_CONFIG;
    const builtIn = { heatSeconds: b.heatSeconds, changeoverSeconds: b.changeoverSeconds, heatCount: b.heatCount, channels: [...b.channels] };
    const d = this.config.sessionDefaults;
    if (!d) return builtIn;
    const ok = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
    try {
      if (!ok(d.heatSeconds, 10, 1800) || !ok(d.changeoverSeconds, 10, 1800) || !ok(d.heatCount, 1, MAX_HEATS)) return builtIn;
      return { heatSeconds: d.heatSeconds, changeoverSeconds: d.changeoverSeconds, heatCount: d.heatCount, channels: this.checkChannels(d.channels) };
    } catch {
      return builtIn;
    }
  }
  /** RD: the setup as it is now becomes what a clean start goes back to. */
  saveDefaults() {
    const c = this.config;
    this.config = { ...c, sessionDefaults: { heatSeconds: c.heatSeconds, changeoverSeconds: c.changeoverSeconds, heatCount: c.heatCount, channels: [...c.channels] } };
    this.onChange();
  }
  /**
   * A clean start for next time: everyone off the list, every heat empty, no channel tweaks,
   * the setup back to its defaults, the session counters and end time cleared. Remembered
   * photos and usual channels, club quads, callouts, sound and the lap times flown stay.
   * Only while stopped (the caller stops first).
   */
  cleanSlate() {
    for (const id of [...this.pilots.keys()]) this.deletePilot(id);
    this.missed.clear();
    const d = this.setupDefaults();
    this.config = { ...this.config, heatSeconds: d.heatSeconds, changeoverSeconds: d.changeoverSeconds, heatCount: d.heatCount, channels: [...d.channels] };
    this.heats = [];
    this.heatChannels = [];
    this.normaliseHeats();
    Object.assign(this.clock, {
      phase: "stopped",
      heat: 0,
      endsAt: null,
      paused: false,
      pausedRemaining: null,
      round: 0,
      heatsRun: 0,
      startedAt: null,
      freeSince: null,
      pauseAfter: false,
      finishAt: null,
      lastRound: false
    });
    this.night = null;
    this.nightSnoozeUntil = 0;
    this.finishWarned.clear();
    this.lineupPending = false;
    this.autoStartPending = false;
  }
  /** A new session: lap history and session bests start over. */
  newSessionTimes() {
    this.closeTiming(true);
    this.runs = [];
    this.sessionBest.clear();
    this.lastTimes = null;
  }
  /** A pilot got a seat: if the session is stopped, the next tick starts it (when autoStart is on). */
  signedIn() {
    if (this.clock.phase === "stopped") this.autoStartPending = true;
  }
  /** Free flight: the one heat with pilots keeps flying, no heat timer, until another heat gets pilots. */
  enterFreeFlight(now) {
    this.setPhase("freeflight", null);
    this.clock.freeSince = now;
    if (!this.live || this.live.heat !== this.clock.heat || this.live.endAt !== null) this.startTiming(now, true);
    if (this.config.callouts.freeFlight) this.say(fillText(this.config.callouts.texts.freeFlight, { heat: this.clock.heat + 1 }));
  }
  /** True when free flight is on and heat h is the only heat with pilots. */
  onlyHeatLeft(h) {
    return this.config.freeFlight && !this.heatIsEmpty(h) && this.heatsInUse() === 1;
  }
  heatsInUse() {
    return this.heats.filter((_, h) => !this.heatIsEmpty(h)).length;
  }
  finishHeat(now) {
    this.tone("end");
    if (this.config.callouts.timeUp) this.say(this.config.callouts.texts.timeUp);
    this.clock.heatsRun++;
    const live = this.live;
    const row = this.heats[this.clock.heat] ?? [];
    const flew = live && live.heat === this.clock.heat && !live.unreliable && this.timer.state === "connected" ? { started: /* @__PURE__ */ new Set([...live.passes.keys()]), slots: live.timed.filter((t) => t.pilotId && row[t.slot] === t.pilotId).map((t) => t.slot) } : null;
    this.recordHeatResult(this.clock.heat, flew?.started ?? null, flew?.slots);
    this.endTiming(now);
    const pauseAfter = this.clock.pauseAfter;
    this.clock.pauseAfter = false;
    if (this.onlyHeatLeft(this.clock.heat)) return this.enterFreeFlight(now);
    this.holdLineup = pauseAfter;
    this.goToNextHeat(now, this.clock.heat + 1);
    this.holdLineup = false;
    if (pauseAfter && this.clock.phase === "changeover") {
      const c = this.clock;
      c.pausedRemaining = this.config.changeoverSeconds * 1e3;
      c.endsAt = null;
      c.paused = true;
      this.lineupPending = true;
      if (this.config.callouts.pauseResume) this.say(this.config.callouts.texts.pausedAfterHeat);
      this.onChange();
    }
  }
  holdLineup = false;
  /** Changeover for the next heat with pilots from `from` on; wait when every heat is empty. */
  goToNextHeat(now, from) {
    const next = this.nextHeat(from);
    if (next < 0) {
      this.enterWaiting(from % this.config.heatCount);
      return;
    }
    if (next <= this.clock.heat && this.clock.lastRound) return this.finishSession(this.config.callouts.texts.finishDone);
    if (next <= this.clock.heat) this.clock.round++;
    this.enterChangeover(now, next);
  }
  enterWaiting(heat) {
    this.clock.heat = heat;
    this.setPhase("waiting", null);
    if (this.config.callouts.sessionStartStop) this.say(this.config.callouts.texts.waiting);
  }
  heatIsEmpty(h) {
    return !(this.heats[h] ?? []).some((id) => id !== null);
  }
  /**
   * After a heat: count pilots who did not start, and drop them after
   * config.dropAfterMissed heats in a row. Pass null when no timer is connected:
   * without detections nobody can be judged absent, so nothing changes.
   */
  recordHeatResult(heat, startedPilotIds, judgedSlots) {
    if (startedPilotIds === null) return;
    const row = this.heats[heat] ?? [];
    for (let s = 0; s < row.length; s++) {
      if (judgedSlots && !judgedSlots.includes(s)) continue;
      const id = row[s];
      if (!id) continue;
      if (startedPilotIds.has(id)) {
        this.missed.set(id, 0);
        continue;
      }
      const n = (this.missed.get(id) ?? 0) + 1;
      this.missed.set(id, n);
      if (n >= this.config.dropAfterMissed) {
        row[s] = null;
        this.missed.delete(id);
      }
    }
  }
  /** The first heat at or after `from` (looping round) that has pilots; -1 when every heat is empty. */
  nextHeat(from) {
    const n = this.config.heatCount;
    for (let i = 0; i < n; i++) {
      const h = (from + i) % n;
      if (!this.heatIsEmpty(h)) return h;
    }
    return -1;
  }
  announceLineup(heat) {
    if (!this.config.callouts.lineup) return;
    const row = this.heats[heat] ?? [];
    const parts = [];
    row.forEach((id, s) => {
      const p = id ? this.pilots.get(id) : void 0;
      if (p) parts.push(fillText(this.config.callouts.texts.lineupPilot, { name: p.spokenName, channel: spokenChannel(this.channelOf(heat, s)) }));
    });
    this.say(fillText(this.config.callouts.texts.lineup, { heat: heat + 1, pilots: parts.length ? parts.join(" ") : "Open heat." }));
  }
  // ---------- lap timing ----------
  /** How many slots per heat are timed: the timer's receivers, when it's connected. */
  timedSlots() {
    return this.config.timer.enabled && this.timer.state === "connected" ? Math.min(this.timer.nodes, this.config.channels.length) : 0;
  }
  /** Timer link: the connection changed. */
  setTimerStatus(status) {
    const next = { ...this.timer, ...status };
    if (next.state === this.timer.state && next.nodes === this.timer.nodes && next.message === this.timer.message) return;
    this.timer = next;
    if (this.live && next.state !== "connected") this.live.unreliable = true;
    this.onChange();
  }
  /** At the arm call: put the timed slots' channels on the receivers and start timing at the BEEP. */
  startTiming(beepAt, free = false) {
    this.closeTiming(false);
    const n = this.timedSlots();
    if (!n || !this.config.timer.enabled) return;
    const heat = this.clock.heat;
    const timed = Array.from({ length: n }, (_, s) => ({ slot: s, pilotId: this.heats[heat]?.[s] ?? null }));
    this.live = { heat, round: this.clock.round, free, startAt: beepAt, endAt: null, timed, passes: /* @__PURE__ */ new Map(), finished: /* @__PURE__ */ new Set() };
    const frequencies = Array.from({ length: this.timer.nodes }, (_, i) => i < n ? CHANNEL_MHZ[this.channelOf(heat, i)] ?? 0 : 0);
    this.onTimer({ type: "start", beepAt, frequencies });
  }
  /** End BEEP (or free flight over): laps in progress may still finish for FINISH_WINDOW_MS. */
  endTiming(now) {
    if (this.live && this.live.endAt === null) {
      this.live.endAt = now;
      this.onChange();
    }
  }
  /** Stop timing: keep the heat's times for the screens and the session bests. */
  closeTiming(stopTimer) {
    const live = this.live;
    if (!live) return;
    this.live = null;
    const rows = this.timesOf(live);
    if (rows.some((r) => r.passes)) this.lastTimes = { heat: live.heat, rows };
    const run = this.runOf(live);
    if (run.laps.length) {
      const row = this.heats[live.heat] ?? [];
      const passes = [...live.passes].filter(([, list]) => list.length).map(([id, list]) => {
        const p = this.pilots.get(id);
        const slot = row.indexOf(id);
        const t = live.timed.find((x) => x.pilotId === id);
        const s = slot >= 0 ? slot : t ? t.slot : -1;
        return {
          name: p?.callsign ?? "?",
          channel: s >= 0 ? this.channelOf(live.heat, s) : null,
          clubQuad: !!(p?.quad && this.config.clubQuads.some((q) => q.name === p.quad)),
          passes: [...list]
        };
      });
      this.onEvent("heat", { ...run, sessionStartedAt: this.clock.startedAt, passes });
      this.runs.push(run);
      if (this.runs.length > 2e3) this.runs.splice(0, this.runs.length - 2e3);
    }
    if (stopTimer) this.onTimer({ type: "stop" });
    this.onChange();
  }
  /** A timing run as kept in the history: laps by pilot name, only pilots with laps. */
  runOf(live) {
    return {
      round: live.round,
      heat: live.heat,
      free: live.free,
      at: live.startAt,
      laps: this.timesOf(live).filter((r) => r.laps.length).map((r) => ({ name: this.pilots.get(r.pilotId)?.callsign ?? "?", laps: r.laps }))
    };
  }
  /**
   * A pilot's laps this session, for their phone: every run they have laps in (the one
   * flying now included), their best lap and best 3 consecutive, and whether those are
   * also the best of everyone this session (SB) or only their own (PB).
   */
  lapReport(name) {
    const key = String(name ?? "").trim().toLowerCase();
    const liveRun = this.live ? this.runOf(this.live) : null;
    const all = liveRun ? [...this.runs, liveRun] : this.runs;
    const min = (a, x) => a === null ? x : x === null ? a : Math.min(a, x);
    let sbLap = null, sb3 = null;
    for (const r of all) for (const e of r.laps) {
      sbLap = min(sbLap, bestLap(e.laps));
      sb3 = min(sb3, bestConsecutive(e.laps, 3));
    }
    const runs = all.flatMap((r) => {
      const mine = r.laps.find((e) => e.name.toLowerCase() === key);
      if (!mine) return [];
      return [{
        round: r.round,
        heat: r.heat,
        free: r.free,
        at: r.at,
        live: r === liveRun,
        laps: mine.laps,
        bestLap: bestLap(mine.laps),
        best3: bestConsecutive(mine.laps, 3),
        best3At: bestWindow(mine.laps, 3)
      }];
    });
    let myLap = null, my3 = null;
    for (const r of runs) {
      myLap = min(myLap, r.bestLap);
      my3 = min(my3, r.best3);
    }
    const pbRun = my3 !== null ? runs.findIndex((r) => r.best3 === my3) : myLap !== null ? runs.findIndex((r) => r.bestLap === myLap) : -1;
    return {
      runs,
      pbRun,
      bestLap: myLap === null ? null : { ms: myLap, sb: myLap === sbLap },
      best3: my3 === null ? null : { ms: my3, sb: my3 === sb3 },
      pbIsSb: pbRun >= 0 && (my3 !== null ? my3 === sb3 : myLap === sbLap)
    };
  }
  /**
   * The RD's view of this session's laps: a leaderboard (best 3 consecutive, then best lap)
   * and every timed heat with each pilot's laps, the one flying now included.
   */
  timesReport() {
    const liveRun = this.live ? this.runOf(this.live) : null;
    const all = liveRun ? [...this.runs, liveRun] : this.runs;
    const min = (a, x) => a === null ? x : x === null ? a : Math.min(a, x);
    const board = /* @__PURE__ */ new Map();
    const runs = all.map((r) => ({
      round: r.round,
      heat: r.heat,
      free: r.free,
      at: r.at,
      live: r === liveRun,
      pilots: r.laps.map((e) => {
        const row = { name: e.name, laps: e.laps, bestLap: bestLap(e.laps), best3: bestConsecutive(e.laps, 3), best3At: bestWindow(e.laps, 3) };
        const key = e.name.toLowerCase();
        const b = board.get(key) ?? { name: e.name, bestLap: null, best3: null, laps: 0, heats: 0 };
        board.set(key, { name: e.name, bestLap: min(b.bestLap, row.bestLap), best3: min(b.best3, row.best3), laps: b.laps + e.laps.length, heats: b.heats + 1 });
        return row;
      }).sort((a, b) => (a.best3 ?? Infinity) - (b.best3 ?? Infinity) || (a.bestLap ?? Infinity) - (b.bestLap ?? Infinity))
    }));
    const leaders = [...board.values()].sort((a, b) => (a.best3 ?? Infinity) - (b.best3 ?? Infinity) || (a.bestLap ?? Infinity) - (b.bestLap ?? Infinity));
    let sbLap = null, sb3 = null;
    for (const l of leaders) {
      sbLap = min(sbLap, l.bestLap);
      sb3 = min(sb3, l.best3);
    }
    return { runs, leaders, sb: { lap: sbLap, best3: sb3 } };
  }
  timesOf(live) {
    const row = this.heats[live.heat] ?? [];
    const out = [];
    for (const t of live.timed) {
      const id = row[t.slot] ?? null;
      if (id) out.push(pilotTimes(id, t.slot, live.passes.get(id) ?? []));
    }
    for (const [id, passes] of live.passes) if (!out.some((o) => o.pilotId === id)) out.push(pilotTimes(id, -1, passes));
    return out;
  }
  /** Timer link: receiver `node` saw a gate pass at `at` (ms, this server's clock). */
  recordPass(node, at) {
    const live = this.live;
    if (!live) return;
    const t = live.timed[node];
    if (!t) return;
    const id = this.heats[live.heat]?.[t.slot] ?? null;
    if (!id) return;
    if (at < live.startAt - 500) return;
    this.lastActivity = Math.max(this.lastActivity ?? 0, at);
    const list = live.passes.get(id) ?? [];
    const prev = list.at(-1);
    if (prev !== void 0 && at - prev < MIN_LAP_MS) return;
    if (live.endAt !== null && at > live.endAt) {
      if (live.finished.has(id) || prev === void 0 || prev > live.endAt || at > live.endAt + FINISH_WINDOW_MS) return;
      live.finished.add(id);
    }
    list.push(at);
    live.passes.set(id, list);
    if (this.night?.why === "lights") this.night = null;
    const times = pilotTimes(id, t.slot, list);
    this.noteBest(id, times);
    if (times.last !== null) this.callLap(id, times.laps.length, times.last);
    this.onChange();
  }
  noteBest(id, t) {
    const b = this.sessionBest.get(id) ?? { bestLap: null, best3: null };
    const min = (a, x) => a === null ? x : x === null ? a : Math.min(a, x);
    this.sessionBest.set(id, { bestLap: min(b.bestLap, t.bestLap), best3: min(b.best3, t.best3) });
  }
  callLap(id, lap, ms) {
    const co = this.config.callouts;
    if (co.gatePassBeep) this.tone("tick");
    const p = this.pilots.get(id);
    if (co.gatePassVoice && p) this.say(fillText(co.texts.gatePass, { name: p.spokenName, lap, laptime: spokenLapTime(ms) }));
  }
  // ---------- RD actions ----------
  action(type, now) {
    const c = this.clock;
    switch (type) {
      case "start":
        if (c.phase !== "stopped") throw new EngineError("Session is already running.");
        this.newSessionTimes();
        c.round = 1;
        c.heatsRun = 0;
        c.startedAt = now;
        this.onEvent("session.start", { startedAt: now });
        if (this.config.callouts.sessionStartStop) this.say(this.config.callouts.texts.sessionStart);
        c.heat = 0;
        this.goToNextHeat(now, 0);
        c.round = 1;
        return;
      case "stop":
        this.sessionEnded("stop");
        this.closeTiming(true);
        c.startedAt = null;
        c.pauseAfter = false;
        c.finishAt = null;
        c.lastRound = false;
        this.setPhase("stopped", null);
        if (this.config.callouts.sessionStartStop) this.say(this.config.callouts.texts.sessionStop);
        return;
      case "reset":
        this.sessionEnded("reset");
        this.closeTiming(true);
        this.setPhase("stopped", null);
        this.cleanSlate();
        this.onChange();
        return;
      case "saveDefaults":
        this.saveDefaults();
        return;
      case "pause":
        if (c.phase === "stopped" || c.phase === "waiting" || c.phase === "freeflight" || c.paused) return;
        c.pausedRemaining = Math.max(0, (c.endsAt ?? now) - now);
        c.endsAt = null;
        c.paused = true;
        if (c.phase === "arming") this.closeTiming(true);
        if (this.config.callouts.pauseResume) this.say(this.config.callouts.texts.paused);
        this.onChange();
        return;
      case "resume":
        if (!c.paused) return;
        if (c.phase === "arming") {
          this.enterArming(now);
          return;
        }
        c.endsAt = now + (c.pausedRemaining ?? 0);
        c.paused = false;
        c.pausedRemaining = null;
        if (this.config.callouts.pauseResume) this.say(this.config.callouts.texts.resumed);
        if (c.phase === "changeover" && this.lineupPending) {
          this.lineupPending = false;
          this.announceLineup(c.heat);
        }
        this.onChange();
        return;
      case "pauseAfter":
        if (c.phase !== "running" && c.phase !== "arming") throw new EngineError("Pause after this heat works while a heat is on.");
        c.pauseAfter = !c.pauseAfter;
        this.onChange();
        return;
      case "startNow":
        if (c.phase !== "changeover") throw new EngineError("Start now only works during the changeover.");
        this.enterArming(now);
        return;
      case "to20": {
        if (c.phase !== "changeover") throw new EngineError("Only works during the changeover.");
        if (c.paused) c.pausedRemaining = JUMP_TO_START_MS;
        else c.endsAt = now + JUMP_TO_START_MS;
        const co = this.config.callouts;
        for (const s of co.changeoverAt) {
          if (s * 1e3 >= JUMP_TO_START_MS) this.calloutsDone.add(s);
          else this.calloutsDone.delete(s);
        }
        if (co.changeoverAt.length) this.say(fillText(co.texts.changeover, { time: durationWords(JUMP_TO_START_MS / 1e3), heat: c.heat + 1 }));
        this.onChange();
        return;
      }
      case "endHeat":
        if (c.phase !== "running") throw new EngineError("No heat is running.");
        this.finishHeat(now);
        return;
      case "skip": {
        if (c.phase === "running") {
          this.finishHeat(now);
          return;
        }
        if (c.phase !== "changeover" && c.phase !== "arming") throw new EngineError("Nothing to skip.");
        c.pauseAfter = false;
        if (c.phase === "arming") this.closeTiming(true);
        this.goToNextHeat(now, c.heat + 1);
        return;
      }
      default:
        throw new EngineError(`Unknown action: ${type}`);
    }
  }
  // ---------- pilots and slots ----------
  /** Kiosk: a pilot types their name and picks a free slot. */
  join(name, heat, slot) {
    const callsign = cleanName(name);
    this.checkSlot(heat, slot);
    if (this.heats[heat][slot] !== null) throw new EngineError("That slot was just taken. Pick another one.");
    const pilot = this.findOrCreatePilot(callsign);
    this.assertNotClub(pilot);
    this.assertNoQuadClash(pilot, heat);
    this.removeFromSlots(pilot.id);
    this.heats[heat][slot] = pilot.id;
    this.missed.set(pilot.id, 0);
    this.signedIn();
    this.onChange();
    return pilot;
  }
  /**
   * Kiosk: a pilot walks in. No choices: they go in the first heat to fly that has a free
   * seat (on their usual channel when that heat has it free), or in a new heat at the end
   * of the loop when every heat is full. Someone already in a heat stays where they are.
   */
  walkIn(name, usual, club = false) {
    const pilot = this.findOrCreatePilot(cleanName(name));
    const onClub = !!this.clubQuadOf(pilot);
    if (!club && onClub) pilot.quad = void 0;
    for (let h2 = 0; h2 < this.heats.length; h2++) {
      const s = this.heats[h2].indexOf(pilot.id);
      if (s >= 0 && club && !onClub) {
        this.heats[h2][s] = null;
        break;
      }
      if (s >= 0) {
        this.onChange();
        return { pilot, heat: h2, slot: s, added: false, already: true, ...this.clubInfo(pilot) };
      }
    }
    if (club) {
      const q = this.pickClubQuad();
      if (!q) {
        this.onChange();
        throw new EngineError("No club quad is working right now. Ask the race director.");
      }
      const r = this.seatOnQuad(pilot, q);
      this.signedIn();
      this.onChange();
      return { pilot, ...r, already: false, ...this.clubInfo(pilot) };
    }
    const order = this.fillOrder();
    let heat = order.find((h2) => this.slotAny(pilot, h2) >= 0);
    const added = heat === void 0;
    if (heat === void 0) heat = this.addHeat();
    if (heat === void 0) {
      this.onChange();
      throw new EngineError(`All ${MAX_HEATS} heats are full. Ask the race director.`);
    }
    const h = heat;
    let slot = usual ? this.heats[h].findIndex((id, i) => id === null && this.channelOf(h, i) === usual) : -1;
    if (slot < 0) slot = this.slotAny(pilot, h);
    this.seat(pilot, h, slot);
    this.signedIn();
    this.onChange();
    return { pilot, heat: h, slot, added, already: false };
  }
  /** Heats in the order a newcomer fills them: the one up next first, the one flying now last.
   *  In free flight the flying heat fills up first: only a full heat makes a second one. */
  fillOrder() {
    return this.clock.phase === "freeflight" ? [this.clock.heat, ...this.loopOrder().filter((h) => h !== this.clock.heat)] : this.loopOrder();
  }
  // ---------- club quads ----------
  /** Club-quad pilots fly their quad's channel: nobody moves them by hand. */
  assertNotClub(p, what = "moved by hand") {
    const q = p && this.clubQuadOf(p);
    if (q) throw new EngineError(`${p.callsign} flies club quad ${q.name} on ${q.channel} and can't be ${what}. Change the quad on the Club quads page.`);
  }
  /** The club quad a pilot is flying, if any. */
  clubQuadOf(p) {
    const k = p.quad?.toLowerCase();
    return k ? this.config.clubQuads.find((q) => q.name.toLowerCase() === k) : void 0;
  }
  onQuad(q) {
    const k = q.name.toLowerCase();
    return [...this.pilots.values()].filter((p) => p.quad?.toLowerCase() === k);
  }
  heatOf(id) {
    return this.heats.findIndex((row) => row.includes(id));
  }
  /** For the kiosk and the phone: the pilot's club quad and who shares it (with their heats). */
  clubInfo(p) {
    const q = this.clubQuadOf(p);
    if (!q) return {};
    return { quad: q.name, mates: this.onQuad(q).filter((m) => m.id !== p.id).map((m) => ({ callsign: m.callsign, heat: this.heatOf(m.id) })) };
  }
  /**
   * A club quad for a pilot without one: the first working quad nobody is on; when all are
   * taken, the working one with the fewest pilots (a random one of those), which is then shared.
   */
  pickClubQuad() {
    const working = this.config.clubQuads.filter((q) => !q.broken);
    if (!working.length) return void 0;
    const free = working.find((q) => this.onQuad(q).length === 0);
    if (free) return free;
    const least = Math.min(...working.map((q) => this.onQuad(q).length));
    const ties = working.filter((q) => this.onQuad(q).length === least);
    return ties[Math.min(ties.length - 1, Math.floor(this.random() * ties.length))];
  }
  /** Put the pilot on club quad q: its channel, in the first heat to fly where that fits (not with a quad-mate). */
  seatOnQuad(p, q) {
    p.quad = q.name;
    let heat = this.fillOrder().find((h) => this.slotKeeping(p, h, q.channel) >= 0);
    const added = heat === void 0;
    if (heat === void 0) heat = this.addHeat();
    if (heat === void 0) throw new EngineError(`All ${MAX_HEATS} heats are full. Ask the race director.`);
    const slot = this.slotKeeping(p, heat, q.channel);
    this.seat(p, heat, slot, q.channel);
    return { heat, slot, added };
  }
  /**
   * RD: the club quads (up to 8): name, channel, broken. A quad that is renamed keeps its
   * pilots; one that changed channel re-seats its pilots on the new channel. Pilots on a quad
   * that broke or was removed get another working club quad (shared if need be), and the
   * voice tells them; with no working quad left they wait without a heat.
   */
  setClubQuads(list) {
    if (!Array.isArray(list)) throw new EngineError("Club quads: a list, please.");
    if (list.length > 8) throw new EngineError("Up to 8 club quads.");
    const next = list.map((x, i) => ({
      name: cleanQuad(x?.name) || `Club ${i + 1}`,
      channel: cleanChannel(x?.channel),
      broken: Boolean(x?.broken)
    }));
    const names = next.map((q) => q.name.toLowerCase());
    if (new Set(names).size !== names.length) throw new EngineError("Every club quad needs its own name.");
    const before = this.config.clubQuads;
    before.forEach((old, i) => {
      const q = next[i];
      if (!q || q.name === old.name) return;
      for (const p of this.onQuad(old)) p.quad = q.name;
    });
    this.config = { ...this.config, clubQuads: next };
    const moved = [];
    const gone = [];
    before.forEach((old, i) => {
      const q = next[i];
      const pilots = q ? this.onQuad(q) : this.pilots.size ? [...this.pilots.values()].filter((p) => p.quad?.toLowerCase() === old.name.toLowerCase()) : [];
      if (!pilots.length) return;
      if (!q || q.broken && !old.broken) {
        gone.push(q?.name ?? old.name);
        for (const p of pilots) {
          this.removeFromSlots(p.id);
          p.quad = void 0;
          const other = this.pickClubQuad();
          if (other) this.seatOnQuad(p, other);
          moved.push(p);
        }
      } else if (q.channel !== old.channel) {
        for (const p of pilots) {
          this.removeFromSlots(p.id);
          this.seatOnQuad(p, q);
        }
      }
    });
    if (moved.length && this.config.callouts.heatsChanged) {
      this.say(fillText(this.config.callouts.texts.clubQuadBroken, { quad: gone.join(" and "), pilots: moved.map((p) => p.spokenName || p.callsign).join(", ") }));
    }
    this.onChange();
    return { moved: moved.map((p) => ({ pilot: p, ...this.clubInfo(p), heat: this.heatOf(p.id) })) };
  }
  // ---------- RD: drag and drop ----------
  /**
   * RD, drag and drop on the heat board: put a pilot in heat h, slot s. An empty slot: they
   * move there. Someone sitting there: the two swap places. A pilot on a club quad keeps its
   * channel: they take the heat's empty slot already on it, else the slot switches to it (for
   * that heat); refused when that channel is taken there. Quad-mates never end up in one heat.
   * All or nothing.
   */
  movePilot(pilotId, heat, slot) {
    this.checkSlot(heat, slot);
    const p = this.pilots.get(pilotId);
    if (!p) throw new EngineError("Unknown pilot.");
    const fromHeat = this.heatOf(p.id);
    const fromSlot = fromHeat >= 0 ? this.heats[fromHeat].indexOf(p.id) : -1;
    if (fromHeat === heat && fromSlot === slot) return { heat, slot };
    const otherId = this.heats[heat][slot];
    const other = otherId ? this.pilots.get(otherId) : void 0;
    const restore = this.backup();
    try {
      this.removeFromSlots(p.id);
      if (other) this.removeFromSlots(other.id);
      const at = this.placeAt(p, heat, slot);
      if (other) {
        if (fromHeat < 0) throw new EngineError(`${p.callsign} has no seat to swap with ${other.callsign}. Drop on an empty slot.`);
        this.placeAt(other, fromHeat, fromSlot);
      }
      this.onChange();
      return at;
    } catch (err) {
      restore();
      throw err;
    }
  }
  /** Seat p at heat h, slot s (or, on a club quad, wherever its channel is in that heat). */
  placeAt(p, h, s) {
    this.assertNoQuadClash(p, h);
    const q = this.clubQuadOf(p);
    if (q && this.channelOf(h, s) !== q.channel) {
      const onIt = this.heats[h].findIndex((id, i) => id === null && this.channelOf(h, i) === q.channel);
      if (onIt >= 0) s = onIt;
      else if (this.heats[h].some((id, i) => i !== s && (id || this.heatChannels[h][i]) && sameFrequency(this.channelOf(h, i), q.channel))) {
        throw new EngineError(`${p.callsign} flies ${q.name} on ${q.channel}, and that channel is already in use in heat ${h + 1}.`);
      }
    }
    if (this.heats[h][s] !== null) throw new EngineError("That slot was just taken.");
    this.seat(p, h, s, q?.channel);
    return { heat: h, slot: s };
  }
  /**
   * RD, drag and drop on the Club quads page: put a pilot on club quad `name` (on its channel,
   * in the first heat it fits, shared if others are on it), or with null, off the club quads
   * (their own quad from now on; their seat stays).
   */
  assignClubQuad(pilotId, name) {
    const p = this.pilots.get(pilotId);
    if (!p) throw new EngineError("Unknown pilot.");
    if (name === null || name === "") {
      if (this.clubQuadOf(p)) p.quad = void 0;
      this.onChange();
      return { quad: null, heat: this.heatOf(p.id) };
    }
    const q = this.config.clubQuads.find((c) => c.name.toLowerCase() === String(name).toLowerCase());
    if (!q) throw new EngineError("No such club quad.");
    if (q.broken) throw new EngineError(`${q.name} is broken. Mark it Working first.`);
    if (p.quad?.toLowerCase() === q.name.toLowerCase()) return { quad: q.name, heat: this.heatOf(p.id) };
    const restore = this.backup();
    try {
      this.removeFromSlots(p.id);
      const r = this.seatOnQuad(p, q);
      this.onChange();
      return { quad: q.name, heat: r.heat };
    } catch (err) {
      restore();
      throw err;
    }
  }
  /** Kiosk: a pilot goes home. They're gone from the session, also from the Pilots list. */
  leave(pilotId) {
    this.deletePilot(pilotId);
  }
  /** The signed-in pilot with this name, if any. */
  pilotNamed(name) {
    const key = cleanName(name).toLowerCase();
    for (const p of this.pilots.values()) if (p.callsign.toLowerCase() === key) return p;
    return void 0;
  }
  /** When each name last tapped their card (lowercased), and what it did. */
  cardTaps = /* @__PURE__ */ new Map();
  /** A card was just linked to this name at the kiosk: the next tap within a moment does nothing. */
  noteCardTap(name, action, now) {
    this.cardTaps.set(cleanName(name).toLowerCase(), { at: now, action });
  }
  /**
   * Kiosk card reader, one reader for both ways: a tap signs the pilot in (like Fly today), the
   * next tap signs them out (like Going home). A second tap within CARD_AGAIN_MS changes nothing,
   * so tapping twice doesn't send anyone home: it shows what the first tap did.
   */
  cardTap(name, now, usual, club = false) {
    const key = cleanName(name).toLowerCase();
    const last = this.cardTaps.get(key);
    const here = this.pilotNamed(name);
    const again = !!last && now - last.at < CARD_AGAIN_MS && last.action === "in" === !!here;
    const say = (k, who) => {
      if (this.config.callouts.cardTaps) this.say(fillText(this.config.callouts.texts[k], { name: who.spokenName || who.callsign }));
    };
    if (again && !here) return { action: "out", again, callsign: cleanName(name) };
    if (here && !again) {
      const gone = { callsign: here.callsign, spokenName: here.spokenName };
      this.leave(here.id);
      this.cardTaps.set(key, { at: now, action: "out" });
      say("cardOut", gone);
      return { action: "out", again: false, callsign: gone.callsign };
    }
    const r = this.walkIn(name, usual, club);
    if (!again) this.cardTaps.set(key, { at: now, action: "in" });
    if (!again) say("cardIn", r.pilot);
    return { action: "in", again, ...r };
  }
  /** RD: put any pilot in any slot (or clear it with null). */
  setSlot(heat, slot, pilotId) {
    this.checkSlot(heat, slot);
    const sitting = this.heats[heat][slot];
    if (sitting && sitting !== pilotId) this.assertNotClub(this.pilots.get(sitting));
    if (pilotId !== null) {
      const pilot = this.pilots.get(pilotId);
      if (!pilot) throw new EngineError("Unknown pilot.");
      if (this.heats[heat][slot] !== pilotId) this.assertNotClub(pilot);
      this.assertNoQuadClash(pilot, heat);
      this.removeFromSlots(pilotId);
    }
    this.heats[heat][slot] = pilotId;
    this.onChange();
  }
  /**
   * RD: sign in pilots who share one quad. They all go on the quad's channel,
   * each in a different heat (the first that fit, in heat order), and are each
   * called by their own name. Heats are added if needed. All or nothing.
   */
  placeSharedQuad(quadName, slot, names) {
    const quad = cleanQuad(quadName);
    if (!quad) throw new EngineError('Give the shared quad a name, e.g. "Club quad 1".');
    this.checkSlot(0, slot);
    const ch = this.config.channels[slot];
    const callsigns = [...new Set(names.map((n) => String(n ?? "").trim()).filter(Boolean).map(cleanName))];
    if (callsigns.length < 1) throw new EngineError("Add the names of the pilots who share this quad.");
    const group = callsigns.map((c) => this.findOrCreatePilot(c));
    const groupIds = new Set(group.map((p) => p.id));
    const key = quad.toLowerCase();
    const undo = this.backup();
    for (const p of this.pilots.values()) if (p.quad?.toLowerCase() === key && !groupIds.has(p.id)) delete p.quad;
    for (const p of group) {
      this.removeFromSlots(p.id);
      p.quad = quad;
    }
    const placed = [];
    for (const p of group) {
      let h = this.heats.findIndex((_, x) => this.slotKeeping(p, x, ch) >= 0);
      if (h < 0) h = this.addHeat() ?? -1;
      if (h < 0) {
        undo();
        throw new EngineError(`Not enough room for ${group.length} pilots on ${ch}, even with ${MAX_HEATS} heats.`);
      }
      this.seat(p, h, this.slotKeeping(p, h, ch), ch);
      placed.push({ pilot: p, heat: h });
    }
    this.onChange();
    return placed;
  }
  // ---------- placement helpers ----------
  /** The channel of a slot in a heat: the heat's own choice, else the session's channel for that slot. */
  channelOf(h, s) {
    return this.heatChannels[h]?.[s] ?? this.config.channels[s];
  }
  /** True when nobody sharing p's quad is in heat h. */
  quadFree(p, h) {
    const key = p.quad?.toLowerCase();
    return !key || !this.heats[h].some((id) => id && id !== p.id && this.pilots.get(id)?.quad?.toLowerCase() === key);
  }
  /**
   * A slot in heat h where p can fly on channel ch: a free slot already on ch, or,
   * when ch isn't used in that heat, any free slot (switched to ch). -1 if none.
   */
  slotKeeping(p, h, ch) {
    if (!this.quadFree(p, h)) return -1;
    const row = this.heats[h];
    const exact = row.findIndex((id, s) => id === null && this.channelOf(h, s) === ch);
    if (exact >= 0) return exact;
    if (row.some((_, s) => sameFrequency(this.channelOf(h, s), ch))) return -1;
    return row.indexOf(null);
  }
  /** Any free slot in heat h for p (on whatever channel it has); -1 if none. */
  slotAny(p, h) {
    return this.quadFree(p, h) ? this.heats[h].indexOf(null) : -1;
  }
  /** Seat p in heat h, slot s; with ch, switch the slot to that channel for this heat. */
  seat(p, h, s, ch) {
    this.heats[h][s] = p.id;
    if (ch && this.channelOf(h, s) !== ch) this.heatChannels[h][s] = ch === this.config.channels[s] ? null : ch;
    this.missed.set(p.id, 0);
  }
  /** Add an empty heat at the end of the loop; its index, or undefined at the limit. */
  addHeat() {
    if (this.config.heatCount >= MAX_HEATS) return void 0;
    this.heats.push(this.config.channels.map(() => null));
    this.heatChannels.push(this.config.channels.map(() => null));
    this.config = { ...this.config, heatCount: this.config.heatCount + 1 };
    return this.heats.length - 1;
  }
  /** Snapshot for all-or-nothing changes; call the result to roll back. */
  backup() {
    const heats = this.heats.map((r) => [...r]);
    const hc = this.heatChannels.map((r) => [...r]);
    const config = this.config;
    const quads = new Map([...this.pilots.values()].map((p) => [p.id, p.quad]));
    return () => {
      this.heats = heats;
      this.heatChannels = hc;
      this.config = config;
      for (const [id, q] of quads) {
        const p = this.pilots.get(id);
        if (p) {
          if (q) p.quad = q;
          else delete p.quad;
        }
      }
    };
  }
  count(h) {
    return this.heats[h].filter(Boolean).length;
  }
  /** Emptiest heats first; heat order breaks ties. */
  byEmptiest(hs) {
    return [...hs].sort((a, b) => this.count(a) - this.count(b) || hs.indexOf(a) - hs.indexOf(b));
  }
  /** Fullest heats first; heat order breaks ties. */
  byFullest(hs) {
    return [...hs].sort((a, b) => this.count(b) - this.count(a) || a - b);
  }
  /**
   * RD: put pilots who aren't in a heat into free slots.
   * Pilots sharing a quad go on that quad's channel, never two in one heat.
   * Everyone else goes to the heat with the fewest pilots, using no more heats than
   * needed, so heats stay even and the loop stays short. When nobody can make room, a new heat is
   * added at the end of the loop (also while the session runs: existing heats don't move).
   * Returns who went where, how many heats were added, and anyone who didn't fit (only
   * when the 40-heat limit is reached).
   */
  distribute(pilotIds) {
    const seated = new Set(this.heats.flat().filter(Boolean));
    const todo = [...new Set(pilotIds)].map((id) => this.pilots.get(id)).filter((p) => !!p && !seated.has(p.id));
    if (!todo.length) throw new EngineError("Everyone picked is already in a heat.");
    const placed = [];
    const unplaced = [];
    const heatsBefore = this.config.heatCount;
    const all = () => this.heats.map((_, h) => h);
    const inUse = all().filter((h) => !this.heatIsEmpty(h));
    const want = Math.max(inUse.length, Math.ceil((seated.size + todo.length) / this.config.channels.length));
    const targets = [...inUse, ...this.loopOrder().filter((h) => this.heatIsEmpty(h))].slice(0, want);
    const pick = (fits) => this.byEmptiest(targets).find(fits) ?? this.byEmptiest(all()).find(fits) ?? this.addHeat();
    const done = (p, h, s, ch) => {
      this.seat(p, h, s, ch);
      placed.push({ pilot: p, heat: h, channel: this.channelOf(h, s) });
    };
    const groups = /* @__PURE__ */ new Map();
    for (const p of todo) if (p.quad) groups.set(p.quad.toLowerCase(), [...groups.get(p.quad.toLowerCase()) ?? [], p]);
    for (const [key, members] of groups) {
      let ch = this.clubQuadOf(members[0])?.channel;
      this.heats.forEach((row, h) => row.forEach((id, s) => {
        if (id && this.pilots.get(id)?.quad?.toLowerCase() === key) ch ??= this.channelOf(h, s);
      }));
      if (!ch) {
        const room = (c) => all().filter((h) => this.slotKeeping(members[0], h, c) >= 0).length;
        ch = [...this.config.channels].sort((a, b) => room(b) - room(a))[0];
      }
      for (const p of members) {
        const h = pick((x) => this.slotKeeping(p, x, ch) >= 0);
        if (h === void 0) {
          unplaced.push(p);
          continue;
        }
        done(p, h, this.slotKeeping(p, h, ch), ch);
      }
    }
    for (const p of todo.filter((p2) => !p2.quad)) {
      const h = pick((x) => this.slotAny(p, x) >= 0);
      if (h === void 0) {
        unplaced.push(p);
        continue;
      }
      done(p, h, this.slotAny(p, h));
    }
    if (placed.length) this.signedIn();
    this.onChange();
    return { placed, unplaced, addedHeats: this.config.heatCount - heatsBefore };
  }
  /** The heat that is flying, arming or up next: compacting never moves pilots in or out of it. */
  lockedHeat() {
    const p = this.clock.phase;
    return p === "stopped" || p === "waiting" ? -1 : this.clock.heat;
  }
  /** Heats in the order they will fly next, starting after the current one. */
  loopOrder() {
    const n = this.config.heatCount;
    const start = this.lockedHeat() >= 0 ? this.lockedHeat() + 1 : 0;
    return Array.from({ length: n }, (_, i) => (start + i) % n);
  }
  /**
   * Place pilots into the given heats, disturbing them as little as possible:
   * first on their own channel (switching a free slot to it if that heat doesn't
   * use it), only then on another channel. `first` heats are filled before `rest`.
   */
  placeKeeping(pending, first, rest, cap = Infinity) {
    const out = [];
    let left = [...pending].sort((a, b) => Number(!first.includes(a.from)) - Number(!first.includes(b.from)));
    const passes = [];
    for (const heats of [first, rest]) for (const limit of cap < Infinity ? [cap, Infinity] : [Infinity]) for (const keep of [true, false]) passes.push([heats, keep, limit]);
    for (const [heats, keep, limit] of passes) {
      {
        const still = [];
        for (const x of left) {
          const club = this.clubQuadOf(x.p);
          if (club) x.ch = club.channel;
          if (club && !keep) {
            still.push(x);
            continue;
          }
          const fits = (hh) => this.count(hh) < limit && (keep ? this.slotKeeping(x.p, hh, x.ch) : this.slotAny(x.p, hh)) >= 0;
          const h = heats.includes(x.from) && fits(x.from) ? x.from : this.byEmptiest(heats).find(fits);
          if (h === void 0) {
            still.push(x);
            continue;
          }
          const s = keep ? this.slotKeeping(x.p, h, x.ch) : this.slotAny(x.p, h);
          this.seat(x.p, h, s, keep ? x.ch : void 0);
          out.push({ pilot: x.p, heat: h, channel: this.channelOf(h, s), from: x.from, changed: this.channelOf(h, s) !== x.ch });
        }
        left = still;
      }
    }
    return { out, left };
  }
  /** A heat is on: pilots are arming or flying (paused or not). Heats can't be compacted then. */
  heatIsLive() {
    const p = this.clock.phase;
    return p === "arming" || p === "running" || p === "freeflight";
  }
  /**
   * RD, between heats: pack everyone into as few heats as possible, so the loop is shorter.
   * Every heat counts, also the one up next. Pilots keep their channel wherever possible;
   * when that would cost an extra heat, they move to another channel (listed so the RD can
   * tell them). Shared quads stay apart. Empty heats are removed and the rest renumbered
   * 1, 2, 3… from the one up next. While a heat is on it refuses: use "Pause after this heat" first.
   */
  compact() {
    if (this.heatIsLive()) throw new EngineError("A heat is on. Compact the heats between heats: press Pause after this heat first.");
    const c = this.clock;
    const n = this.config.heatCount;
    const start = c.phase === "changeover" ? c.heat : 0;
    const order = Array.from({ length: n }, (_, i) => (start + i) % n);
    const nextBefore = c.phase === "changeover" ? [...this.heats[c.heat]].join() : "";
    const keepOrder = [...order].sort((a, b) => this.count(b) - this.count(a) || order.indexOf(a) - order.indexOf(b));
    const pending = [];
    for (const h of order) {
      this.heats[h].forEach((id, s) => {
        const p = id ? this.pilots.get(id) : void 0;
        if (p) pending.push({ p, ch: this.channelOf(h, s), from: h, slot: s });
      });
      this.heats[h] = this.heats[h].map(() => null);
      this.heatChannels[h] = this.heatChannels[h].map(() => null);
    }
    const quadSizes = /* @__PURE__ */ new Map();
    for (const { p } of pending) if (p.quad) quadSizes.set(p.quad.toLowerCase(), (quadSizes.get(p.quad.toLowerCase()) ?? 0) + 1);
    const need = Math.max(Math.ceil(pending.length / this.config.channels.length), ...quadSizes.values(), 0);
    const targets = order.filter((h) => keepOrder.slice(0, need).includes(h));
    const { out, left } = this.placeKeeping(pending, targets, order.filter((h) => !targets.includes(h)), Math.ceil(pending.length / Math.max(need, 1)));
    for (const x of left) {
      if (this.clubQuadOf(x.p)) {
        this.seatOnQuad(x.p, this.clubQuadOf(x.p));
        continue;
      }
      this.seat(x.p, x.from, this.heats[x.from].indexOf(null));
    }
    const before = new Map(pending.map((x) => [x.p.id, x]));
    const moved = out.filter((o) => o.heat !== o.from || o.channel !== before.get(o.pilot.id).ch).length;
    const used = order.filter((h) => !this.heatIsEmpty(h));
    const renumbered = used.some((h, i) => h !== i);
    if ((moved > 0 || renumbered) && this.config.callouts.heatsChanged) this.say(this.config.callouts.texts.heatsChanged);
    if (used.length) {
      this.heats = used.map((h) => this.heats[h]);
      this.heatChannels = used.map((h) => this.heatChannels[h]);
      this.config = { ...this.config, heatCount: used.length };
      c.heat = 0;
    }
    if (c.phase === "changeover" && used.length && [...this.heats[0]].join() !== nextBefore) {
      if (c.paused) this.lineupPending = true;
      else this.announceLineup(0);
    }
    this.onChange();
    return {
      moved,
      channelChanges: out.filter((o) => o.changed).map((o) => ({ pilot: o.pilot, heat: o.heat, channel: o.channel })),
      heatsInUse: this.heats.filter((_, h) => !this.heatIsEmpty(h)).length
    };
  }
  /**
   * RD: empty a heat by moving its pilots into the other heats that fly, fullest
   * first, keeping their channel wherever possible. Pilots with nowhere to go are
   * taken out of heats and listed.
   */
  emptyHeat(heat) {
    this.checkSlot(heat, 0);
    const locked = this.lockedHeat();
    const others = this.byFullest(this.heats.map((_, h) => h).filter((h) => h !== heat && h !== locked && !this.heatIsEmpty(h)));
    const pending = this.heats[heat].map((id, s) => ({ p: id ? this.pilots.get(id) : void 0, ch: this.channelOf(heat, s), from: heat })).filter((x) => !!x.p);
    this.heats[heat] = this.heats[heat].map(() => null);
    const { out, left } = this.placeKeeping(pending, others, []);
    const unplaced = [];
    for (const x of left) {
      const q = this.clubQuadOf(x.p);
      if (!q) {
        unplaced.push(x.p);
        continue;
      }
      this.removeFromSlots(x.p.id);
      try {
        const r = this.seatOnQuad(x.p, q);
        out.push({ pilot: x.p, heat: r.heat, channel: q.channel, from: heat, changed: false });
      } catch {
        unplaced.push(x.p);
      }
    }
    this.onChange();
    return { moved: out.map(({ pilot, heat: heat2, channel, changed }) => ({ pilot, heat: heat2, channel, changed })), unplaced };
  }
  /** RD: the pilots stop sharing this quad. They keep their heats and channels. */
  removeSharedQuad(quadName) {
    const key = cleanQuad(quadName).toLowerCase();
    if (!key) throw new EngineError("Which shared quad?");
    for (const p of this.pilots.values()) if (p.quad?.toLowerCase() === key) delete p.quad;
    this.onChange();
  }
  /** Pilots who share a quad can't fly at the same time. */
  assertNoQuadClash(pilot, heat) {
    const key = pilot.quad?.toLowerCase();
    if (!key) return;
    for (const id of this.heats[heat] ?? []) {
      const other = id && id !== pilot.id ? this.pilots.get(id) : void 0;
      if (other && other.quad?.toLowerCase() === key) {
        throw new EngineError(`${pilot.callsign} shares a quad with ${other.callsign}, who is already in heat ${heat + 1}. Pick another heat.`);
      }
    }
  }
  addPilot(callsign) {
    const p = this.findOrCreatePilot(cleanName(callsign));
    this.onChange();
    return p;
  }
  updatePilot(id, patch) {
    const p = this.pilots.get(id);
    if (!p) throw new EngineError("Unknown pilot.");
    if (patch.quad !== void 0) {
      const before = p.quad;
      p.quad = cleanQuad(patch.quad) || void 0;
      const heat = this.heats.findIndex((row) => row.includes(p.id));
      if (heat >= 0) {
        try {
          this.assertNoQuadClash(p, heat);
        } catch (err) {
          p.quad = before;
          throw err;
        }
      }
    }
    if (patch.callsign !== void 0) p.callsign = cleanName(patch.callsign);
    if (patch.spokenName !== void 0) p.spokenName = String(patch.spokenName).trim() || p.callsign;
    this.onChange();
  }
  /** RD: the pilot's photo changed (a new version token), or was removed (null). */
  setPilotPhoto(id, version) {
    const p = this.pilots.get(id);
    if (!p) throw new EngineError("No such pilot.");
    if (version) p.photo = version;
    else delete p.photo;
    this.onChange();
  }
  deletePilot(id) {
    this.removeFromSlots(id);
    this.pilots.delete(id);
    this.missed.delete(id);
    this.onChange();
  }
  findOrCreatePilot(callsign) {
    const key = callsign.toLowerCase();
    for (const p2 of this.pilots.values()) if (p2.callsign.toLowerCase() === key) return p2;
    const p = { id: this.newId(), callsign, spokenName: callsign };
    this.pilots.set(p.id, p);
    return p;
  }
  removeFromSlots(pilotId) {
    for (const row of this.heats) for (let s = 0; s < row.length; s++) if (row[s] === pilotId) row[s] = null;
  }
  checkSlot(heat, slot) {
    if (!Number.isInteger(heat) || heat < 0 || heat >= this.config.heatCount) throw new EngineError("No such heat.");
    if (!Number.isInteger(slot) || slot < 0 || slot >= this.config.channels.length) throw new EngineError("No such slot.");
  }
  // ---------- setup ----------
  /**
   * Change the session setup. All of it can change while a session runs:
   * heats can only be removed from the end of the loop when they're empty.
   */
  setConfig(patch) {
    const next = { ...this.config };
    const num2 = (v, min, max, label) => {
      const n = Number(v);
      if (!Number.isFinite(n) || n < min || n > max) throw new EngineError(`${label} must be between ${min} and ${max}.`);
      return Math.round(n);
    };
    if (patch.heatSeconds !== void 0) next.heatSeconds = num2(patch.heatSeconds, 10, 1800, "Heat length");
    if (patch.changeoverSeconds !== void 0) next.changeoverSeconds = num2(patch.changeoverSeconds, 10, 1800, "Changeover");
    if (patch.heatCount !== void 0) {
      next.heatCount = num2(patch.heatCount, 1, MAX_HEATS, "Number of heats");
      for (let h = next.heatCount; h < this.config.heatCount; h++) {
        if (!this.heatIsEmpty(h)) throw new EngineError(`Heat ${h + 1} still has pilots. Empty it first.`);
      }
      const p = this.clock.phase;
      if (this.clock.heat >= next.heatCount && p !== "stopped" && p !== "waiting") {
        throw new EngineError(`Heat ${this.clock.heat + 1} is on right now. Remove it after it's done.`);
      }
    }
    if (patch.channels !== void 0) this.checkChannels(patch.channels);
    if (patch.freeFlight !== void 0) next.freeFlight = Boolean(patch.freeFlight);
    if (patch.autoStart !== void 0) next.autoStart = Boolean(patch.autoStart);
    if (patch.nightStop !== void 0) next.nightStop = Boolean(patch.nightStop);
    if (patch.kioskSleep !== void 0) next.kioskSleep = Boolean(patch.kioskSleep);
    if (patch.nightStopAt !== void 0 && Number.isInteger(Number(patch.nightStopAt)) && Number(patch.nightStopAt) >= 0 && Number(patch.nightStopAt) < 1440) next.nightStopAt = Number(patch.nightStopAt);
    if (patch.timer !== void 0) next.timer = cleanTimer(patch.timer, next.timer);
    if (patch.lights !== void 0) next.lights = cleanLights(patch.lights, next.lights);
    if (patch.spectrum !== void 0) next.spectrum = cleanSpectrum(patch.spectrum, next.spectrum);
    if (patch.cloud !== void 0) next.cloud = cleanCloud(patch.cloud, next.cloud);
    if (patch.callouts !== void 0) next.callouts = cleanCallouts(patch.callouts, next.callouts);
    if (patch.sound !== void 0) next.sound = cleanSound(patch.sound, next.sound);
    if (this.clock.heat >= next.heatCount) this.clock.heat = 0;
    this.config = next;
    this.normaliseHeats();
    if (patch.channels !== void 0) return this.setChannels(patch.channels);
    this.onChange();
  }
  /**
   * RD: the session's channels, one per slot (so their number is the pilots per heat).
   * Pilots on a slot that goes away are put back in heats (keeping their channel
   * where possible, adding heats if needed).
   */
  /** A valid channel set (throws otherwise): 1–8 of our channels, no two on one frequency. */
  checkChannels(list) {
    if (!Array.isArray(list)) throw new EngineError("Channels must be a list, e.g. R1 R2 F2 F4.");
    const ch = list.map(cleanChannel);
    if (ch.length < 1 || ch.length > 8) throw new EngineError("A heat has 1 to 8 pilots.");
    if (new Set(ch).size !== ch.length) throw new EngineError("Each channel can only be used once.");
    ch.forEach((a, i) => ch.forEach((b, j) => {
      if (i < j && sameFrequency(a, b)) throw new EngineError(`${a} and ${b} are the same frequency (${CHANNEL_MHZ[a]} MHz).`);
    }));
    return ch;
  }
  setChannels(list) {
    const ch = this.checkChannels(list);
    const displaced = [];
    this.heats.forEach((row, h) => row.forEach((id, s) => {
      const p = id ? this.pilots.get(id) : void 0;
      if (p && s >= ch.length) displaced.push({ p, ch: this.channelOf(h, s), from: h });
    }));
    this.config = { ...this.config, channels: ch };
    this.normaliseHeats();
    let result = { placed: [] };
    if (displaced.length) {
      const all = this.heats.map((_, h) => h);
      const { out, left } = this.placeKeeping(displaced, this.byFullest(all), []);
      for (const x of left) {
        const h = this.addHeat();
        if (h === void 0) break;
        this.seat(x.p, h, this.slotKeeping(x.p, h, x.ch) >= 0 ? this.slotKeeping(x.p, h, x.ch) : 0, x.ch);
        out.push({ pilot: x.p, heat: h, channel: this.channelOf(h, this.heats[h].indexOf(x.p.id)), from: x.from, changed: false });
      }
      result = { placed: out.map(({ pilot, heat, channel }) => ({ pilot, heat, channel })) };
    }
    this.onChange();
    return result;
  }
  /** RD: how many pilots fly in each heat. New slots get the next free common channel. */
  setPilotsPerHeat(n) {
    const count = Math.round(Number(n));
    if (!(count >= 1 && count <= 8)) throw new EngineError("A heat has 1 to 8 pilots.");
    const list = this.config.channels.slice(0, count);
    while (list.length < count) list.push(bestChannels(list, 1)[0]);
    return this.setChannels(list);
  }
  /** RD: change a slot's channel in every heat (heats that chose their own channel there keep it). */
  setSlotChannel(slot, channel) {
    this.checkSlot(0, slot);
    const list = [...this.config.channels];
    list[slot] = cleanChannel(channel);
    return this.setChannels(list);
  }
  /** RD: change one slot's channel in one heat only; null goes back to the session's channel. */
  setHeatChannel(heat, slot, channel) {
    this.checkSlot(heat, slot);
    const sitting = this.heats[heat][slot];
    if (sitting) this.assertNotClub(this.pilots.get(sitting), "put on another channel");
    const ch = channel ? cleanChannel(channel) : this.config.channels[slot];
    this.heats[heat].forEach((_, s) => {
      const other = this.channelOf(heat, s);
      if (s === slot || !sameFrequency(other, ch)) return;
      throw new EngineError(other === ch ? `${ch} is already used in heat ${heat + 1}.` : `${ch} is the same frequency as ${other}, already used in heat ${heat + 1}.`);
    });
    this.heatChannels[heat][slot] = ch === this.config.channels[slot] ? null : ch;
    this.onChange();
  }
  // ---------- output ----------
  snapshot(now) {
    return {
      serverNow: now,
      // The timer password stays on the RD PC.
      config: {
        ...this.config,
        timer: { ...this.config.timer, password: "", passwordSet: !!this.config.timer.password },
        cloud: { ...this.config.cloud, key: "", keySet: !!this.config.cloud.key }
      },
      light: this.light,
      spectrum: this.spectrum,
      presenceSent: this.presenceSent,
      clock: this.clock,
      pilots: [...this.pilots.values()].sort((a, b) => a.callsign.localeCompare(b.callsign)),
      heats: this.heats.map((row, h) => ({
        index: h,
        slots: row.map((id, s) => ({ channel: this.channelOf(h, s), own: this.heatChannels[h]?.[s] != null, pilotId: id }))
      })),
      nextHeat: this.clock.phase === "running" && this.nextHeat(this.clock.heat + 1) >= 0 ? this.nextHeat(this.clock.heat + 1) : null,
      calloutChoices: { changeover: CHANGEOVER_CALLOUT_CHOICES, heat: HEAT_CALLOUT_CHOICES },
      allChannels: ALL_CHANNELS,
      channelMhz: CHANNEL_MHZ,
      night: this.night,
      timing: {
        timer: this.timer,
        timedSlots: this.timedSlots(),
        live: this.live ? {
          heat: this.live.heat,
          startAt: this.live.startAt,
          endAt: this.live.endAt,
          finishUntil: this.live.endAt === null ? null : this.live.endAt + FINISH_WINDOW_MS,
          rows: this.timesOf(this.live)
        } : null,
        last: this.lastTimes,
        best: Object.fromEntries(this.sessionBest)
      },
      channelPreference: CHANNEL_PREFERENCE,
      clearMhz: CLEAR_MHZ
    };
  }
  say(text2) {
    this.onAudio({ kind: "say", text: text2 });
  }
  tone(tone) {
    this.onAudio({ kind: "tone", tone });
  }
};
function cleanName(name) {
  const n = String(name ?? "").replace(/\s+/g, " ").trim();
  if (!n) throw new EngineError("Type your pilot name.");
  if (n.length > 24) throw new EngineError("Pilot name is too long (max 24 characters).");
  return n;
}
function cleanTimer(patch, current) {
  const out = { ...current };
  if (patch.enabled !== void 0) out.enabled = Boolean(patch.enabled);
  if (patch.host !== void 0) {
    const host = String(patch.host).trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (host && !/^[A-Za-z0-9.-]+(:\d{1,5})?$/.test(host)) throw new EngineError("The timer address looks like 192.168.1.50 or rotorhazard.local:5000.");
    out.host = host;
  }
  if (patch.user !== void 0) out.user = String(patch.user).trim().slice(0, 60);
  if (patch.password !== void 0 && patch.password !== "") out.password = String(patch.password).slice(0, 100);
  return out;
}
function cleanSpectrum(patch, current) {
  const out = { ...current };
  if (patch.enabled !== void 0) out.enabled = Boolean(patch.enabled);
  if (patch.gain !== void 0) {
    const n = Math.round(Number(patch.gain));
    if (!(n >= 0 && n <= 127)) throw new EngineError("Gain is 0 to 127.");
    out.gain = n;
  }
  return out;
}
function cleanLights(patch, current) {
  const out = { ...current };
  if (patch.enabled !== void 0) out.enabled = Boolean(patch.enabled);
  if (patch.dark !== void 0) {
    const n = Math.round(Number(patch.dark));
    if (!(n >= 1 && n <= 200)) throw new EngineError("The dark line is between 1 and 200.");
    out.dark = n;
  }
  return out;
}
var FLYDAY_PATH = "/api/hz/tgiflyday/";
function cleanServerUrl(raw) {
  const text2 = String(raw ?? "").trim();
  if (!text2) return "";
  if (!/^https:\/\//i.test(text2)) throw new EngineError("The address starts with https:// (only secure addresses).");
  let u;
  try {
    u = new URL(text2);
  } catch {
    throw new EngineError("That address doesn't look right, e.g. https://flyday.tail543cf5.ts.net:8445");
  }
  if (u.protocol !== "https:" || !u.hostname) throw new EngineError("The address starts with https:// (only secure addresses).");
  if (u.username || u.password) throw new EngineError("No login in the address: the token goes in the Key field.");
  if (u.search) throw new EngineError("No ?\u2026 in the address.");
  let path = u.pathname.replace(/\/(hello|upload)\/?$/, "/");
  if (path === "/") path = FLYDAY_PATH;
  if (!path.endsWith("/")) path += "/";
  u.pathname = path;
  u.hash = "";
  const out = u.toString();
  if (out.length > 500) throw new EngineError("That address is too long.");
  return out;
}
function cleanCloud(patch, current) {
  const out = { ...current };
  if (patch.enabled !== void 0) out.enabled = Boolean(patch.enabled);
  if (patch.url !== void 0) out.url = cleanServerUrl(patch.url);
  if (patch.key !== void 0 && patch.key !== "") out.key = String(patch.key).trim().slice(0, 2e3);
  if (patch.venue !== void 0) out.venue = String(patch.venue).replace(/\s+/g, " ").trim().slice(0, 40);
  return out;
}
function cleanCallouts(patch, current) {
  const out = { ...current };
  for (const k of ["sessionStartStop", "lineup", "arm", "readyBeeps", "finalBeeps", "timeUp", "pauseResume", "freeFlight", "heatsChanged", "sessionEnd", "gatePassBeep", "gatePassVoice", "cardTaps"]) {
    if (patch[k] !== void 0) out[k] = Boolean(patch[k]);
  }
  if (patch.texts && typeof patch.texts === "object") {
    const texts = { ...out.texts };
    for (const k of Object.keys(DEFAULT_CONFIG.callouts.texts)) {
      const v = patch.texts[k];
      if (v !== void 0) texts[k] = String(v).replace(/\s+/g, " ").trim().slice(0, 200) || DEFAULT_CONFIG.callouts.texts[k];
    }
    out.texts = texts;
  }
  const pick = (v, allowed) => Array.isArray(v) ? [...new Set(v.map(Number).filter((n) => allowed.includes(n)))].sort((a, b) => b - a) : void 0;
  out.changeoverAt = pick(patch.changeoverAt, CHANGEOVER_CALLOUT_CHOICES) ?? out.changeoverAt;
  out.heatAt = pick(patch.heatAt, HEAT_CALLOUT_CHOICES) ?? out.heatAt;
  return out;
}
var BEEPS = ["standard", "loud", "horn", "whistle"];
function cleanSound(patch, current) {
  const out = { ...current };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v)));
  if (patch.voice !== void 0) out.voice = String(patch.voice).slice(0, 200);
  if (patch.voiceRate !== void 0 && Number.isFinite(Number(patch.voiceRate))) out.voiceRate = clamp(patch.voiceRate, 0.5, 2);
  if (patch.voiceVolume !== void 0 && Number.isFinite(Number(patch.voiceVolume))) out.voiceVolume = clamp(patch.voiceVolume, 0, 1);
  if (patch.beepVolume !== void 0 && Number.isFinite(Number(patch.beepVolume))) out.beepVolume = clamp(patch.beepVolume, 0, 1);
  if (patch.beep !== void 0) {
    if (!BEEPS.includes(patch.beep)) throw new EngineError("Unknown beep style.");
    out.beep = patch.beep;
  }
  return out;
}
function cleanQuad(name) {
  return String(name ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
}
function spokenChannel(ch) {
  if (!ch) return "no channel";
  return ch.replace(/^([A-Z]+)(\d+)$/i, "$1, $2");
}

// server/tracks.ts
var import_node_fs4 = require("node:fs");
var import_node_crypto2 = require("node:crypto");
var import_node_path4 = require("node:path");
var KIT_MAX = { gate: 20, cube: 6, ring: 10, ladder3: 3, ladder5: 3, flag: 6 };
function cleanKit(k) {
  if (!k || typeof k !== "object") return null;
  const out = {};
  for (const t of Object.keys(KIT_MAX)) out[t] = Math.round(num(k[t], 0, KIT_MAX[t]));
  return out;
}
var HISTORY = 10;
var num = (v, lo, hi) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : 0;
};
function cleanTrack(b, now = /* @__PURE__ */ new Date()) {
  const t = b?.track ?? b;
  const seed = Number(t?.seed);
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw new EngineError("That track has no proper number.");
  const o = t?.opts ?? {};
  if (o.style !== "flowing" && o.style !== "technical") throw new EngineError("Unknown track style.");
  const opts = { style: o.style, pieces: Math.round(num(o.pieces, 6, 15)) || 15, rings: !!o.rings, flags: !!o.flags };
  if (o.zigzag) opts.zigzag = true;
  const kit = cleanKit(o.kit);
  if (kit) opts.kit = kit;
  const edits = {};
  for (const [k, e] of Object.entries(t?.edits ?? {}).slice(0, 40)) {
    if (!/^\d{1,2}$/.test(k) || !e || typeof e !== "object") continue;
    const x = e, ed = { dx: Math.round(num(x.dx, -26, 26) * 100) / 100, dy: Math.round(num(x.dy, -26, 26) * 100) / 100, rot: Math.round(num(x.rot, 0, 359)) };
    if (ed.dx || ed.dy || ed.rot) edits[k] = ed;
  }
  const removed = [...new Set((Array.isArray(t?.removed) ? t.removed : []).map(Number))].filter((i) => Number.isInteger(i) && i > 0 && i < 40).slice(0, 40);
  const TYPES3 = ["gate", "cube", "ladder3", "ladder5", "ring", "flag"];
  const added = (Array.isArray(t?.added) ? t.added : []).slice(0, 20).filter((a) => a && TYPES3.includes(a.type)).map((a) => ({ type: a.type, x: Math.round(num(a.x, 0, 30) * 100) / 100, y: Math.round(num(a.y, 0, 30) * 100) / 100, rot: Math.round(num(a.rot, 0, 359)) }));
  const ladders = {};
  for (const [k, l] of Object.entries(t?.ladders ?? {}).slice(0, 10)) {
    if (!/^(\d{1,2}|a\d{1,2})$/.test(k) || !l || typeof l !== "object") continue;
    const x = l;
    ladders[k] = { mode: x.mode === "up" || x.mode === "down" ? x.mode : "once", n: Math.round(num(x.n, 1, 5)), at: Math.round(num(x.at, 0, 4)) };
  }
  const code2 = String(t?.code ?? "").replace(/[^A-Z0-9-]/gi, "").slice(0, 12);
  const from = String(b?.from ?? "").replace(/[^a-z]/g, "").slice(0, 12) || "page";
  const order = {};
  for (const [k, v] of Object.entries(t?.order ?? {}).slice(0, 40)) if (/^(\d{1,2}|a\d{1,2})$/.test(k) && k !== "0") order[k] = Math.round(num(v, 2, 99));
  return { seed, opts, edits, ...removed.length ? { removed } : {}, ...added.length ? { added } : {}, ...Object.keys(ladders).length ? { ladders } : {}, ...Object.keys(order).length ? { order } : {}, code: code2, savedAt: now.toISOString(), from };
}
var PIN_TRIES = 5;
var PIN_WAIT_MS = 6e4;
var pinHash = (salt, pin) => (0, import_node_crypto2.createHash)("sha256").update(salt + ":" + pin).digest("hex");
function cleanPin(v) {
  const p = String(v ?? "").trim();
  if (!/^\d{4,8}$/.test(p)) throw new EngineError("A PIN is 4 to 8 digits.");
  return p;
}
var TrackStore = class {
  data = { today: null, history: [] };
  file;
  pinFile;
  pin = null;
  wrong = 0;
  waitUntil = 0;
  constructor(file, pinFile = file.replace(/\.json$/, "") + "-pin.json") {
    this.file = file;
    this.pinFile = pinFile;
    try {
      const p = JSON.parse((0, import_node_fs4.readFileSync)(pinFile, "utf8"));
      if (p?.salt && p?.hash) this.pin = { salt: String(p.salt), hash: String(p.hash) };
    } catch {
    }
    try {
      const d = JSON.parse((0, import_node_fs4.readFileSync)(file, "utf8"));
      this.data = { today: d.today ?? null, history: Array.isArray(d.history) ? d.history.slice(0, HISTORY) : [], kit: cleanKit(d.kit) };
    } catch {
    }
  }
  get locked() {
    return !!this.pin;
  }
  /** What screens get: the tracks and whether saving asks for the PIN. */
  view() {
    return { ...this.data, locked: this.locked };
  }
  /** Throws unless the PIN is right (or there is none). Five wrong in a row: a minute's wait. */
  checkPin(v, now = Date.now()) {
    if (!this.pin) return;
    if (now < this.waitUntil) throw new EngineError("Too many wrong PINs. Try again in a minute.");
    const p = String(v ?? "").trim();
    const a = Buffer.from(pinHash(this.pin.salt, p), "hex"), b = Buffer.from(this.pin.hash, "hex");
    if (a.length === b.length && (0, import_node_crypto2.timingSafeEqual)(a, b)) {
      this.wrong = 0;
      return;
    }
    this.wrong++;
    if (this.wrong >= PIN_TRIES) {
      this.wrong = 0;
      this.waitUntil = now + PIN_WAIT_MS;
      throw new EngineError("Too many wrong PINs. Try again in a minute.");
    }
    throw new EngineError("Wrong PIN.");
  }
  /** A new PIN (the current one first, when there is one); pin null = no PIN any more. */
  setPin(body, now = Date.now()) {
    this.checkPin(body?.old, now);
    if (body?.pin == null || body.pin === "") {
      this.pin = null;
      try {
        (0, import_node_fs4.unlinkSync)(this.pinFile);
      } catch {
      }
      return { locked: false };
    }
    const salt = (0, import_node_crypto2.randomBytes)(12).toString("hex");
    this.pin = { salt, hash: pinHash(salt, cleanPin(body.pin)) };
    try {
      (0, import_node_fs4.mkdirSync)((0, import_node_path4.dirname)(this.pinFile), { recursive: true });
      (0, import_node_fs4.writeFileSync)(this.pinFile, JSON.stringify(this.pin));
    } catch {
    }
    return { locked: true };
  }
  save(body, now = /* @__PURE__ */ new Date()) {
    this.checkPin(body?.pin, now.getTime());
    const t = cleanTrack(body, now);
    const prev = this.data.today;
    const same = prev && prev.seed === t.seed && JSON.stringify(prev.opts) === JSON.stringify(t.opts);
    const history = prev && !same ? [prev, ...this.data.history] : this.data.history;
    this.data = { ...this.data, today: t, history: history.filter((h) => !(h.seed === t.seed && JSON.stringify(h.opts) === JSON.stringify(t.opts))).slice(0, HISTORY) };
    this.write();
    return this.data;
  }
  /** The club's kit, what tracks are made from (behind the same PIN as saving). */
  setKit(body, now = Date.now()) {
    this.checkPin(body?.pin, now);
    const kit = cleanKit(body?.kit);
    if (!kit) throw new EngineError("That kit list is empty.");
    this.data = { ...this.data, kit };
    this.write();
    return this.data;
  }
  write() {
    try {
      (0, import_node_fs4.mkdirSync)((0, import_node_path4.dirname)(this.file), { recursive: true });
      (0, import_node_fs4.writeFileSync)(this.file + ".tmp", JSON.stringify(this.data, null, 1));
      (0, import_node_fs4.renameSync)(this.file + ".tmp", this.file);
    } catch {
    }
  }
};

// server/store.ts
var import_node_fs5 = require("node:fs");
var import_node_path5 = require("node:path");
function load(file) {
  try {
    return JSON.parse((0, import_node_fs5.readFileSync)(file, "utf8"));
  } catch (err) {
    if (err?.code !== "ENOENT") console.warn(`Could not read ${file}, starting fresh:`, err.message);
    return {};
  }
}
function saver(file, get2) {
  let timer = null;
  const write = () => {
    timer = null;
    (0, import_node_fs5.mkdirSync)((0, import_node_path5.dirname)(file), { recursive: true });
    const tmp = `${file}.tmp`;
    (0, import_node_fs5.writeFileSync)(tmp, JSON.stringify(get2(), null, 2));
    (0, import_node_fs5.renameSync)(tmp, file);
  };
  return {
    soon() {
      if (!timer) timer = setTimeout(write, 300);
    },
    now() {
      if (timer) clearTimeout(timer);
      write();
    }
  };
}

// server/rotorhazard.ts
var READY = 0;
var RECONNECT_MS = 4e3;
var SYNC_EVERY_MS = 2e4;
var RotorHazardLink = class {
  ws = null;
  key = "";
  ackId = 0;
  acks = /* @__PURE__ */ new Map();
  retry = null;
  syncTimer = null;
  lastHeard = 0;
  /** Our clock minus RotorHazard's (ms), from the best round trip so far. */
  offset = null;
  bestRtt = Infinity;
  raceStatus = READY;
  /** When the current race started, in our clock. */
  raceStart = null;
  planned = null;
  /** Passes already handed to the engine, per receiver (by RotorHazard time stamp). */
  seen = [];
  loginChecked = false;
  engine;
  log;
  constructor(engine2, log = () => {
  }) {
    this.engine = engine2;
    this.log = log;
    setInterval(() => this.update(), 1e3);
  }
  /** Connect, reconnect or disconnect to match the settings. Called every second. */
  update() {
    const cfg = this.engine.config.timer;
    const key = cfg.enabled && cfg.host ? `${cfg.host}|${cfg.user}|${cfg.password}` : "";
    if (key !== this.key) {
      this.key = key;
      this.close();
      if (!key) this.engine.setTimerStatus({ state: "off", nodes: 0, message: "" });
      else this.open(cfg);
      return;
    }
    if (this.ws && Date.now() - this.lastHeard > 6e4) {
      this.engine.setTimerStatus({ state: "connecting", message: "No answer from the timer, reconnecting\u2026" });
      this.close();
      this.scheduleRetry();
    }
  }
  /** Engine command: receivers to the timed channels and start at the BEEP, or stop. */
  command(cmd) {
    if (!this.ready()) return;
    if (cmd.type === "stop") {
      this.emit("stop_race");
      this.emit("discard_laps");
      this.raceStart = null;
      this.planned = null;
      return;
    }
    if (this.raceStatus !== READY) {
      this.emit("stop_race");
      this.emit("discard_laps");
    }
    cmd.frequencies.forEach((frequency, node) => this.emit("set_frequency", { node, frequency }));
    this.seen = cmd.frequencies.map(() => /* @__PURE__ */ new Set());
    this.planned = cmd.beepAt;
    this.raceStart = cmd.beepAt;
    if (this.offset !== null) this.emit("stage_race", { start_time_s: (cmd.beepAt - this.offset) / 1e3 });
    else this.emit("stage_race");
  }
  ready() {
    return this.ws?.readyState === WebSocket.OPEN && this.engine.timer.state === "connected";
  }
  open(cfg) {
    const host = cfg.host.includes(":") ? cfg.host : `${cfg.host}:5000`;
    const url = `ws://${host}/socket.io/?EIO=4&transport=websocket`;
    this.engine.setTimerStatus({ state: "connecting", nodes: 0, message: `Connecting to ${host}\u2026` });
    let ws;
    try {
      const headers = {};
      if (cfg.user || cfg.password) headers.Authorization = "Basic " + Buffer.from(`${cfg.user}:${cfg.password}`).toString("base64");
      ws = new WebSocket(url, { headers });
    } catch (err) {
      this.engine.setTimerStatus({ state: "error", message: `Bad timer address: ${err.message}` });
      return;
    }
    this.ws = ws;
    this.lastHeard = Date.now();
    this.loginChecked = false;
    ws.onmessage = (ev) => this.onPacket(String(ev.data));
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.forget();
      if (this.key) {
        this.engine.setTimerStatus({ state: "connecting", nodes: 0, message: `Can't reach the timer at ${host}. Is it on and cabled? Retrying\u2026` });
        this.scheduleRetry();
      }
    };
    ws.onerror = () => {
    };
  }
  close() {
    if (this.retry) clearTimeout(this.retry);
    if (this.syncTimer) clearInterval(this.syncTimer);
    this.retry = this.syncTimer = null;
    const ws = this.ws;
    this.ws = null;
    try {
      ws?.close();
    } catch {
    }
    this.forget();
  }
  /** Connection gone: drop everything tied to it. A rebooted timer has a new clock, so measure it again. */
  forget() {
    if (this.syncTimer) clearInterval(this.syncTimer);
    this.syncTimer = null;
    this.acks.clear();
    this.offset = null;
    this.bestRtt = Infinity;
    this.raceStatus = READY;
  }
  scheduleRetry() {
    if (this.retry || !this.key) return;
    this.retry = setTimeout(() => {
      this.retry = null;
      if (this.key && !this.ws) this.open(this.engine.config.timer);
    }, RECONNECT_MS);
  }
  send(packet) {
    try {
      this.ws?.send(packet);
    } catch {
    }
  }
  emit(event, data, ack) {
    const args = data === void 0 ? [event] : [event, data];
    if (ack) {
      const id = ++this.ackId;
      this.acks.set(id, ack);
      this.send(`42${id}${JSON.stringify(args)}`);
    } else this.send(`42${JSON.stringify(args)}`);
  }
  onPacket(p) {
    this.lastHeard = Date.now();
    if (p === "2") return this.send("3");
    if (p.startsWith("0")) return this.send("40");
    if (p.startsWith("40")) return this.onConnected();
    if (p.startsWith("44")) {
      this.engine.setTimerStatus({ state: "error", message: "The timer refused the connection." });
      return;
    }
    const m = /^4([23])(\d*)(.*)$/s.exec(p);
    if (!m) return;
    let body;
    try {
      body = JSON.parse(m[3]);
    } catch {
      return;
    }
    if (m[1] === "3") {
      const cb = this.acks.get(Number(m[2]));
      this.acks.delete(Number(m[2]));
      cb?.(body[0]);
      return;
    }
    const [event, data] = body;
    this.onEvent(event, data);
  }
  onConnected() {
    this.sync();
    if (this.syncTimer) clearInterval(this.syncTimer);
    this.syncTimer = setInterval(() => this.sync(), SYNC_EVERY_MS);
    this.emit("load_data", { load_types: ["frequency_data", "race_status"] });
    this.emit("set_current_heat", { heat: 0 });
    setTimeout(() => {
      this.loginChecked = true;
    }, 2e3);
  }
  /** Line our clock up with RotorHazard's: keep the measurement with the shortest round trip. */
  sync() {
    const t0 = Date.now();
    this.emit("get_server_time", void 0, (d) => {
      const t1 = Date.now();
      const rtt = t1 - t0;
      if (typeof d?.server_time_s !== "number") return;
      if (rtt <= this.bestRtt + 5) {
        this.bestRtt = Math.min(this.bestRtt, rtt);
        this.offset = (t0 + t1) / 2 - d.server_time_s * 1e3;
      }
    });
  }
  onEvent(event, data) {
    switch (event) {
      case "frequency_data": {
        const nodes = Array.isArray(data?.fdata) ? data.fdata.length : 0;
        if (this.engine.timer.state !== "error") {
          this.engine.setTimerStatus({
            state: nodes ? "connected" : "error",
            nodes,
            message: nodes ? `${nodes} receiver${nodes === 1 ? "" : "s"}` : "The timer reports no receivers."
          });
        }
        return;
      }
      case "race_status":
        this.raceStatus = Number(data?.race_status ?? READY);
        if (this.offset !== null && typeof data?.pi_starts_at_s === "number" && (this.raceStatus === 1 || this.raceStatus === 3) && this.planned !== null) {
          this.raceStart = data.pi_starts_at_s * 1e3 + this.offset;
        }
        return;
      case "current_laps":
        return this.onLaps(data);
      case "priority_message":
        if (/requires authentication/i.test(String(data?.message ?? ""))) {
          this.engine.setTimerStatus({ state: "error", message: "The timer didn't accept the login. Check user and password." });
        }
        return;
    }
  }
  onLaps(data) {
    const nodes = data?.current;
    if (!Array.isArray(nodes) || this.raceStart === null) return;
    nodes.forEach((node, i) => {
      const seen = this.seen[i] ??= /* @__PURE__ */ new Set();
      for (const lap of node?.laps ?? []) {
        const ts = Number(lap?.lap_time_stamp);
        if (lap?.deleted || !Number.isFinite(ts) || seen.has(ts)) continue;
        seen.add(ts);
        this.engine.recordPass(i, this.raceStart + ts);
      }
    });
  }
};

// server/outbox.ts
var import_node_crypto4 = require("node:crypto");
var import_node_fs7 = require("node:fs");
var import_node_path7 = require("node:path");

// server/flyday.ts
var import_node_crypto3 = require("node:crypto");
var import_node_fs6 = require("node:fs");
var import_node_path6 = require("node:path");
var FLYDAY_BASE = "https://hobizone.org/api/hz/tgiflyday/";
var ALNUM = "abcdefghijklmnopqrstuvwxyz0123456789";
function newId() {
  const b = (0, import_node_crypto3.randomBytes)(15);
  let out = "";
  for (const x of b) out += ALNUM[x % 36];
  return out;
}
function stableId(...parts) {
  const h = (0, import_node_crypto3.createHash)("sha256").update(parts.map((p) => String(p ?? "")).join("\0")).digest();
  let out = "";
  for (let i = 0; i < 15; i++) out += ALNUM[h[i] % 36];
  return out;
}
function pairingCodeOf(secret) {
  const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const h = (0, import_node_crypto3.createHash)("sha256").update("pair\0" + secret).digest();
  let s = "";
  for (let i = 0; i < 6; i++) s += A[h[i] % A.length];
  return `${s.slice(0, 3)}-${s.slice(3)}`;
}
function cleanTrackdayUrl(v) {
  if (v === null) return "";
  if (typeof v !== "string" || v.length > 300) return null;
  try {
    const u = new URL(v.trim());
    return u.protocol === "https:" && /^(www\.)?hobizone\.org$/i.test(u.hostname) ? u.href : null;
  } catch {
    return null;
  }
}
function publicInstall(s) {
  return { id: s.id, pairingCode: s.pairingCode, status: s.status, send: s.send, lastHello: s.lastHello, helloError: s.helloError, updateRequested: !!s.updateRequested };
}
var Install = class {
  state;
  file;
  constructor(dataDir) {
    this.file = (0, import_node_path6.join)(dataDir, "install.json");
    let saved2 = {};
    try {
      if ((0, import_node_fs6.existsSync)(this.file)) saved2 = JSON.parse((0, import_node_fs6.readFileSync)(this.file, "utf8"));
    } catch {
    }
    const secret = typeof saved2.secret === "string" && saved2.secret.length >= 32 ? saved2.secret : (0, import_node_crypto3.randomBytes)(32).toString("hex");
    this.state = {
      id: typeof saved2.id === "string" && /^[a-z0-9]{15}$/.test(saved2.id) ? saved2.id : newId(),
      secret,
      pairingCode: pairingCodeOf(secret),
      status: ["new", "waiting", "approved", "revoked"].includes(saved2.status) ? saved2.status : "new",
      token: typeof saved2.token === "string" ? saved2.token : "",
      send: saved2.send === true,
      lastHello: typeof saved2.lastHello === "number" ? saved2.lastHello : null,
      helloError: "",
      trackdayUrl: cleanTrackdayUrl(saved2.trackdayUrl ?? null) ?? ""
    };
    this.save();
  }
  save() {
    try {
      (0, import_node_fs6.mkdirSync)((0, import_node_path6.dirname)(this.file), { recursive: true });
      const { helloError, updateRequested, ...keep } = this.state;
      (0, import_node_fs6.writeFileSync)(this.file + ".tmp", JSON.stringify(keep, null, 2));
      (0, import_node_fs6.renameSync)(this.file + ".tmp", this.file);
    } catch {
    }
  }
  /** Sending allowed: approved, token in hand, Flyday says send. */
  canSend() {
    return this.state.status === "approved" && !!this.state.token && this.state.send;
  }
  /** Flyday refused the token (401/403): ask again with a hello. */
  tokenRefused() {
    this.state.status = "waiting";
    this.state.send = false;
    this.save();
  }
  /** Say hello to Flyday; apply what it answers. */
  async hello(base, venue, pc, version) {
    const s = this.state;
    try {
      const res = await fetch(base + "hello", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ install: s.id, install_secret: s.secret, pairing_code: s.pairingCode, venue, pc, version }),
        signal: AbortSignal.timeout(2e4)
      });
      const text2 = await res.text().catch(() => "");
      if (!res.ok) throw new Error(`Flyday answered ${res.status}${text2 ? `: ${text2.replace(/\s+/g, " ").slice(0, 160)}` : ""}`);
      let body = {};
      try {
        body = JSON.parse(text2);
      } catch {
        throw new Error("Flyday gave an answer that is not JSON");
      }
      s.lastHello = Date.now();
      s.helloError = "";
      if (body.update === true) s.updateRequested = true;
      if (typeof body.pairing_code === "string" && body.pairing_code.trim()) s.pairingCode = body.pairing_code.trim().slice(0, 20);
      if (body.status === "approved") {
        s.status = "approved";
        if (typeof body.token === "string" && body.token) s.token = body.token;
        s.send = body.send !== false && !!s.token;
        if ("trackday_url" in body) {
          const u = cleanTrackdayUrl(body.trackday_url);
          if (u !== null) s.trackdayUrl = u;
        }
      } else if (body.status === "revoked") {
        s.status = "revoked";
        s.token = "";
        s.send = false;
      } else {
        s.status = "waiting";
        s.token = "";
        s.send = false;
        if (typeof body.message === "string") s.helloError = body.message.slice(0, 160);
      }
    } catch (err) {
      const cause = err?.cause?.code || err?.cause?.message;
      s.helloError = err?.name === "TimeoutError" ? "no answer from Flyday in 20 seconds" : `${err?.message ?? err}${cause ? ` (${cause})` : ""}`;
    }
    this.save();
    return s;
  }
};
var END_REASON = { stop: "stop", endTime: "end_time", night: "night", lights: "lights", reset: "reset" };
var iso = (ms) => typeof ms === "number" && Number.isFinite(ms) ? new Date(ms).toISOString() : null;
function toUploads(rows, install2, kioskName, version, notes) {
  const out = [];
  const base = (venue) => ({
    schema: 1,
    install: install2,
    tgiflyday_kiosk: { id: install2, name: venue || kioskName, app_version: version },
    session: null,
    pilots: [],
    laps: [],
    presence: []
  });
  const noteOf = (startedAt) => {
    let n = notes.get(startedAt);
    if (!n) {
      n = { startedAt, endedAt: null, endReason: null, timed: false };
      notes.set(startedAt, n);
    }
    return n;
  };
  const sessionOf = (n) => ({
    id: stableId(install2, "session", n.startedAt),
    started_at: iso(n.startedAt),
    ended_at: iso(n.endedAt),
    end_reason: n.endReason,
    timed: n.timed
  });
  const localPilot = (name) => stableId(install2, "pilot", name.trim().toLowerCase());
  const pilotOf = (n, name, clubQuad) => ({
    id: stableId(install2, "session", n.startedAt, "pilot", name.trim().toLowerCase()),
    person: null,
    local_pilot: localPilot(name),
    callsign: name,
    club_quad: clubQuad
  });
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const d = r.data ?? {};
    if (r.type === "lights") {
      out.push({ body: null, rows: 1 });
      continue;
    }
    if (r.type === "presence") {
      const last = out.at(-1);
      const item = {
        id: stableId(install2, "presence", r.id),
        at: r.at,
        present: d.present ?? null,
        lights: String(d.lights ?? "unknown"),
        practice: !!d.practice,
        // Why the kiosk gave no light reading (portal agreed 13.11.2026: optional, ≤ 120 characters; a date or null, never junk).
        lights_note: typeof d.lightsNote === "string" && d.lightsNote ? d.lightsNote.slice(0, 120) : null,
        kiosk_seen_at: iso(d.kioskSeenAt)
      };
      if (last?.body && last.body.session === null && last.body.presence.length && last.body.presence.length < 200) {
        last.body.presence.push(item);
        last.rows++;
      } else {
        const b = base(r.venue);
        b.presence.push(item);
        out.push({ body: b, rows: 1 });
      }
      continue;
    }
    if (r.type === "session.start" && typeof d.startedAt === "number") {
      const b = base(r.venue);
      b.session = sessionOf(noteOf(d.startedAt));
      out.push({ body: b, rows: 1 });
      continue;
    }
    if (r.type === "session.end" && typeof d.startedAt === "number") {
      const n = noteOf(d.startedAt);
      n.endedAt = Date.parse(r.at);
      n.endReason = END_REASON[d.reason] ?? String(d.reason ?? "");
      const b = base(r.venue);
      b.session = sessionOf(n);
      for (const name of Array.isArray(d.pilots) ? d.pilots : []) if (typeof name === "string" && name.trim()) b.pilots.push(pilotOf(n, name, false));
      out.push({ body: b, rows: 1 });
      continue;
    }
    if (r.type === "heat") {
      let startedAt = typeof d.sessionStartedAt === "number" ? d.sessionStartedAt : null;
      if (startedAt === null) {
        for (const k of notes.keys()) if (k <= d.at && (startedAt === null || k > startedAt)) startedAt = k;
      }
      if (startedAt === null) startedAt = typeof d.at === "number" ? d.at : Date.parse(r.at);
      const n = noteOf(startedAt);
      n.timed = true;
      const b = base(r.venue);
      b.session = sessionOf(n);
      const key = (name) => [d.round, d.heat, d.at, name.trim().toLowerCase()];
      if (Array.isArray(d.passes)) {
        for (const p of d.passes) {
          if (typeof p?.name !== "string" || !Array.isArray(p.passes)) continue;
          const pilot = pilotOf(n, p.name, !!p.clubQuad);
          b.pilots.push(pilot);
          p.passes.forEach((at, k) => {
            const ms = k === 0 ? d.free ? null : at - d.at : at - p.passes[k - 1];
            b.laps.push({ id: stableId(install2, "lap", ...key(p.name), k), pilot: pilot.id, round: d.round, heat: d.heat + 1, free_flight: !!d.free, channel: p.channel ?? null, lap: k, ms, crossed_at: iso(at) });
          });
        }
      } else if (Array.isArray(d.laps)) {
        for (const p of d.laps) {
          if (typeof p?.name !== "string" || !Array.isArray(p.laps)) continue;
          const pilot = pilotOf(n, p.name, false);
          b.pilots.push(pilot);
          p.laps.forEach((ms, k) => b.laps.push({ id: stableId(install2, "lap", ...key(p.name), k + 1), pilot: pilot.id, round: d.round, heat: d.heat + 1, free_flight: !!d.free, channel: null, lap: k + 1, ms, crossed_at: null }));
        }
      }
      out.push({ body: b, rows: 1 });
      continue;
    }
    out.push({ body: null, rows: 1 });
  }
  return out;
}
var SAFE_SIZE = 9e5;
function splitBody(b) {
  const part = (laps, presence, pilots) => ({ ...b, laps, presence, pilots });
  const half = (list) => [list.slice(0, Math.ceil(list.length / 2)), list.slice(Math.ceil(list.length / 2))];
  if (b.laps.length > 1) {
    const [l1, l2] = half(b.laps);
    const used = (laps) => new Set(laps.map((l) => l.pilot));
    const u1 = used(l1), u2 = used(l2);
    return [part(l1, b.presence, b.pilots.filter((p) => u1.has(p.id) || !u2.has(p.id))), part(l2, [], b.pilots.filter((p) => u2.has(p.id)))];
  }
  if (b.presence.length > 1) {
    const [p1, p2] = half(b.presence);
    return [part(b.laps, p1, b.pilots), part([], p2, [])];
  }
  if (b.pilots.length > 1 && !b.laps.length) {
    const [a, c] = half(b.pilots);
    return [part([], b.presence, a), part([], [], c)];
  }
  return null;
}
function partsOf(b, max = SAFE_SIZE) {
  if (JSON.stringify(b).length <= max) return [b];
  const s = splitBody(b);
  return s ? [...partsOf(s[0], max), ...partsOf(s[1], max)] : [b];
}
function verdictOf(status, text2) {
  let portalError2 = null;
  try {
    const j = JSON.parse(text2);
    if (j && typeof j.error === "string") portalError2 = j.error;
  } catch {
  }
  if (status >= 200 && status < 300) return { verdict: "stored", portalError: portalError2 };
  if (status === 401 && (portalError2 === "token_invalid" || portalError2 === "revoked")) return { verdict: "token", portalError: portalError2 };
  if (status === 429) return { verdict: "backoff", portalError: portalError2 };
  if (status === 413) return { verdict: "split", portalError: portalError2 };
  if (status >= 400 && status < 500 && status !== 401 && status !== 403 && portalError2 !== null) return { verdict: "stop", portalError: portalError2 };
  return { verdict: "retry", portalError: portalError2 };
}

// server/outbox.ts
var BATCH = 200;
var MAX_PENDING = 1e5;
var Outbox = class {
  file;
  sentFile;
  pending = [];
  st = { pending: 0, sent: 0, lastOk: null, lastTry: null, lastError: "", stopped: false };
  /** What's known of each session (by start time), so every upload carries the full session. */
  notes = /* @__PURE__ */ new Map();
  install;
  busy = false;
  nextTry = 0;
  soonTimer = null;
  /** 429s in a row: wait 1, 5, then 15 minutes. */
  busyStreak = 0;
  config;
  venueFallback;
  log;
  constructor(dataDir, config, venueFallback, log = () => {
  }, install2) {
    this.install = install2 ?? new Install(dataDir);
    this.config = config;
    this.venueFallback = venueFallback;
    this.log = log;
    this.file = (0, import_node_path7.join)(dataDir, "outbox.jsonl");
    this.sentFile = (0, import_node_path7.join)(dataDir, "outbox-sent.jsonl");
    try {
      if ((0, import_node_fs7.existsSync)(this.file)) {
        for (const line of (0, import_node_fs7.readFileSync)(this.file, "utf8").split("\n")) {
          if (!line.trim()) continue;
          try {
            this.pending.push(JSON.parse(line));
          } catch {
          }
        }
      }
      if ((0, import_node_fs7.existsSync)(this.sentFile)) {
        const sent = [];
        for (const line of (0, import_node_fs7.readFileSync)(this.sentFile, "utf8").split("\n")) {
          if (!line.trim()) continue;
          try {
            sent.push(JSON.parse(line));
          } catch {
          }
        }
        this.st.sent = sent.length;
        toUploads(sent, this.install.state.id, venueFallback, VERSION, this.notes);
      }
    } catch (err) {
      this.log(`Outbox: could not read it (${err.message}); starting empty.`);
    }
    this.st.pending = this.pending.length;
  }
  /** Where uploads go: the address set on this PC, else the built-in Flyday address. */
  base() {
    return this.config().url || FLYDAY_BASE;
  }
  venue() {
    return this.config().venue || this.venueFallback;
  }
  add(type, data, at = Date.now()) {
    const ev = { id: (0, import_node_crypto4.randomUUID)(), venue: this.config().venue, at: new Date(at).toISOString(), type, data };
    this.pending.push(ev);
    try {
      (0, import_node_fs7.mkdirSync)((0, import_node_path7.dirname)(this.file), { recursive: true });
      if (this.pending.length > MAX_PENDING) {
        this.pending.splice(0, this.pending.length - MAX_PENDING);
        this.rewrite();
      } else (0, import_node_fs7.appendFileSync)(this.file, JSON.stringify(ev) + "\n");
    } catch (err) {
      this.log(`Outbox: could not save an event (${err.message}).`);
    }
    this.st.pending = this.pending.length;
    if (!this.soonTimer) this.soonTimer = setTimeout(() => {
      this.soonTimer = null;
      void this.flush();
    }, 3e3);
  }
  status() {
    return { ...this.st };
  }
  /** Send what's waiting (once Flyday has approved this PC). Returns the status afterwards. */
  async flush(force = false) {
    if (!this.install.canSend() || this.busy || !this.pending.length) return this.status();
    if (!force && (Date.now() < this.nextTry || this.st.stopped)) return this.status();
    this.busy = true;
    this.st.stopped = false;
    try {
      while (this.pending.length && this.install.canSend()) {
        const rows = this.pending.slice(0, BATCH).map((e) => e.venue ? e : { ...e, venue: this.venue() });
        const notes = new Map([...this.notes].map(([k, v]) => [k, { ...v }]));
        const up = toUploads(rows, this.install.state.id, this.venue(), VERSION, notes)[0];
        if (!up) break;
        if (up.body) {
          const queue = partsOf(up.body);
          while (queue.length) {
            const body = queue.shift();
            this.st.lastTry = Date.now();
            const res = await fetch(this.base() + "upload", {
              method: "POST",
              headers: { "content-type": "application/json", authorization: `Bearer ${this.install.state.token}` },
              body: JSON.stringify(body),
              signal: AbortSignal.timeout(2e4)
            });
            const text2 = await res.text().catch(() => "");
            const { verdict, portalError: portalError2 } = verdictOf(res.status, text2);
            if (verdict === "stored") continue;
            const msg = `Flyday answered ${res.status}${portalError2 ? `: ${portalError2}` : text2 ? ` (${text2.replace(/\s+/g, " ").slice(0, 120)})` : ""}`;
            if (verdict === "split") {
              const halves = splitBody(body);
              if (halves) {
                queue.unshift(...halves);
                continue;
              }
              this.st.stopped = true;
              throw new Error(`${msg}; it can't be made smaller`);
            }
            if (verdict === "token") {
              this.install.tokenRefused();
              throw new Error(`${msg} (asking Flyday again)`);
            }
            if (verdict === "backoff") {
              const wait = [1, 5, 15][Math.min(this.busyStreak, 2)];
              this.busyStreak++;
              throw Object.assign(new Error(`${msg}: Flyday is busy, trying again in ${wait} min`), { waitMs: wait * 6e4 });
            }
            if (verdict === "stop") {
              this.st.stopped = true;
              throw new Error(msg);
            }
            throw new Error(msg);
          }
          this.busyStreak = 0;
          this.st.lastOk = Date.now();
        }
        for (const [k, v] of notes) this.notes.set(k, v);
        const done = this.pending.splice(0, up.rows);
        (0, import_node_fs7.appendFileSync)(this.sentFile, done.map((e) => JSON.stringify(e)).join("\n") + "\n");
        this.rewrite();
        this.st.sent += done.length;
        this.st.pending = this.pending.length;
        this.st.lastError = "";
      }
      this.nextTry = 0;
    } catch (err) {
      const cause = err?.cause?.code || err?.cause?.message;
      this.st.lastError = err?.name === "TimeoutError" ? "no answer in 20 seconds" : `${err?.message ?? err}${cause ? ` (${cause})` : ""}`;
      this.nextTry = Date.now() + (typeof err?.waitMs === "number" ? err.waitMs : 6e4);
    } finally {
      this.busy = false;
    }
    return this.status();
  }
  rewrite() {
    const tmp = `${this.file}.tmp`;
    (0, import_node_fs7.writeFileSync)(tmp, this.pending.map((e) => JSON.stringify(e) + "\n").join(""));
    (0, import_node_fs7.renameSync)(tmp, this.file);
  }
};

// server/trackrecords.ts
var import_node_fs8 = require("node:fs");
var import_node_path8 = require("node:path");
var TRACKS = 40;
var PILOTS = 50;
var better = (a, b) => !a ? b : !b ? a : b.ms < a.ms ? b : a;
var rank = (a, b) => (a.best3?.ms ?? Infinity) - (b.best3?.ms ?? Infinity) || (a.lap?.ms ?? Infinity) - (b.lap?.ms ?? Infinity);
var TrackRecords = class {
  tracks = [];
  file;
  constructor(dataDir) {
    this.file = (0, import_node_path8.join)(dataDir, "track-records.json");
    try {
      const d = (0, import_node_fs8.existsSync)(this.file) ? JSON.parse((0, import_node_fs8.readFileSync)(this.file, "utf8")) : null;
      if (Array.isArray(d?.tracks)) this.tracks = d.tracks.filter((t) => t && typeof t.code === "string" && t.pilots && typeof t.pilots === "object");
    } catch {
    }
  }
  /** File one timed heat under the track it was flown on. Free flight counts too: its laps are laps. */
  add(tag, run, now = Date.now()) {
    if (!tag || !tag.code || !Array.isArray(run?.laps)) return false;
    let t = this.tracks.find((x) => x.code === tag.code);
    if (!t) {
      t = { id: tag.id, code: tag.code, first: now, last: now, pilots: {} };
      this.tracks.unshift(t);
    }
    let changed = false;
    for (const e of run.laps) {
      const laps = (e.laps ?? []).filter((ms) => Number.isFinite(ms) && ms > 0);
      const name = String(e.name ?? "").trim();
      if (!laps.length || !name || name === "?") continue;
      const key = name.toLowerCase(), at = Number.isFinite(run.at) ? run.at : now;
      const lap = bestLap(laps), b3 = bestConsecutive(laps, 3);
      const p = t.pilots[key] ?? { name, lap: null, best3: null, laps: 0 };
      t.pilots[key] = { name, laps: p.laps + laps.length, lap: better(p.lap, lap === null ? null : { ms: lap, at }), best3: better(p.best3, b3 === null ? null : { ms: b3, at }) };
      changed = true;
    }
    if (!changed) return false;
    t.last = now;
    t.id = tag.id || t.id;
    const kept = Object.entries(t.pilots).sort(([, a], [, b]) => rank(a, b)).slice(0, PILOTS);
    t.pilots = Object.fromEntries(kept);
    this.tracks = [t, ...this.tracks.filter((x) => x !== t)].sort((a, b) => b.last - a.last).slice(0, TRACKS);
    this.save();
    return true;
  }
  /** What a screen shows for one track: its record and its board, and one pilot's own best when named. */
  report(code2, name) {
    const t = code2 ? this.tracks.find((x) => x.code === code2) : null;
    if (!t) return code2 ? { code: code2, record: { lap: null, best3: null }, board: [], mine: null } : null;
    const all = Object.values(t.pilots);
    const pick = (f) => all.reduce((r, p) => {
      const b = f(p);
      return b && (!r || b.ms < r.ms) ? { name: p.name, ms: b.ms } : r;
    }, null);
    const me = name ? t.pilots[String(name).trim().toLowerCase()] ?? null : null;
    return {
      code: t.code,
      record: { lap: pick((p) => p.lap), best3: pick((p) => p.best3) },
      board: all.sort(rank).slice(0, 10).map((p) => ({ name: p.name, lap: p.lap?.ms ?? null, best3: p.best3?.ms ?? null, laps: p.laps })),
      mine: me ? { lap: me.lap?.ms ?? null, best3: me.best3?.ms ?? null, laps: me.laps } : null
    };
  }
  save() {
    try {
      (0, import_node_fs8.writeFileSync)(this.file + ".tmp", JSON.stringify({ tracks: this.tracks }));
      (0, import_node_fs8.renameSync)(this.file + ".tmp", this.file);
    } catch {
    }
  }
};

// server/tracksend.ts
var import_node_fs9 = require("node:fs");
var import_node_path9 = require("node:path");
function portalError(text2) {
  try {
    const j = JSON.parse(text2);
    return typeof j?.error === "string" ? j.error : null;
  } catch {
    return null;
  }
}
var TrackSend = class {
  file;
  pending = null;
  lastError = "";
  lastSent = null;
  nextTry = 0;
  constructor(dir) {
    this.file = (0, import_node_path9.join)(dir, "track-send.json");
    try {
      const j = JSON.parse((0, import_node_fs9.readFileSync)(this.file, "utf8"));
      if (j?.track?.id) this.pending = j;
    } catch {
    }
  }
  queue(body) {
    this.pending = body;
    this.nextTry = 0;
    this.write();
  }
  write() {
    try {
      if (!this.pending) {
        try {
          (0, import_node_fs9.unlinkSync)(this.file);
        } catch {
        }
        return;
      }
      (0, import_node_fs9.mkdirSync)((0, import_node_path9.join)(this.file, ".."), { recursive: true });
      (0, import_node_fs9.writeFileSync)(this.file + ".tmp", JSON.stringify(this.pending));
      (0, import_node_fs9.renameSync)(this.file + ".tmp", this.file);
    } catch {
    }
  }
  /** Send the waiting track, if any and if it's time. True when Flyday stored it. */
  async flush(base, token, now = Date.now(), post = fetch) {
    if (!this.pending || now < this.nextTry) return false;
    if (!token) {
      this.lastError = "no token from Flyday yet";
      return false;
    }
    const body = this.pending;
    try {
      const res = await post(base.replace(/\/?$/, "/") + "track", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}`, accept: "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(2e4)
      });
      const text2 = await res.text().catch(() => "");
      if (res.ok) {
        if (this.pending === body) {
          this.pending = null;
          this.write();
        }
        this.lastSent = body.track.id;
        this.lastError = "";
        return true;
      }
      const err = portalError(text2);
      this.lastError = `${res.status}${err ? ` ${err}` : ""}`;
      this.nextTry = now + (err && res.status >= 400 && res.status < 500 && res.status !== 401 && res.status !== 429 ? 30 * 6e4 : 6e4);
    } catch (e) {
      this.lastError = e?.name === "TimeoutError" ? "no answer" : String(e?.cause?.code ?? e?.message ?? e);
      this.nextTry = now + 6e4;
    }
    return false;
  }
};

// web/assets/hall.js
var SIDE = 0.5;
var PROPS = [
  // the plywood hump with green turf by the red door (Janno: 7 m long, 75 cm high), a black rubber
  // kicker on the pilots' side
  {
    name: "hump",
    x0: 0.05,
    x1: 2.25,
    y0: 15.2,
    y1: 22.2,
    side: "ply",
    top: "turf",
    profile: [[0, 0], [0.05, 0.38], [0.12, 0.72], [0.2, 0.75], [0.3, 0.5], [0.4, 0.36], [1, 0]]
  },
  { name: "kicker", x0: 0.1, x1: 2.2, y0: 14.2, y1: 15.3, color: "rubber", profile: [[0, 0], [0.85, 0.35], [1, 0.3]] },
  // the blue backdrop curving up the white wall in the far corner
  { name: "backdrop", kind: "quarter", x0: -SIDE, x1: 1.6, y0: 22.4, y1: 25.4, color: "blue", r: 1.6 },
  // the black rubber tabletop in the middle near the far end
  { name: "table-far", x0: 3.9, x1: 6.1, y0: 19.6, y1: 21.8, color: "rubber", profile: [[0, 0], [0.3, 0.28], [0.7, 0.28], [1, 0]] },
  // the grey tabletop with a wooden side by the white wall, at the pilots' end
  { name: "table-near", x0: 0.2, x1: 3, y0: 1.2, y1: 5.2, color: "carpet", side: "ply", profile: [[0, 0], [0.3, 0.3], [0.75, 0.3], [1, 0]] },
  // the blue mats and the pallet table at the pilots' end, orange side
  { name: "mats", x0: 5.6, x1: 9.3, y0: 0.5, y1: 3.4, color: "blue", h: 0.05 },
  { name: "pallet-table", x0: 6.2, x1: 7.8, y0: 3.4, y1: 4.5, color: "navy", profile: [[0, 0], [0.4, 0.25], [1, 0.25]] },
  { name: "mats-mid", x0: 3.1, x1: 5.6, y0: 0.5, y1: 3, color: "navy", h: 0.12 },
  // the orange benches along the orange wall, stepping down toward the pilots, then two low green boxes
  { name: "bench", x0: 9.2, x1: 9.5 + SIDE, y0: 11, y1: 16.2, color: "orange", h: 0.8 },
  { name: "step-2", x0: 9.2, x1: 9.5 + SIDE, y0: 10.4, y1: 11, color: "orange", h: 0.55 },
  { name: "step-1", x0: 9.2, x1: 9.5 + SIDE, y0: 9.8, y1: 10.4, color: "orange", h: 0.3 },
  { name: "green-boxes", x0: 9.3, x1: 9.5 + SIDE, y0: 16.2, y1: 17.2, color: "turf", h: 0.35 },
  // the steps up in the far corner on the orange side
  { name: "stairs", kind: "stairs", x0: 8.4, x1: 9.5 + SIDE, y0: 24, y1: 25.6, color: "black", h: 0.75, steps: 4 }
];
var PIT = {
  back: -7.4,
  ceil: 2.92,
  beamEvery: 2.4,
  // Janno's sketch (1.12.2026): the pit is 7 m deep
  floor: 3100600,
  rd: null,
  // layout from Janno's marked-up plan, 1.12.2026 19:03
  gaps: [[1.6, 2.5], [8.2, 9.4]],
  // the pit's back wall: the build room's door, the curtain
  left: { paint: "white", items: [
    // x = -SIDE, the white wall's side
    { kind: "panel", at: -1, w: 1, z: 0.8, h: 0.8, color: 13116956 },
    { kind: "window", at: -3, w: 1.3, z: 1.1, h: 1, view: "street" },
    { kind: "column", at: -4.4, w: 0.5 },
    { kind: "window", at: -5.8, w: 1.3, z: 1.1, h: 1, view: "street" }
  ] },
  right: { paint: "white", items: [
    // x = 9.5 + SIDE: windows with blinds, trophies, the wire grid
    { kind: "aircon", at: -1.2, z: 2.4, w: 0.9 },
    { kind: "window", at: -2.7, w: 1.2, z: 1.2, h: 1 },
    { kind: "trophies", at: -3.4, w: 2.4, z: 1.15 },
    { kind: "window", at: -4.1, w: 1.2, z: 1.2, h: 1 },
    { kind: "grid", at: -5.9, w: 1.6, z: 0.95, h: 1.4 }
  ] },
  backWall: { paint: "white", items: [
    // y = back, seen from the pit; along = x
    { kind: "door", at: 2.05, w: 0.9, h: 2.05, color: "wood", open: true },
    { kind: "pegboard", at: 3, w: 0.7, z: 1.3, h: 0.7 },
    { kind: "notice", at: 6, z: 1.3, text: "Main Results" },
    { kind: "curtain", at: 8.8, w: 1.2, h: 2.15 }
  ] },
  furniture: [
    { kind: "counter", x0: -SIDE, x1: 9.5 + SIDE, y0: -0.62, y1: -0.36, h: 1.12 },
    { kind: "planter", x0: -SIDE, x1: 9.5 + SIDE, y0: -0.36, y1: -0.04, h: 0.3 },
    { kind: "desk", x0: -0.45, x1: 0.85, y0: -1.37, y1: -0.67, h: 0.74, color: 11026474, pc: true },
    // the L-shaped timing desk, reddish
    { kind: "desk", x0: -0.45, x1: 0.28, y0: -2.4, y1: -1.37, h: 0.74, color: 11026474 },
    { kind: "screen", x: 1.6, y: -1.07, w: 1.1, h: 0.66, z: 1.25, rot: 24 },
    // the big screen, angled
    { kind: "table", x0: 8.28, x1: 8.97, y0: -1.96, y1: -0.67, h: 0.75, color: 14869212 },
    { kind: "table", x0: 9.23, x1: 9.96, y0: -7.28, y1: -2.07, h: 0.75, color: 14869212 },
    // by the windows
    { kind: "table", x0: -0.43, x1: 2.02, y0: -4.18, y1: -2.98, h: 0.76, color: 14172956 },
    // the red table
    { kind: "table", x0: -0.43, x1: 2.02, y0: -6.21, y1: -5, h: 0.75, color: 5593182 },
    // covered in felt
    { kind: "table", x0: 3.53, x1: 5.44, y0: -7.28, y1: -2.98, h: 0.75, color: 14869212 },
    // the big white tables, pushed together
    { kind: "gantry", x0: 3.4, x1: 5.57, y0: -7.1, y1: -3.15, h: 2 },
    { kind: "table", x0: 6.96, x1: 7.63, y0: -4.39, y1: -3.11, h: 0.75, color: 14869212 },
    { kind: "table", x0: 6.67, x1: 7.9, y0: -7.3, y1: -4.6, h: 0.75, color: 5593182 },
    // covered in felt
    { kind: "lockers", x0: 0.55, x1: 1.5, y0: -7.38, y1: -6.9, h: 1.85 },
    { kind: "rack", x0: -0.45, x1: 0.45, y0: -7.38, y1: -6.95, h: 1.6 }
  ],
  stools: { y: -0.95, x0: 2.6, x1: 8, every: 0.8 },
  chairs: [
    { x: 0.5, y: -1.75, rot: 90, c: "office" },
    { x: 1.2, y: -2, rot: 140, c: "office" },
    ...[0.1, 0.9, 1.6].flatMap((x) => [{ x, y: -2.6, rot: 180, c: "office" }, { x, y: -4.55, rot: 0, c: "black" }, { x, y: -6.5, rot: 0, c: "black" }]),
    ...[-3.5, -4.5, -5.5, -6.6].flatMap((y) => [{ x: 3.15, y, rot: -90, c: "black" }, { x: 5.8, y, rot: 90, c: "wood" }]),
    ...[-2.6, -3.6, -4.6, -5.6, -6.6].map((y) => ({ x: 8.85, y, rot: -90, c: "black" })),
    { x: 7.3, y: -2.75, rot: 180, c: "wood" },
    { x: 8, y: -5.4, rot: 90, c: "wood" },
    { x: 8, y: -6.6, rot: 90, c: "wood" }
  ],
  bodies: [{ x0: 0.4, y0: -6.6, x1: 5, y1: -6.6 }, { x0: 6.3, y0: -1.6, x1: 6.3, y1: -7 }, { x0: 8.3, y0: -2.2, x1: 8.3, y1: -7 }, { x0: 2.4, y0: -2.3, x1: 8, y1: -2.3 }],
  // the build room (Janno's "building", 4 m wide), the lobby beside it, 7 m deep; the stairs, the way out and the
  // kitchen beyond them
  workshop: {
    x0: -SIDE,
    x1: 3.5,
    y0: -14.4,
    y1: -7.4,
    ceil: 2.6,
    floor: 3100600,
    door: [-13.25, -12.35],
    // into the lobby, near the back
    walls: {
      left: { paint: "cream", items: [{ kind: "window", at: -10.4, w: 1.4, z: 1.1, h: 0.9 }, { kind: "window", at: -12.6, w: 1, z: 1.1, h: 0.9 }, { kind: "bodies", at: -10.8, w: 6, z: 1.45 }] },
      back: { paint: "blue", items: [{ kind: "bodies", at: 1.3, w: 3, z: 1.45 }, { kind: "whiteboard", at: 3.05, w: 0.7, z: 0.9, h: 1.1 }] },
      right: { paint: "cream", items: [{ kind: "door", at: -12.8, w: 0.9, h: 2.05, color: "wood" }] },
      front: { paint: "cream", items: [{ kind: "door", at: 2.05, w: 0.9, h: 2.05, color: "wood", open: true }, { kind: "pegboard", at: 0.8, w: 1, z: 0.95, h: 0.6 }] }
    },
    furniture: [
      { kind: "bench", x0: -SIDE, x1: 0.05, y0: -13.8, y1: -7.45, h: 0.86 },
      { kind: "bench", x0: -SIDE, x1: 3.45, y0: -14.4, y1: -13.8, h: 0.86 },
      { kind: "shelves", x0: 2.88, x1: 3.49, y0: -12.1, y1: -7.45, h: 2.2 }
    ],
    turf: [],
    chairs: [{ x: 0.55, y: -9, rot: 90, c: "office" }, { x: 0.55, y: -10.5, rot: 90, c: "office" }, { x: 0.55, y: -12, rot: 90, c: "office" }, { x: 1.3, y: -13.3, rot: 180, c: "office" }, { x: 2.4, y: -13.3, rot: 180, c: "office" }]
  },
  lobby: {
    x0: 3.5,
    x1: 9.5 + SIDE,
    y0: -14.4,
    y1: -7.4,
    ceil: 2.75,
    floor: 1447706,
    // the WC and the lift shaft in its corner by the pit and the build room (Janno: nobody goes in), a closed block
    block: {
      x0: 3.5,
      x1: 8.18,
      y0: -12.1,
      y1: -7.4,
      door: 4.4,
      faces: {
        south: [{ kind: "door", at: 4.4, w: 0.85, h: 2.05, color: "white", wc: true }, { kind: "shoes", at: 6.4, w: 1 }, { kind: "clubLogo", at: 6.6, z: 1.75 }],
        east: [{ kind: "results", at: -8.8, w: 1.6, z: 1.2 }, { kind: "posters", at: -8.8, w: 1.6 }, { kind: "art", at: -10.6, z: 1.2 }]
      }
    },
    walls: {
      left: { paint: "white", items: [{ kind: "door", at: -12.8, w: 0.9, h: 2.05, color: "wood" }] },
      back: { paint: "white", items: [{ kind: "door", at: 4.75, w: 0.95, h: 2.05, color: "white" }, { kind: "kitchen", at: 9, w: 1.6, h: 2.1 }] },
      right: { paint: "white", items: [{ kind: "shop", at: -8.7, w: 2.4 }, { kind: "pegboard", at: -11.4, w: 1.5, z: 0.9, h: 1.2 }, { kind: "aircon", at: -13.6, z: 2.35, w: 0.9 }] },
      front: { paint: "white", items: [{ kind: "curtain", at: 8.8, w: 1.2, h: 2.15 }] }
    },
    furniture: [
      { kind: "sofa", x0: 9.3, x1: 10, y0: -12.2, y1: -10.5, color: 7227958 },
      { kind: "sofa", x0: 9.3, x1: 10, y0: -13.9, y1: -12.4, color: 15260085 },
      { kind: "bartable", x: 9.1, y: -8.3 },
      { kind: "ottoman", x: 8.6, y: -9.6 },
      { kind: "coatrack", x: 6, y: -13.6 }
    ],
    turf: [{ x0: 3.52, x1: 4.6, y0: -14.35, y1: -12.1 }],
    stools: [{ x: 8.6, y: -8.6 }, { x: 9.5, y: -8.9 }]
  },
  beyond: { y0: -16.9, rooms: [{ name: "STAIRS", x0: -SIDE, x1: 3.5 }, { name: "WAY OUT", x0: 3.5, x1: 5.57 }, { name: "KITCHEN", x0: 5.57, x1: 9.5 + SIDE }] }
};
function floorAt(x, y) {
  let h = 0;
  for (const pr of PROPS) {
    if (pr.kind || x < pr.x0 || x > pr.x1 || y < pr.y0 || y > pr.y1) continue;
    if (pr.profile) {
      const u = (y - pr.y0) / (pr.y1 - pr.y0), p = pr.profile;
      for (let i = 1; i < p.length; i++) if (u <= p[i][0]) {
        const t = (u - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1);
        h = Math.max(h, p[i - 1][1] + t * (p[i][1] - p[i - 1][1]));
        break;
      }
    } else if (pr.h) h = Math.max(h, pr.h);
  }
  return Math.round(h * 1e3) / 1e3;
}

// web/assets/trackgen.js
var HALL = { w: 9.5, l: 25.6, h: 2.92 };
var OPEN = 0.6096;
var PIPE = 0.03;
var SILL = 0.03;
var GATE_Z = SILL + OPEN / 2;
var CUBE = { edge: 1, hole: 0.75 };
var CUBE_Z = CUBE.edge / 2;
var HEX = { inside: 0.46, tube: 0.03 };
var HEX_H = HEX.inside * Math.sqrt(3) / 2;
var HEX_PITCH = HEX_H + 2 * HEX.tube;
var LADDER = {
  ladder3: { shape: "ring", w: OPEN, h: OPEN, tube: 0.03, pitch: OPEN + 2 * 0.03 },
  // the tall one hangs from the ceiling cables like the rings (Janno 26.11.2026): its top 20 cm under the ribs
  ladder5: { shape: "hex", w: HEX.inside, h: HEX_H, tube: HEX.tube, pitch: HEX_PITCH, hang: true }
};
var HANG_TOP = HALL.h - 0.2;
var stages = (type, n) => {
  const L = LADDER[type];
  return Array.from({ length: n }, (_, i) => Math.round((L.hang ? HANG_TOP - (n - 1 - i) * L.pitch - L.tube - L.h / 2 : L.tube + L.h / 2 + i * L.pitch) * 1e3) / 1e3);
};
var onRail = (type) => type === "ring" || !!LADDER[type]?.hang;
var liftOf = (pc) => pc.type === "flag" || onRail(pc.type) ? 0 : floorAt(pc.x, pc.y);
var RING_Z = HALL.h - 0.2 - OPEN / 2;
var RAILS = [HALL.w / 4, HALL.w / 2, HALL.w * 3 / 4];
var START = { x: HALL.w - 1, y: 1 };
var TIMING = { x: HALL.w - 1, y: HALL.l / 2 };
var TYPES = {
  timing: { label: "Timing gate", zmin: 0, zmax: SILL + OPEN + PIPE, r: OPEN / 2 + 0.12, levels: [GATE_Z] },
  gate: { label: "Gate", zmin: 0, zmax: SILL + OPEN + PIPE, r: OPEN / 2 + 0.12, levels: [GATE_Z] },
  cube: { label: "Cube", zmin: 0, zmax: CUBE.edge + 0.04, r: CUBE.edge * Math.SQRT1_2 + 0.05, levels: [CUBE_Z] },
  ring: { label: "Ring", zmin: RING_Z - OPEN / 2 - 0.05, zmax: HALL.h, r: OPEN / 2 + 0.06, levels: [RING_Z] },
  ladder3: { label: "Ladder \xD73", zmin: 0, zmax: 3 * (OPEN + 0.06), r: OPEN / 2 + 0.12, levels: stages("ladder3", 3) },
  ladder5: { label: "Ladder \xD75", zmin: HANG_TOP - 5 * HEX_PITCH, zmax: HALL.h, r: HEX.inside / 2 + 0.12, levels: stages("ladder5", 5) },
  flag: { label: "Flag", zmin: 0, zmax: 1.9, r: 0.3, levels: [0] }
};
var KIT_DEFAULT = { gate: 6, cube: 2, ring: 5, ladder3: 1, ladder5: 1, flag: 2 };
var KIT_MAX2 = { gate: 20, cube: 6, ring: 10, ladder3: 3, ladder5: 3, flag: 6 };
function cleanKit2(k) {
  const out = {};
  for (const t of Object.keys(KIT_DEFAULT)) {
    const n = Math.round(Number(k?.[t]));
    out[t] = k && Number.isFinite(n) ? Math.max(0, Math.min(KIT_MAX2[t], n)) : KIT_DEFAULT[t];
  }
  return out;
}
var STYLE = {
  flowing: { rmin: 0.55, turn: 0.6, orbit: 0.4, pole: 0.45, spacing: 2.2, lap: [70, 115], flagR: 0.95, loopR: 1, alphas: 1, climb5: 3, zigzag: 2 },
  technical: { rmin: 0.4, turn: 0.45, orbit: 0.36, pole: 0.38, spacing: 1.8, lap: [75, 130], flagR: 0.75, loopR: 0.85, alphas: 2, climb5: 5, zigzag: 3 }
};
var MARGIN = 0.4;
var STEP = 0.1;
var CLIMB = 1.8;
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
var code = (seed) => "HZ-" + seed.toString(36).toUpperCase().padStart(6, "0").slice(-6);
var BASE = { x0: 1.2, x1: HALL.w - 1, y0: 1.2, y1: HALL.l - 1.2, rc: 1.6 };
function baseLegs() {
  const { x0, x1, y0, y1, rc } = BASE;
  const S = (ax, ay, bx, by) => ({ kind: "straight", ax, ay, bx, by, len: Math.hypot(bx - ax, by - ay), hx: Math.sign(bx - ax), hy: Math.sign(by - ay) });
  const C = (cx, cy, a0) => ({ kind: "corner", cx, cy, a0, len: Math.PI / 2 * rc });
  return [
    S(x1, TIMING.y, x1, y1 - rc),
    C(x1 - rc, y1 - rc, 0),
    // right, upward; top-right corner
    S(x1 - rc, y1, x0 + rc, y1),
    C(x0 + rc, y1 - rc, Math.PI / 2),
    // top, leftward; top-left corner
    S(x0, y1 - rc, x0, y0 + rc),
    C(x0 + rc, y0 + rc, Math.PI),
    // left, downward; bottom-left
    S(x0 + rc, y0, x1 - rc, y0),
    C(x1 - rc, y0 + rc, -Math.PI / 2),
    // bottom, rightward; bottom-right
    S(x1, y0 + rc, x1, TIMING.y)
    // right again, up to the timing gate
  ].map((l, i) => ({ ...l, i }));
}
var LEGS = baseLegs();
var acc = 0;
for (const l of LEGS) {
  l.u0 = acc;
  acc += l.len;
  l.u1 = acc;
}
var PER = acc;
function basePoint(u) {
  u = (u % PER + PER) % PER;
  const l = LEGS.find((g) => u >= g.u0 && u < g.u1) || LEGS[LEGS.length - 1];
  const t = u - l.u0;
  if (l.kind === "straight") return { x: l.ax + l.hx * t, y: l.ay + l.hy * t, hx: l.hx, hy: l.hy, leg: l };
  const a = l.a0 + t / BASE.rc;
  return { x: l.cx + BASE.rc * Math.cos(a), y: l.cy + BASE.rc * Math.sin(a), hx: -Math.sin(a), hy: Math.cos(a), leg: l };
}
function trickLadder(type, st, rand, wantUp, once) {
  const lv = TYPES[type].levels;
  let stages2 = type === "ladder3" ? [0, 1, 2] : st.climb5 === 5 ? [0, 1, 2, 3, 4] : (() => {
    const a = Math.floor(rand() * 3);
    return [a, a + 1, a + 2];
  })();
  if (once === true || once === type) stages2 = [type === "ladder5" ? 2 + Math.floor(rand() * 3) : 1 + Math.floor(rand() * 2)];
  if (!wantUp) stages2 = stages2.slice().reverse();
  const zone = "L" + type, hang = LADDER[type].hang;
  const at = (f) => hang ? { f, railK: 0, dl: 0, hangRail: true } : { f, l: 0 };
  const route = (sts) => [{ ...at(-0.6), z: lv[sts[0]], zone }, ...sts.map((sIdx, j) => ({
    ...at(0),
    z: lv[sIdx],
    zone,
    pass: { local: 0, stage: sIdx, dir: { f: 1, l: 0 }, orbit: j < sts.length - 1 ? st.orbit : 0 }
  })), { ...at(0.6), z: lv[sts[sts.length - 1]], zone }];
  const anchors = route(stages2);
  const levels = stages2.length > 1 ? { mid: stages2.length > 3 ? route(stages2.slice(0, 3)) : void 0, easy: route([0]) } : {};
  return {
    anchors,
    before: hang ? 1.4 : 1.1,
    after: hang ? 1.4 : 1.1,
    inward: (hang ? 1.5 : 0) + 2 * st.orbit + 0.2,
    entryZ: lv[stages2[0]],
    exitZ: lv[stages2[stages2.length - 1]],
    pieces: [{ type, stages: stages2, trick: stages2.length > 1 ? wantUp ? "climb" : "descend" : "once", at: at(0), z: lv[stages2[0]] }],
    levels,
    railSnap: hang
  };
}
function trickAlpha(st, rand, withRing) {
  const s2 = Math.SQRT1_2, z = CUBE_Z, zone = "A" + Math.floor(rand() * 1e6), H = CUBE.edge / 2 + 0.3;
  const C = { f: 0, l: 1.1 };
  const cube = [{ f: -2.3, l: 0, z: null }, { f: -H * s2, l: C.l - H * s2, z, zone }, { f: 0, l: C.l, z, pass: { local: 0, dir: { f: s2, l: s2 } }, zone }, { f: H * s2, l: C.l + H * s2, z, zone }];
  const up = [...cube, { f: 0.6, railK: 1, dl: 0, z: RING_Z, zone, pass: { local: 1, dir: { f: 1, l: 0 } } }];
  const R = Math.max(st.rmin + 0.3, 0.85), cx = H * s2 + R * s2, cl = C.l + H * s2 - R * s2;
  const ex = { f: cx + R * s2, l: cl + R * s2 };
  const once = [...cube, { f: cx, l: cl + R, z, zone }, ex, { f: ex.f + ex.l * 0.45, l: ex.l * 0.55, z: null }, { f: ex.f + ex.l + 1, l: 0, z: null }];
  const pieces = [{ type: "cube", trick: withRing ? "up" : "once", at: C, z }];
  if (withRing) pieces.push({ type: "ring", trick: "loop", at: { f: 0.6, railK: 1, dl: 0 }, z: RING_Z });
  const levels = withRing ? { mid: once, easy: "skip" } : { easy: once };
  return { anchors: withRing ? up : once, before: 2.4, after: withRing ? 1.4 : 4.3, inward: withRing ? 4.4 : 2.8, entryZ: z, exitZ: withRing ? null : z, pieces, sideOnly: withRing, levels };
}
function trickFinger(st, rand, gates) {
  const r = st.flagR, D = (gates ? 2.9 : 2.2) + rand() * 1, zone = "F" + Math.floor(rand() * 1e6), z = GATE_Z;
  const A = [{ f: -(r + 1.7), l: 0, z: null }, { f: -(r + 0.45), l: 0.35, z: null, zone }, { f: -r, l: 1.35, z: null, zone }];
  const pieces = [];
  const mid = 1.35 + (D - 1.35) / 2;
  if (gates >= 1) {
    A.push({ f: -r, l: mid - 0.35, z, zone }, { f: -r, l: mid, z, zone, pass: { local: pieces.length } }, { f: -r, l: mid + 0.35, z, zone });
    pieces.push({ type: "gate", trick: "once", at: { f: -r, l: mid }, z });
  }
  A.push({ f: 0, l: D, z: null, zone, round: { r: st.pole } });
  if (gates >= 2) {
    A.push({ f: r, l: mid + 0.35, z, zone }, { f: r, l: mid, z, zone, pass: { local: pieces.length } }, { f: r, l: mid - 0.35, z, zone });
    pieces.push({ type: "gate", trick: "once", at: { f: r, l: mid }, z });
  }
  A.push({ f: r, l: 1.35, z: null, zone }, { f: r + 0.45, l: 0.35, z: null, zone }, { f: r + 1.7, l: 0, z: null });
  return { anchors: A, before: r + 1.8, after: r + 1.8, inward: D + r, entryZ: gates ? z : null, exitZ: gates ? z : null, flag: { f: 0, l: D }, pieces };
}
function trickRings(st, rand, n) {
  const r = Math.max(st.rmin + 0.25, 0.75), zone = "R" + Math.floor(rand() * 1e6), top = RING_Z;
  const out = n >= 3 ? [0, 1] : [1], back = n >= 4 ? [1, 0] : n === 3 ? [1] : n === 2 ? [1] : [];
  const pieces = [];
  const A = [{ f: -(r + 1.7), l: 0, z: null }, { f: -(r + 0.45), l: 0.35, z: 0.4, zone }, { f: -r, l: 1.35, z: 1.2, zone, lin: true }];
  const leg = (f, ks, ring, order) => {
    for (const k of order) {
      A.push({ f, railK: k, dl: -0.35, z: top, zone });
      const has = ks.includes(k);
      A.push({ f, railK: k, dl: 0, z: top, zone, pass: has ? { local: pieces.length } : null });
      if (has) pieces.push({ type: "ring", trick: "hairpin", at: { f, railK: k, dl: 0 }, z: top });
      A.push({ f, railK: k, dl: 0.35, z: top, zone });
    }
  };
  leg(-r, out, true, [0, 1]);
  for (let a = 180; a >= 0; a -= 30) A.push({ f: r * Math.cos(a * Math.PI / 180), railK: 1, dl: 0.55 + r * Math.sin(a * Math.PI / 180), z: top, zone });
  const rev = [];
  for (const k of [1, 0]) {
    A.push({ f: r, railK: k, dl: 0.35, z: top, zone });
    const has = back.includes(k);
    A.push({ f: r, railK: k, dl: 0, z: top, zone, pass: has ? { local: pieces.length } : null });
    if (has) pieces.push({ type: "ring", trick: "hairpin", at: { f: r, railK: k, dl: 0 }, z: top });
    A.push({ f: r, railK: k, dl: -0.35, z: top, zone });
  }
  A.push({ f: r, l: 1.35, z: 1.2, zone, lin: true }, { f: r + 0.45, l: 0.35, z: 0.4, zone }, { f: r + 1.7, l: 0, z: null });
  return { anchors: A, before: r + 1.8, after: r + 1.8, inward: 4 + 0.55 + r, entryZ: 0.25, exitZ: 0.25, pieces, sideOnly: true, levels: { easy: "skip" } };
}
function trickZigzag(st, rand, n) {
  const P = OPEN + PIPE, z = GATE_Z, zone = "Z" + Math.floor(rand() * 1e6), L = n === 3 ? 1.95 : 1.35;
  const fk = (k) => (k - (n - 1) / 2) * P, last = fk(n - 1), outF = n % 2 ? last + 2 : last + 1.6;
  const A = [{ f: fk(0) - 1.6, l: 0, z: null }];
  for (let k = 0; k < n; k++) A.push({ f: fk(k), l: L, z, zone, pass: { local: k, dir: { f: 0, l: k % 2 ? -1 : 1 } } });
  A.push({ f: outF, l: 0, z: null });
  const easy = [
    { f: fk(0) - 1.6, l: 0, z: null },
    { f: fk(0), l: L, z, zone, pass: { local: 0, dir: { f: 0, l: 1 } } },
    { f: fk(0) + 1.35, l: L + 1.05, z: null, zone },
    { f: outF, l: 0, z: null }
  ];
  const pieces = Array.from({ length: n }, (_, k) => ({ type: "gate", trick: "zigzag", at: { f: fk(k), l: L }, z }));
  return { anchors: A, before: -fk(0) + 1.8, after: outF + 0.2, inward: L + 1.7, entryZ: z, exitZ: z, pieces, levels: { easy } };
}
function plain(type, rand, st) {
  const lv = TYPES[type].levels, li = type === "ladder5" ? 2 + Math.floor(rand() * 3) : type === "ladder3" ? 1 + Math.floor(rand() * 2) : 0, z = lv[li];
  return {
    anchors: [{ f: -0.4, l: 0, z }, { f: 0, l: 0, z, pass: { local: 0, stage: li, dir: 1 } }, { f: 0.4, l: 0, z }],
    before: 0.8,
    after: 0.8,
    inward: 0,
    entryZ: z,
    exitZ: z,
    pieces: [{ type, stages: [li], trick: "once", at: { f: 0, l: 0 }, z }]
  };
}
function makeTrack(seed, opts) {
  return makeTrack1(seed, opts, false) || makeTrack1(seed, opts, "ladder5") || makeTrack1(seed, opts, true);
}
function makeTrack1(seed, opts, once) {
  const rand = rng(seed), st = STYLE[opts.style];
  const kit = cleanKit2(opts.kit);
  let pool = [];
  for (const t of ["gate", "cube", "ring", "ladder3", "ladder5"]) for (let i = 0; i < kit[t]; i++) pool.push(t);
  if (!opts.rings) pool = pool.filter((t) => t !== "ring");
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  pool = pool.slice(0, Math.min(opts.pieces, pool.length));
  const flags = opts.flags ? kit.flag : 0;
  const count = (t) => pool.filter((x) => x === t).length;
  const take = (t) => {
    const i = pool.indexOf(t);
    if (i >= 0) {
      pool.splice(i, 1);
      return true;
    }
    return false;
  };
  const items = [];
  for (let i = 0; i < st.alphas && count("cube"); i++) {
    take("cube");
    const ring = take("ring");
    items.push({ make: () => trickAlpha(st, rand, ring) });
  }
  if (count("ring")) {
    let k = 0;
    while (k < 4 && take("ring")) k++;
    const kk = k;
    items.push({ make: () => trickRings(st, rand, kk) });
  }
  {
    const zn = opts.zigzag ? st.zigzag || 0 : 0;
    if (zn && count("gate") >= zn + 1) {
      for (let i = 0; i < zn; i++) take("gate");
      items.push({ make: () => trickZigzag(st, rand, zn) });
    }
  }
  for (let i = 0; i < flags; i++) {
    let g = 0;
    while (g < 2 && take("gate")) g++;
    const gg = g;
    items.push({ make: () => trickFinger(st, rand, gg) });
  }
  for (const t of pool) {
    if (t.startsWith("ladder")) items.push({ make: (up) => trickLadder(t, st, rand, up, once), ladder: true });
    else items.push({ make: () => plain(t, rand, st), ring: t === "ring" });
  }
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  const rings = items.filter((it) => it.ring), rest = items.filter((it) => !it.ring);
  const at = Math.floor(rand() * (rest.length + 1));
  const seq = [...rest.slice(0, at), ...rings, ...rest.slice(at)];
  const built = seq.map((it, i) => {
    if (!it.ladder) return it.make();
    const next = seq[i + 1], prev = seq[i - 1];
    const up = next && next.ring ? true : prev && prev.ring ? false : rand() < 0.5;
    return it.make(up);
  });
  const placed = [];
  let u = 1.4, prevZ = GATE_Z, prevAfter = 0.6;
  for (const it of built) {
    const dz = it.entryZ == null ? 0 : Math.abs(it.entryZ - prevZ);
    let want = u + Math.max(0.4, CLIMB * dz - 0.4) + it.before + rand() * 0.8;
    let ok = false;
    for (let guard = 0; guard < 8 && !ok; guard++) {
      const leg = LEGS.find((l) => want >= l.u0 && want < l.u1);
      if (!leg) return null;
      if (leg.kind === "straight" && (!it.sideOnly || leg.hx === 0) && want - it.before >= leg.u0 + 0.7 && want + it.after <= leg.u1 - 0.7) {
        const room = Math.abs(leg.hx) ? HALL.l - 2.4 : HALL.w - 1.8;
        if (it.inward > room) return null;
        if (leg.i === LEGS.length - 1 && want + it.after > leg.u1 - 1.6) return null;
        ok = true;
        if (it.railSnap && leg.hx) {
          const w = RAILS.map((r) => leg.u0 + (r - leg.ax) / leg.hx).filter((v) => v >= want && v - it.before >= leg.u0 + 0.7 && v + it.after <= leg.u1 - 0.7).sort((a, b) => a - b)[0];
          if (w != null) want = w;
          else {
            ok = false;
            const next = LEGS.find((l) => l.kind === "straight" && l.u0 > leg.u0);
            if (!next) return null;
            want = next.u0 + 0.7 + it.before;
          }
        }
      } else {
        const next = LEGS.find((l) => l.kind === "straight" && l.u0 > want - (leg ? 0 : 0) && l !== leg && l.u0 >= (leg ? leg.u0 : 0));
        if (!next) return null;
        want = next.u0 + 0.7 + it.before;
      }
    }
    if (!ok) return null;
    placed.push({ ...it, u: want });
    u = want + it.after;
    if (it.exitZ != null) prevZ = it.exitZ;
  }
  if (u > PER - 1.6) return null;
  const AL = { full: [], mid: [], easy: [] };
  const all = (a) => {
    for (const k in AL) AL[k].push({ ...a });
  };
  all({ x: TIMING.x, y: TIMING.y - 0.45, z: GATE_Z, zone: "T" });
  all({ x: TIMING.x, y: TIMING.y, z: GATE_Z, pass: { piece: 0, k: 0 }, zone: "T" });
  all({ x: TIMING.x, y: TIMING.y + 0.45, z: GATE_Z, zone: "T" });
  const pieces = [{ type: "timing", x: TIMING.x, y: TIMING.y, z: GATE_Z, level: 0, passes: [], trick: "once" }];
  const flagsOut = [];
  const busy = placed.map((p) => [p.u - p.before - 1.3, p.u + p.after + 1.3]);
  const freeAt = (uu) => !busy.some(([a, b]) => uu > a && uu < b) && uu > 0.8 && uu < PER - 0.8;
  let pi = 0;
  for (let uu = 0.8; uu < PER - 0.8; uu += 0.2) {
    if (pi < placed.length && uu >= placed[pi].u - placed[pi].before - 0.3) {
      const p = placed[pi], B2 = basePoint(p.u), nx = -B2.hy, ny = B2.hx;
      const railL = (k) => RAILS.map((x) => Math.abs(x - B2.x)).sort((p2, q) => p2 - q)[k];
      const map = (a) => {
        const l = a.railK != null && !(a.hangRail && B2.hx) ? railL(a.railK) + (a.dl || 0) : a.l || 0;
        return { x: B2.x + a.f * B2.hx + l * nx, y: B2.y + a.f * B2.hy + l * ny };
      };
      const base = pieces.length;
      for (const pc of p.pieces || []) {
        const c = map(pc.at);
        pieces.push({ ...pc, x: c.x, y: c.y, passes: [], level: pc.stages ? pc.stages[0] : 0 });
      }
      if (p.flag) {
        const c = map(p.flag);
        flagsOut.push({ type: "flag", x: c.x, y: c.y, z: 0, passes: [], trick: "around" });
      }
      for (const k in AL) {
        const v = k === "full" ? p.anchors : p.levels && p.levels[k] !== void 0 ? p.levels[k] : k === "easy" && p.levels && p.levels.mid ? p.anchors : p.anchors;
        if (v === "skip") {
          for (let w = p.u - p.before + 0.4; w <= p.u + p.after - 0.4; w += 1.2) {
            const B22 = basePoint(w);
            AL[k].push({ x: B22.x, y: B22.y, z: null });
          }
          continue;
        }
        for (const a of v) {
          const q = { ...map(a), z: a.z, zone: a.zone, round: a.round, pass: a.pass ? { piece: base + a.pass.local, info: a.pass } : null };
          if (a.pass && a.pass.dir && a.pass.dir.f != null) q.hx = a.pass.dir.f * B2.hx + a.pass.dir.l * nx, q.hy = a.pass.dir.f * B2.hy + a.pass.dir.l * ny;
          AL[k].push(q);
        }
      }
      uu = p.u + p.after + 0.3;
      pi++;
      continue;
    }
    const B = basePoint(uu);
    const stepOk = B.leg.kind === "corner" ? Math.abs((uu - B.leg.u0) % 0.6) < 0.11 : Math.abs((uu - B.leg.u0) % 1.6) < 0.11;
    if (stepOk && freeAt(uu)) all({ x: B.x, y: B.y, z: null });
  }
  for (const f of flagsOut) pieces.push(f);
  return finish(seed, opts, st, AL, pieces);
}
var TAU = 2 * Math.PI;
var M2 = (a) => (a % TAU + TAU) % TAU;
function dubinsBest(q0, q1, r) {
  const dx = q1.x - q0.x, dy = q1.y - q0.y, d = Math.hypot(dx, dy) / r, th = Math.atan2(dy, dx);
  const a = M2(q0.h - th), b = M2(q1.h - th), sa = Math.sin(a), sb = Math.sin(b), ca = Math.cos(a), cb = Math.cos(b), cab = Math.cos(a - b);
  const W = [];
  let p2 = 2 + d * d - 2 * cab + 2 * d * (sa - sb);
  if (p2 >= 0) {
    const t1 = Math.atan2(cb - ca, d + sa - sb);
    W.push(["LSL", M2(-a + t1), Math.sqrt(p2), M2(b - t1)]);
  }
  p2 = 2 + d * d - 2 * cab + 2 * d * (sb - sa);
  if (p2 >= 0) {
    const t1 = Math.atan2(ca - cb, d - sa + sb);
    W.push(["RSR", M2(a - t1), Math.sqrt(p2), M2(-b + t1)]);
  }
  p2 = -2 + d * d + 2 * cab + 2 * d * (sa + sb);
  if (p2 >= 0) {
    const p = Math.sqrt(p2), t2 = Math.atan2(-ca - cb, d + sa + sb) - Math.atan2(-2, p);
    W.push(["LSR", M2(-a + t2), p, M2(-b + t2)]);
  }
  p2 = d * d - 2 + 2 * cab - 2 * d * (sa + sb);
  if (p2 >= 0) {
    const p = Math.sqrt(p2), t2 = Math.atan2(ca + cb, d - sa - sb) - Math.atan2(2, p);
    W.push(["RSL", M2(a - t2), p, M2(b - t2)]);
  }
  let tmp = (6 - d * d + 2 * cab + 2 * d * (sa - sb)) / 8;
  if (Math.abs(tmp) <= 1) {
    const p = M2(TAU - Math.acos(tmp)), t = M2(a - Math.atan2(ca - cb, d - sa + sb) + p / 2);
    W.push(["RLR", t, p, M2(a - b - t + p)]);
  }
  tmp = (6 - d * d + 2 * cab + 2 * d * (sb - sa)) / 8;
  if (Math.abs(tmp) <= 1) {
    const p = M2(TAU - Math.acos(tmp)), t = M2(-a + Math.atan2(-ca + cb, d + sa - sb) + p / 2);
    W.push(["LRL", t, p, M2(b - a - t + p)]);
  }
  let best = null;
  for (const w of W) {
    const L = (w[1] + w[2] + w[3]) * r;
    if (!best || L < best.len) best = { word: w[0], segs: [w[1] * r, w[2] * r, w[3] * r], len: L, r };
  }
  return best;
}
function walk(q, kind, len, r, out) {
  const n = Math.max(1, Math.ceil(len / STEP));
  for (let i = 1; i <= n; i++) {
    const s = len * i / n;
    let x, y, h;
    if (kind === "S") {
      x = q.x + s * Math.cos(q.h);
      y = q.y + s * Math.sin(q.h);
      h = q.h;
    } else if (kind === "L") {
      h = q.h + s / r;
      x = q.x + r * (Math.sin(h) - Math.sin(q.h));
      y = q.y - r * (Math.cos(h) - Math.cos(q.h));
    } else {
      h = q.h - s / r;
      x = q.x - r * (Math.sin(h) - Math.sin(q.h));
      y = q.y + r * (Math.cos(h) - Math.cos(q.h));
    }
    out.push({ x, y, h });
  }
  return out.length ? { ...out[out.length - 1] } : q;
}
function dubinsPts(q0, q1, r, out) {
  const b = dubinsBest(q0, q1, r);
  let q = { ...q0 };
  for (let i = 0; i < 3; i++) if (b.segs[i] > 1e-6) q = walk(q, b.word[i], b.segs[i], r, out);
  return b.len;
}
var PRE = 0.3;
function buildLine(anchors, nPieces, st) {
  const m = anchors.length, passes = Array.from({ length: nPieces }, () => []);
  const keys = [];
  anchors.forEach((a, i) => {
    if (!a.pass && !a.round) return;
    let hx = a.hx, hy = a.hy;
    if (hx == null) {
      const p = anchors[(i - 1 + m) % m], n2 = anchors[(i + 1) % m];
      hx = n2.x - p.x;
      hy = n2.y - p.y;
    }
    keys.push({ ...a, h: Math.atan2(hy, hx) });
  });
  const pts = [], tags = [];
  let cur = null;
  const add = (arr, zone) => {
    for (const p of arr) {
      p.zone = zone;
      pts.push(p);
    }
  };
  const zoneOf = (a, b) => a && b && a.zone && a.zone === b.zone ? a.zone : null;
  const entry = (k) => ({ x: k.x - PRE * Math.cos(k.h), y: k.y - PRE * Math.sin(k.h), h: k.h });
  const k0 = keys[0];
  cur = { x: k0.x, y: k0.y, h: k0.h };
  pts.push({ ...cur, zone: k0.zone });
  tags.push({ i: 0, z: k0.z, pass: k0.pass });
  {
    const o = [];
    cur = walk(cur, "S", PRE, 1, o);
    add(o, k0.zone);
  }
  for (let j = 1; j <= keys.length; j++) {
    const k = keys[j % keys.length], prev = keys[j - 1];
    if (k.round) {
      const nk = keys[(j + 1) % keys.length], B = entry(nk), r = k.round.r;
      let best = null;
      for (const dir of [1, -1]) for (let ai = 0; ai < 24; ai++) {
        const ain = ai / 24 * TAU, Pin = { x: k.x + r * Math.cos(ain), y: k.y + r * Math.sin(ain), h: ain + dir * Math.PI / 2 };
        const l1 = dubinsBest(cur, Pin, st.turn).len;
        if (best && l1 > best.len) continue;
        for (let sw = 4; sw <= 9; sw++) {
          const sweep = sw / 12 * TAU, aout = ain + dir * sweep;
          const Pout = { x: k.x + r * Math.cos(aout), y: k.y + r * Math.sin(aout), h: aout + dir * Math.PI / 2 };
          const L = l1 + sweep * r + dubinsBest(Pout, B, st.turn).len;
          if (!best || L < best.len) best = { len: L, Pin, sweep, dir };
        }
      }
      const o2 = [];
      dubinsPts(cur, best.Pin, st.turn, o2);
      tags.push({ i: pts.length + o2.length - 1, z: null });
      cur = walk(best.Pin, best.dir > 0 ? "L" : "R", best.sweep * r, r, o2);
      add(o2, k.zone);
      continue;
    }
    const o = [];
    if (prev.pass && prev.pass.info && prev.pass.info.orbit && !prev.round) {
      cur = walk({ x: prev.x, y: prev.y, h: prev.h }, "L", TAU * prev.pass.info.orbit, prev.pass.info.orbit, o);
      pts.splice(pts.length - Math.round(PRE / STEP));
      add(o, prev.zone);
    } else {
      dubinsPts(cur, entry(k), st.turn, o);
      cur = entry(k);
      const z0 = zoneOf(prev, k), nn = o.length, near = Math.round(1.2 / STEP);
      o.forEach((p, i) => {
        p.zone = i < near && prev.zone && prev.zone !== "T" ? prev.zone : nn - i <= near && k.zone && k.zone !== "T" ? k.zone : z0;
        pts.push(p);
      });
      const s1 = [];
      cur = walk(cur, "S", PRE, 1, s1);
      add(s1, k.zone);
    }
    if (j === keys.length) break;
    tags.push({ i: pts.length - 1, z: k.z, pass: k.pass });
    const s2 = [];
    cur = walk(cur, "S", PRE, 1, s2);
    add(s2, k.zone);
  }
  const n = pts.length;
  let s = 0;
  pts.forEach((p, i) => {
    if (i) s += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
    p.s2 = s;
  });
  const len2 = s + Math.hypot(pts[0].x - pts[n - 1].x, pts[0].y - pts[n - 1].y);
  const zt = tags.filter((t) => t.z != null);
  for (let a = 0; a < zt.length; a++) {
    const A = zt[a], Bt = zt[(a + 1) % zt.length];
    const sA = pts[A.i].s2, sB = Bt.i > A.i || a < zt.length - 1 ? pts[Bt.i].s2 : len2;
    const span = sB - sA || 1;
    for (let i = A.i; i !== (a === zt.length - 1 ? n : Bt.i); i++) {
      if (i >= n) break;
      const f = (pts[i].s2 - sA) / span;
      pts[i].z = A.z + (Bt.z - A.z) * f;
    }
  }
  s = 0;
  pts.forEach((p, i) => {
    if (i) s += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y, p.z - pts[i - 1].z);
    p.s = s;
  });
  const length = s + Math.hypot(pts[0].x - pts[n - 1].x, pts[0].y - pts[n - 1].y, pts[0].z - pts[n - 1].z);
  for (const t of tags) if (t.pass) {
    const p = pts[t.i];
    passes[t.pass.piece].push({ s: p.s, x: p.x, y: p.y, z: p.z, dx: Math.cos(p.h), dy: Math.sin(p.h), info: t.pass.info });
  }
  return { line: { pts, length }, passes };
}
function finish(seed, opts, st, AL, pieces) {
  const levels = {};
  const lifts = pieces.map((pc) => liftOf(pc));
  for (const k of ["full", "easy"]) {
    const b = buildLine(AL[k].map((q) => q.pass && lifts[q.pass.piece] && q.z != null ? { ...q, z: q.z + lifts[q.pass.piece] } : q), pieces.length, st);
    for (const p of b.line.pts) if (p.z != null) {
      const f = floorAt(p.x, p.y);
      if (f && p.z < f + 0.25) p.z = f + 0.25;
    }
    const pcs = pieces.map((pc, i) => ({ ...pc, passes: b.passes[i] }));
    for (const pc of pcs) if (pc.passes.length) {
      pc.dx = pc.passes[0].dx;
      pc.dy = pc.passes[0].dy;
    }
    const facts = check(pcs, b.line, st);
    if (!facts) return null;
    levels[k] = { line: b.line, facts, passes: b.passes };
  }
  const full = levels.full;
  pieces.forEach((pc, i) => {
    pc.passes = full.passes[i];
  });
  for (const pc of pieces) if (pc.passes.length) {
    pc.dx = pc.passes[0].dx;
    pc.dy = pc.passes[0].dy;
  } else {
    pc.dx = 0;
    pc.dy = 1;
  }
  pieces[0].dx = 0;
  pieces[0].dy = 1;
  const passes = pieces.map((pc) => ({ x: pc.x, y: pc.y, z: pc.z, dx: pc.dx, dy: pc.dy }));
  return { seed, opts: { ...opts }, pieces, passes, line: full.line, facts: full.facts, levels, score: score(full.facts, pieces, full.line, st), al: AL };
}
function check(pieces, line, st) {
  const { pts, length } = line, n = pts.length;
  for (const p of pts) if (p.x < MARGIN || p.x > HALL.w - MARGIN || p.y < MARGIN || p.y > HALL.l - MARGIN || p.z < 0.15 || p.z > HALL.h - 0.2) return null;
  const rmin = Math.min(st.turn, st.orbit, st.pole);
  let turn = 0;
  for (let i = 0; i < n; i += 3) {
    const a = pts[i], b = pts[(i + 3) % n], c = pts[(i + 6) % n];
    let d = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    turn += Math.abs(d);
  }
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], h = Math.hypot(b.x - a.x, b.y - a.y);
    if (h > 1e-6 && Math.abs(b.z - a.z) / h > 1) return null;
  }
  for (const pc of pieces) if (onRail(pc.type)) {
    if (!RAILS.some((x) => Math.abs(pc.x - x) < 0.06)) return null;
    for (const ps2 of pc.passes) if (Math.min(Math.abs(ps2.dx), Math.abs(ps2.dy)) > Math.sin(12 * Math.PI / 180)) return null;
  }
  for (const pc of pieces) {
    const t = TYPES[pc.type];
    for (const p of pts) {
      if (pc.passes.some((ps2) => {
        let ds = Math.abs(p.s - ps2.s);
        ds = Math.min(ds, length - ds);
        return ds < Math.max(0.75, t.r + 0.3);
      })) continue;
      if (p.z < t.zmin - 0.25 || p.z > t.zmax + 0.25) continue;
      if (Math.hypot(p.x - pc.x, p.y - pc.y) < t.r) return null;
    }
  }
  let crossings = 0;
  for (let i = 0; i < n; i += 2) for (let j = i + 2; j < n; j += 2) {
    let gap = Math.abs(pts[i].s - pts[j].s);
    gap = Math.min(gap, length - gap);
    if (gap < 2) continue;
    if (Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) < 0.8) {
      if (pts[i].zone && (pts[i].zone[0] === "L" || pts[i].zone[0] === "Z") && pts[i].zone === pts[j].zone) continue;
      return null;
    }
  }
  return { rmin, turn, crossings: crossings ? 1 : 0, length };
}
function score(f, pieces, line, st) {
  const [lo, hi] = st.lap, L = f.length;
  let sc = -(L < lo ? (lo - L) * 1.5 : L > hi ? (L - hi) * 1.5 : 0);
  const pts = line.pts;
  const mid = pts.filter((p) => p.x > 3 && p.x < 7 && p.y > 4 && p.y < 22).length / pts.length;
  sc += mid * 60;
  const zs = pts.map((p) => p.z), zm = zs.reduce((a, b) => a + b, 0) / zs.length;
  sc += Math.sqrt(zs.reduce((a, b) => a + (b - zm) ** 2, 0) / zs.length) * 8;
  sc += pieces.filter((p) => p.trick === "loop").length * 8 + pieces.filter((p) => p.trick === "climb" || p.trick === "descend").length * 12;
  sc += pieces.filter((p) => p.trick === "zigzag").length * 7;
  return sc;
}
var clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function cleanEdits(edits, pieces) {
  const out = {};
  for (const [k, e] of Object.entries(edits || {})) {
    const i = Number(k), pc = pieces[i];
    if (!pc || pc.type === "timing" || !e) continue;
    let dx = clampN(Number(e.dx) || 0, -HALL.w, HALL.w), dy = clampN(Number(e.dy) || 0, -HALL.l, HALL.l), rot = (Math.round(Number(e.rot) || 0) % 360 + 360) % 360;
    dx = clampN(pc.x + dx, 0.3, HALL.w - 0.3) - pc.x;
    dy = clampN(pc.y + dy, 0.3, HALL.l - 0.3) - pc.y;
    if (onRail(pc.type)) {
      dx = RAILS.reduce((b, x) => Math.abs(x - (pc.x + dx)) < Math.abs(b - (pc.x + dx)) ? x : b, RAILS[0]) - pc.x;
      rot = Math.round(rot / 90) * 90 % 360;
    }
    if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6 && !rot) continue;
    out[i] = { dx: Math.round(dx * 100) / 100, dy: Math.round(dy * 100) / 100, rot };
  }
  return out;
}
var ADDABLE = ["gate", "cube", "ladder3", "ladder5", "ring", "flag"];
var yawOfRot = (rot) => (90 - rot) * Math.PI / 180;
var nearRail = (x) => RAILS.reduce((b, r) => Math.abs(r - x) < Math.abs(b - x) ? r : b, RAILS[0]);
function cleanChanges(changes, base) {
  const c = changes || {}, n = base.pieces.length;
  const removed = [...new Set((Array.isArray(c.removed) ? c.removed : []).map(Number))].filter((i) => Number.isInteger(i) && i > 0 && i < n).sort((x, y) => x - y);
  const have = {};
  base.pieces.forEach((pc, i) => {
    if (pc.type !== "timing" && !removed.includes(i)) have[pc.type] = (have[pc.type] || 0) + 1;
  });
  const added = [];
  for (const a of (Array.isArray(c.added) ? c.added : []).slice(0, 20)) {
    if (!a || !ADDABLE.includes(a.type) || (have[a.type] || 0) >= (KIT_MAX2[a.type] || 0)) continue;
    have[a.type] = (have[a.type] || 0) + 1;
    let x = clampN(Number(a.x) || HALL.w / 2, 0.3, HALL.w - 0.3), rot = (Math.round(Number(a.rot) || 0) % 360 + 360) % 360;
    const y = clampN(Number(a.y) || HALL.l / 2, 0.3, HALL.l - 0.3);
    if (onRail(a.type)) {
      x = nearRail(x);
      rot = Math.round(rot / 90) * 90 % 360;
    }
    added.push({ type: a.type, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, rot });
  }
  const ladders = {};
  const typeOf = (key) => key[0] === "a" ? added[Number(key.slice(1))]?.type : removed.includes(Number(key)) ? null : base.pieces[Number(key)]?.type;
  for (const [key, l] of Object.entries(c.ladders || {})) {
    const t = /^(\d{1,2}|a\d{1,2})$/.test(key) ? typeOf(key) : null;
    if (!t || !t.startsWith("ladder") || !l) continue;
    const levels = TYPES[t].levels.length, mode = ["up", "down", "once"].includes(l.mode) ? l.mode : "once";
    ladders[key] = { mode, n: clampN(Math.round(Number(l.n) || levels), 2, levels), at: clampN(Math.round(Number(l.at) || 0), 0, levels - 1) };
  }
  const order = {};
  for (const [key, v] of Object.entries(c.order || {})) {
    const t = /^(\d{1,2}|a\d{1,2})$/.test(key) && key !== "0" ? typeOf(key) : null, n2 = Math.round(Number(v));
    if (t && Number.isInteger(n2) && n2 >= 2 && n2 <= 99) order[key] = n2;
  }
  return { removed, added, ladders, order };
}
var ladderStages = (l, levels) => l.mode === "up" ? Array.from({ length: l.n }, (_, i) => i) : l.mode === "down" ? Array.from({ length: l.n }, (_, i) => l.n - 1 - i) : [Math.min(l.at, levels - 1)];
function relayout(base, edits, changes) {
  edits = cleanEdits(edits, base.pieces);
  const ch = cleanChanges(changes, base);
  const changed = ch.removed.length || ch.added.length || Object.keys(ch.ladders).length || Object.keys(ch.order).length;
  if (!Object.keys(edits).length && !changed && !base.pieces.some((pc) => liftOf(pc) > 5e-3)) return { ...base, pieces: base.pieces.map((pc, i) => ({ ...pc, key: String(i) })), edits, changes: ch, issues: issuesOf(base) };
  const st = STYLE[base.opts.style];
  const all = base.pieces.map((pc, i) => ({ ...pc, key: String(i) }));
  const moves = /* @__PURE__ */ new Map();
  for (const [k, e] of Object.entries(edits)) {
    const i = Number(k), pc = all[i], a = -e.rot * Math.PI / 180;
    moves.set(i, { cx: pc.x, cy: pc.y, nx: pc.x + e.dx, ny: pc.y + e.dy, c: Math.cos(a), s: Math.sin(a) });
    pc.x += e.dx;
    pc.y += e.dy;
  }
  ch.added.forEach((a, k) => {
    const yaw = yawOfRot(a.rot), z = a.type === "ring" ? RING_Z : a.type === "cube" ? CUBE_Z : a.type === "flag" ? 0 : GATE_Z;
    all.push({ type: a.type, x: a.x, y: a.y, z, trick: "once", key: "a" + k, added: true, dx: Math.cos(yaw), dy: Math.sin(yaw), passes: [] });
  });
  const removed = new Set(ch.removed);
  const flagAt = /* @__PURE__ */ new Map();
  base.pieces.forEach((pc, i) => {
    if (pc.type === "flag") flagAt.set(pc.x.toFixed(4) + "," + pc.y.toFixed(4), i);
  });
  const ladderOf = (i) => ch.ladders[all[i].key];
  const ladderKeys = (i, tmpl, level) => {
    const pc = all[i], lv = TYPES[pc.type].levels, l = ladderOf(i) || { mode: "once", n: 1, at: 0 };
    const sts = level === "easy" ? [0] : ladderStages(l, lv.length);
    return sts.map((sIdx, j) => ({
      x: tmpl.x,
      y: tmpl.y,
      z: lv[sIdx],
      hx: tmpl.hx,
      hy: tmpl.hy,
      zone: tmpl.zone || "L" + pc.key,
      pass: { piece: i, info: { local: 0, stage: sIdx, dir: { f: 1, l: 0 }, orbit: j < sts.length - 1 ? st.orbit : 0 } }
    }));
  };
  const levels = {};
  for (const k of ["full", "easy"]) {
    const src = base.al[k], m = src.length;
    let A = [];
    const done = /* @__PURE__ */ new Set();
    src.forEach((a, i) => {
      const q = { ...a };
      if (q.pass && q.hx == null) {
        const p = src[(i - 1 + m) % m], n = src[(i + 1) % m];
        q.hx = n.x - p.x;
        q.hy = n.y - p.y;
      }
      const who = q.pass ? q.pass.piece : q.round ? flagAt.get(q.x.toFixed(4) + "," + q.y.toFixed(4)) : void 0;
      if (who != null && removed.has(who)) return;
      const mv = who != null ? moves.get(who) : null;
      if (mv) {
        const dx = q.x - mv.cx, dy = q.y - mv.cy;
        q.x = mv.nx + dx * mv.c - dy * mv.s;
        q.y = mv.ny + dx * mv.s + dy * mv.c;
        if (q.hx != null) {
          const hx = q.hx * mv.c - q.hy * mv.s, hy = q.hx * mv.s + q.hy * mv.c;
          q.hx = hx;
          q.hy = hy;
        }
      }
      if (who != null) q.who = who;
      if (q.pass && ladderOf(who) && all[who].type.startsWith("ladder")) {
        if (done.has(who)) return;
        done.add(who);
        A.push(...ladderKeys(who, q, k).map((x) => ({ ...x, who })));
        return;
      }
      A.push(q);
    });
    A = resequence(A, moves, removed);
    for (let i = base.pieces.length; i < all.length; i++) {
      const pc = all[i];
      if (k === "easy" && pc.type === "ring") continue;
      let best = null;
      for (let g = 1; g <= A.length; g++) {
        const P = A[g - 1], Q = A[g % A.length];
        if (P.zone && P.zone === Q.zone) continue;
        const cost = Math.hypot(pc.x - P.x, pc.y - P.y) + Math.hypot(Q.x - pc.x, Q.y - pc.y) - Math.hypot(Q.x - P.x, Q.y - P.y);
        if (!best || cost < best.cost) best = { cost, at: g, P, Q };
      }
      if (!best) continue;
      let hx = pc.dx, hy = pc.dy;
      if (hx * (best.Q.x - best.P.x) + hy * (best.Q.y - best.P.y) < 0) {
        hx = -hx;
        hy = -hy;
      }
      const zone = "U" + pc.key;
      const ins = pc.type === "flag" ? [{ x: pc.x, y: pc.y, z: null, round: { r: st.pole }, zone }] : pc.type.startsWith("ladder") ? ladderKeys(i, { x: pc.x, y: pc.y, hx, hy, zone: "L" + pc.key }, k) : [{ x: pc.x, y: pc.y, z: pc.z, hx, hy, zone, pass: { piece: i, info: { local: 0 } } }];
      A.splice(best.at, 0, ...ins.map((q) => ({ ...q, who: i })));
    }
    A = placeInOrder(A, ch.order, all);
    const lifts = all.map((pc) => liftOf(pc));
    A = A.map((q) => q.who != null && lifts[q.who] && q.z != null ? { ...q, z: q.z + lifts[q.who] } : q);
    const b = buildLine(A, all.length, st);
    levels[k] = { line: b.line, allPasses: b.passes, facts: { length: b.line.length, rmin: Math.min(st.turn, st.orbit, st.pole) } };
  }
  const firstS = (i) => {
    const p = levels.full.allPasses[i];
    return p && p.length ? Math.min(...p.map((x) => x.s)) : Infinity;
  };
  const keep = all.map((_, i) => i).filter((i) => !removed.has(i)).sort((a, b) => a === 0 ? -1 : b === 0 ? 1 : firstS(a) - firstS(b) || a - b);
  for (const k in levels) {
    levels[k].passes = keep.map((i) => levels[k].allPasses[i]);
    delete levels[k].allPasses;
  }
  const pieces = keep.map((i, v) => {
    const pc = { ...all[i], passes: levels.full.passes[v], lift: liftOf(all[i]) };
    if (pc.passes.length) {
      pc.dx = pc.passes[0].dx;
      pc.dy = pc.passes[0].dy;
    } else if (moves.has(i)) {
      const mv = moves.get(i), dx = pc.dx * mv.c - pc.dy * mv.s, dy = pc.dx * mv.s + pc.dy * mv.c;
      pc.dx = dx;
      pc.dy = dy;
    }
    if (pc.type.startsWith("ladder")) {
      const sts = pc.passes.map((p) => p.info.stage);
      pc.stages = sts.length ? sts : pc.stages;
      pc.level = sts[0] ?? 0;
      pc.trick = sts.length > 1 ? sts[1] > sts[0] ? "climb" : "descend" : "once";
    }
    return pc;
  });
  for (const k in levels) for (const p of levels[k].line.pts) if (p.z != null) {
    const f = floorAt(p.x, p.y);
    if (f && p.z < f + 0.25) p.z = f + 0.25;
  }
  pieces[0].dx = 0;
  pieces[0].dy = 1;
  const tr = { ...base, pieces, passes: pieces.map((pc) => ({ x: pc.x, y: pc.y, z: pc.z, dx: pc.dx, dy: pc.dy })), line: levels.full.line, facts: levels.full.facts, levels, edits, changes: ch };
  tr.issues = issuesOf(tr);
  return tr;
}
function resequence(A, moves, removed) {
  const d = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  for (const who of moves.keys()) {
    if (who === 0 || removed.has(who)) continue;
    const at = A.findIndex((a) => a.who === who);
    if (at < 0) continue;
    const z = A[at].zone;
    let s = at, e = at;
    if (z) {
      while (s > 0 && A[s - 1].zone === z) s--;
      while (e < A.length - 1 && A[e + 1].zone === z) e++;
    } else while (e < A.length - 1 && A[e + 1].who === who) e++;
    const grp = A.slice(s, e + 1);
    if (grp.some((a) => a.who != null && a.who !== who)) continue;
    if (A.slice(e + 1).some((a) => a.who === who)) continue;
    const rest = A.slice(0, s).concat(A.slice(e + 1)), n = rest.length;
    const flips = grp.length === 1 && grp[0].pass ? [false, true] : [false];
    const cost = (g, flip) => {
      const P = rest[(g - 1 + n) % n], Q = rest[g % n];
      if (P.zone && P.zone === Q.zone) return Infinity;
      const F = flip ? grp[grp.length - 1] : grp[0], L = flip ? grp[0] : grp[grp.length - 1];
      let c = d(P, F) + d(L, Q) - d(P, Q);
      const g0 = grp[0];
      if (g0.hx != null && grp.length === 1) {
        const sgn = flip ? -1 : 1, h = Math.hypot(g0.hx, g0.hy) || 1;
        if (sgn * (g0.hx * (Q.x - P.x) + g0.hy * (Q.y - P.y)) / h < 0) c += 50;
      }
      return c;
    };
    const cur = cost(s, false);
    let best = { c: cur, g: s, flip: false };
    for (let g = 1; g <= n; g++) for (const f of flips) {
      const c = cost(g, f);
      if (c < best.c - 0.3) best = { c, g, flip: f };
    }
    if (best.g === s && !best.flip) continue;
    const ins = best.flip ? [{ ...grp[0], hx: -grp[0].hx, hy: -grp[0].hy }] : grp;
    A = rest.slice(0, best.g).concat(ins, rest.slice(best.g));
  }
  return A;
}
function unitsOf(A) {
  const units = [];
  A.forEach((q, j) => {
    const id = q.zone ? "z" + q.zone : q.who != null ? "w" + q.who : null;
    if (!id) return;
    const u = units[units.length - 1];
    if (u && u.id === id && u.end === j - 1) {
      u.end = j;
      if (q.who != null) u.whos.add(q.who);
    } else units.push({ id, start: j, end: j, whos: new Set(q.who != null ? [q.who] : []) });
  });
  return units.filter((u) => u.whos.size);
}
function placeInOrder(A, order, all) {
  const want = Object.entries(order || {}).map(([key, n]) => ({ who: all.findIndex((pc) => pc.key === key), n })).filter((o) => o.who > 0).sort((a, b) => a.n - b.n);
  for (const { who, n } of want) {
    const flown = unitsOf(A);
    const mine = flown.find((u) => u.whos.has(who));
    if (!mine) continue;
    const seq = [];
    for (const u of flown) for (const w of u.whos) if (all[w] && all[w].type !== "flag" && !seq.some((q) => q.w === w)) seq.push({ w, u });
    const now = seq.findIndex((q) => q.w === who), there = seq[Math.max(0, Math.min(n - 1, seq.length - 1))];
    if (now < 0 || !there || there.w === who) continue;
    const shared = mine.whos.size > 1;
    const take = (q, j) => j >= mine.start && j <= mine.end && (!shared || q.who === who);
    let seg = A.filter(take), rest = A.filter((q, j) => !take(q, j));
    if (shared) seg = seg.map((q) => ({ ...q, zone: "O" + who }));
    const t = unitsOf(rest).find((u) => u.whos.has(there.w));
    if (!t) continue;
    const at = n - 1 > now ? t.end + 1 : t.start;
    A = rest.slice(0, at).concat(seg, rest.slice(at));
  }
  return A;
}
function rebuild(saved2) {
  if (!saved2 || !Number.isFinite(saved2.seed) || !saved2.opts || !STYLE[saved2.opts.style]) return null;
  const base = makeTrack(saved2.seed >>> 0, saved2.opts);
  return base ? relayout(base, saved2.edits, { removed: saved2.removed, added: saved2.added, ladders: saved2.ladders, order: saved2.order }) : null;
}
function issuesOf(tr) {
  const out = [], seen = /* @__PURE__ */ new Set();
  const say = (key, text2, x, y, level) => {
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ text: text2, x, y, level });
  };
  for (const level of ["full", "easy"]) {
    const L = tr.levels[level];
    if (!L) continue;
    const { pts, length } = L.line, n = pts.length, P = tr.pieces.map((pc, i) => ({ ...pc, passes: L.passes[i] }));
    for (const p of pts) {
      if (p.x < MARGIN || p.x > HALL.w - MARGIN || p.y < MARGIN || p.y > HALL.l - MARGIN) say("wall" + level, "The line comes closer than 40 cm to a wall.", p.x, p.y, level);
      if (p.z > HALL.h - 0.2) say("ceil" + level, "The line goes too close to the ceiling.", p.x, p.y, level);
    }
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], h = Math.hypot(b.x - a.x, b.y - a.y);
      if (h > 1e-6 && Math.abs(b.z - a.z) / h > 1) {
        say("climb" + level, "A climb or dive is steeper than 45\xB0: move the pieces further apart.", a.x, a.y, level);
        break;
      }
    }
    P.forEach((pc, k) => {
      const t = TYPES[pc.type];
      for (const p of pts) {
        if (pc.passes.some((ps2) => {
          let ds = Math.abs(p.s - ps2.s);
          ds = Math.min(ds, length - ds);
          return ds < Math.max(0.75, t.r + 0.3);
        })) continue;
        if (p.z < t.zmin - 0.25 || p.z > t.zmax + 0.25) continue;
        if (Math.hypot(p.x - pc.x, p.y - pc.y) < t.r) {
          say("clip" + k, `The line hits piece ${k + 1} (${t.label}).`, pc.x, pc.y, level);
          break;
        }
      }
    });
    let crosses = 0;
    for (let i = 0; i < n && crosses < 3; i += 2) for (let j = i + 2; j < n; j += 2) {
      let gap = Math.abs(pts[i].s - pts[j].s);
      gap = Math.min(gap, length - gap);
      if (gap < 2) continue;
      if (Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) < 0.8) {
        if (pts[i].zone && (pts[i].zone[0] === "L" || pts[i].zone[0] === "Z") && pts[i].zone === pts[j].zone) continue;
        const key = "x" + Math.round(pts[i].x) + "," + Math.round(pts[i].y);
        if (!seen.has(key)) {
          crosses++;
          say(key, `The line crosses or runs close by itself (${(HALL.w - pts[i].x).toFixed(1)} m from the right wall, ${pts[i].y.toFixed(1)} m up).`, pts[i].x, pts[i].y, level);
        }
        break;
      }
    }
  }
  return out;
}
var r6 = (v) => Math.round(v * 1e6) / 1e6;
function hash8(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
function toWebFPV(tr, level = "full", now = /* @__PURE__ */ new Date()) {
  const L = tr.levels[level];
  const elements = [], sequence = [], pieceEls = /* @__PURE__ */ new Map();
  let ne = 0, nq = 0;
  const el = (type, x, y, yaw, dims, extra = {}) => {
    const e = { id: `el-${++ne}`, type, name: "", position: { x: r6(x), y: r6(y), z: 0 }, yaw: r6(Math.atan2(Math.sin(yaw), Math.cos(yaw))), pitch: 0, yawOverridden: true, dims, ...extra };
    elements.push(e);
    return e;
  };
  const yawOf = (pc) => Math.atan2(pc.dy, pc.dx);
  tr.pieces.forEach((pc, i) => {
    const yaw = yawOf(pc);
    if (pc.type === "gate") pieceEls.set(i, { el: el("gate", pc.x, pc.y, yaw, { levels: 1, sillH: r6(SILL + (pc.lift || 0)), clearW: OPEN, clearH: OPEN, levelPitch: OPEN + PIPE }), yaw });
    else if (pc.type === "timing") pieceEls.set(i, { el: el("flaggedGate", pc.x, pc.y, yaw, { levels: 1, sillH: SILL, clearW: OPEN, clearH: OPEN, levelPitch: OPEN + PIPE, flagH: 0.5 }, { name: "Timing gate", flagSide: "both" }), yaw });
    else if (pc.type.startsWith("ladder")) {
      const Ld = LADDER[pc.type], lv = TYPES[pc.type].levels, hex = Ld.shape === "hex";
      const stages2 = lv.map((z, k) => el(
        hex ? "hexGate" : "hoop",
        pc.x,
        pc.y,
        yaw,
        { levels: 1, sillH: r6(z - Ld.h / 2), clearW: r6(Ld.w), clearH: r6(Ld.h), levelPitch: r6(Ld.pitch) },
        { name: `${TYPES[pc.type].label} ${k + 1}`, group: `grp-lad-${i + 1}`, ...z - Ld.h / 2 > 5e-3 ? { floating: true } : {} }
      ));
      pieceEls.set(i, { stages: stages2, yaw });
    } else if (pc.type === "ring") pieceEls.set(i, { el: el("hoop", pc.x, pc.y, yaw, { levels: 1, sillH: r6(pc.z - OPEN / 2), clearW: OPEN, clearH: OPEN, levelPitch: OPEN + PIPE }, { name: "Ring", floating: true }), yaw });
    else if (pc.type === "flag") pieceEls.set(i, { el: el("flag", pc.x, pc.y, 0, { height: 1.9, poleRadius: 0.012, clearance: 0.45 }, { name: "Flag" }) });
    else if (pc.type === "cube") {
      const c = Math.cos(yaw), s = Math.sin(yaw), h = CUBE.edge / 2, group = `grp-${i + 1}`;
      const dims = { levels: 1, sillH: r6(CUBE_Z - CUBE.hole / 2), clearW: CUBE.hole, clearH: CUBE.hole, levelPitch: CUBE.edge };
      const back = el("hoop", pc.x - h * c, pc.y - h * s, yaw, dims, { group, name: "Cube", floating: true });
      const front = el("hoop", pc.x + h * c, pc.y + h * s, yaw, dims, { group, name: "Cube", floating: true });
      for (const k of [1, -1]) el("hoop", pc.x - k * h * s, pc.y + k * h * c, yaw + Math.PI / 2, dims, { group, name: "Cube", floating: true });
      pieceEls.set(i, { back, front, yaw });
    }
  });
  const events = [];
  tr.pieces.forEach((pc, i) => (L.passes[i] || []).forEach((ps2) => events.push({ s: ps2.s, i, ps: ps2 })));
  const pts = L.line.pts;
  tr.pieces.forEach((pc, i) => {
    if (pc.type !== "flag") return;
    let best = null;
    pts.forEach((p, k) => {
      const d = Math.hypot(p.x - pc.x, p.y - pc.y);
      if (!best || d < best.d) best = { d, k };
    });
    if (best && best.d < 1.2) events.push({ s: pts[best.k].s, i, at: best.k, d: best.d });
  });
  events.sort((a, b) => a.s - b.s);
  const t0 = events.findIndex((e) => tr.pieces[e.i].type === "timing");
  const order = [...events.slice(Math.max(0, t0)), ...events.slice(0, Math.max(0, t0))];
  let prev = null;
  for (const ev of order) {
    const pc = tr.pieces[ev.i], m = pieceEls.get(ev.i);
    const q = (elementId, extra) => sequence.push({ id: `sq-${++nq}`, elementId, apertureIndex: null, entry: null, passSide: null, clearance: null, overridden: true, ...extra });
    if (pc.type === "flag") {
      const p = pts[ev.at], n = pts[(ev.at + 1) % pts.length];
      const cross = (n.x - p.x) * (pc.y - p.y) - (n.y - p.y) * (pc.x - p.x);
      q(m.el.id, { passSide: cross > 0 ? "right" : "left", clearance: r6(Math.max(0.2, ev.d)) });
    } else {
      const dir = Math.atan2(ev.ps.dy, ev.ps.dx), entry = Math.cos(dir - m.yaw) >= 0 ? 1 : -1;
      if (pc.type === "cube") {
        const [a, b] = entry > 0 ? [m.back, m.front] : [m.front, m.back];
        q(a.id, { apertureIndex: 0, entry });
        q(b.id, { apertureIndex: 0, entry });
      } else {
        if (pc.type.startsWith("ladder")) {
          const stage = Math.max(0, Math.min(m.stages.length - 1, ev.ps.info?.stage ?? 0));
          q(m.stages[stage].id, { apertureIndex: 0, entry, ...prev === ev.i ? { wrap: "left" } : {} });
        } else q(m.el.id, { apertureIndex: 0, entry });
      }
    }
    prev = ev.i;
  }
  elements.push({ id: `el-${++ne}`, type: "startPads", name: "", position: { x: START.x, y: START.y, z: 0 }, yaw: r6(Math.PI / 2), pitch: 0, yawOverridden: true, dims: { pads: 1, spacing: 0.5, padSize: 0.4 } });
  const iso2 = now.toISOString().replace(/\.\d+Z$/, "Z");
  const tag = code(tr.seed) + (level === "easy" ? " Beginner" : "");
  return {
    schemaVersion: 3,
    id: "trk-" + hash8(tag + JSON.stringify(tr.edits || {})),
    name: `HOBIzone hall ${tag}`,
    createdUtc: iso2,
    modifiedUtc: iso2,
    trackClass: "micro",
    field: { width: HALL.w, depth: HALL.l, gridSize: 0.1 },
    credit: { designer: "tgiFlyDay track generator", series: "HOBIzone", source: "tgiFlyDay", note: `HOBIzone whoop hall, ${HALL.w} \xD7 ${HALL.l} \xD7 ${HALL.h} m` },
    elements,
    sequence
  };
}
async function webfpvPayload(tr, level = "full") {
  const bytes = new TextEncoder().encode(JSON.stringify(toWebFPV(tr, level)));
  const b64 = (u8) => {
    let bin = "";
    for (let i = 0; i < u8.length; i += 32768) bin += String.fromCharCode(...u8.subarray(i, i + 32768));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };
  if (typeof CompressionStream === "function") {
    const z = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
    return "z." + b64(z);
  }
  return "j." + b64(bytes);
}

// server/main.ts
var IN_EXE = sea.isSea();
var ROOT = IN_EXE ? (0, import_node_path10.dirname)(process.execPath) : (0, import_node_path10.resolve)((0, import_node_url.fileURLToPath)(new URL("..", __tgiFlyDayUrl)));
var APP_DIR = process.env.TGIFLYDAY_APP_DIR ?? process.env.FLYDAY_APP_DIR;
var WEB = APP_DIR ? (0, import_node_path10.join)(APP_DIR, "web") : (0, import_node_path10.join)(ROOT, "web");
var WEB_FROM_DISK = !IN_EXE || !!APP_DIR || (0, import_node_fs10.existsSync)((0, import_node_path10.join)(WEB, "console.html"));
async function webFile(full) {
  if (WEB_FROM_DISK) return (0, import_promises2.readFile)(full);
  return Buffer.from(sea.getAsset("web/" + (0, import_node_path10.relative)(WEB, full).split(import_node_path10.sep).join("/")));
}
var DATA_FILE = process.env.TGIFLYDAY_DATA ?? (0, import_node_path10.join)(ROOT, "data", "flyday.json");
var PORT = Number(process.env.PORT ?? 8080);
var PHOTOS = (0, import_node_path10.join)((0, import_node_path10.resolve)(DATA_FILE, ".."), "photos");
var photoFile = (id) => {
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) throw new EngineError("No such pilot.");
  return (0, import_node_path10.join)(PHOTOS, `${id}.jpg`);
};
var KNOWN = (0, import_node_path10.join)(PHOTOS, "known");
var knownFile = (callsign) => (0, import_node_path10.join)(KNOWN, `${Buffer.from(callsign.trim().toLowerCase()).toString("base64url").slice(0, 160)}.jpg`);
function rememberPhoto(id) {
  const p = engine.pilots.get(id);
  if (!p?.photo) return;
  try {
    (0, import_node_fs10.mkdirSync)(KNOWN, { recursive: true });
    (0, import_node_fs10.copyFileSync)(photoFile(id), knownFile(p.callsign));
  } catch {
  }
}
var tracks = new TrackStore((0, import_node_path10.join)((0, import_node_path10.resolve)(DATA_FILE, ".."), "track.json"));
var KNOWN_FILE = (0, import_node_path10.join)((0, import_node_path10.resolve)(DATA_FILE, ".."), "known.json");
var known = (() => {
  try {
    return JSON.parse((0, import_node_fs10.readFileSync)(KNOWN_FILE, "utf8"));
  } catch {
    return {};
  }
})();
var knownKey = (callsign) => callsign.trim().toLowerCase();
function rememberChannel(pilotId) {
  const p = engine.pilots.get(pilotId);
  if (!p) return;
  const k = knownKey(p.callsign);
  const club = !!engine.clubQuadOf(p);
  for (const [h, slots] of engine.heats.entries()) {
    const i = slots.indexOf(pilotId);
    if (i < 0) continue;
    const channel = club ? known[k]?.channel : engine.channelOf(h, i);
    if (known[k]?.channel === channel && !!known[k]?.club === club) return;
    known[k] = { ...channel ? { channel } : {}, ...club ? { club } : {} };
    try {
      (0, import_node_fs10.mkdirSync)((0, import_node_path10.resolve)(KNOWN_FILE, ".."), { recursive: true });
      (0, import_node_fs10.writeFileSync)(KNOWN_FILE, JSON.stringify(known, null, 1));
    } catch {
    }
    return;
  }
}
var CARDS_FILE = (0, import_node_path10.join)((0, import_node_path10.resolve)(DATA_FILE, ".."), "cards.json");
var LIGHT_LOG = (0, import_node_path10.join)((0, import_node_path10.resolve)(DATA_FILE, ".."), "light-log.jsonl");
function logLight(row) {
  try {
    (0, import_node_fs10.appendFileSync)(LIGHT_LOG, JSON.stringify(row) + "\n");
    if ((0, import_node_fs10.statSync)(LIGHT_LOG).size > 3e6) {
      const lines = (0, import_node_fs10.readFileSync)(LIGHT_LOG, "utf8").trim().split("\n");
      (0, import_node_fs10.writeFileSync)(LIGHT_LOG + ".tmp", lines.slice(Math.floor(lines.length / 2)).join("\n") + "\n");
      (0, import_node_fs10.renameSync)(LIGHT_LOG + ".tmp", LIGHT_LOG);
    }
  } catch {
  }
}
function readLightLog(since) {
  try {
    return (0, import_node_fs10.readFileSync)(LIGHT_LOG, "utf8").split("\n").filter(Boolean).map((l) => {
      try {
        return JSON.parse(l);
      } catch {
        return null;
      }
    }).filter((r) => r && r.t >= since);
  } catch {
    return [];
  }
}
var cards = (() => {
  try {
    return JSON.parse((0, import_node_fs10.readFileSync)(CARDS_FILE, "utf8"));
  } catch {
    return {};
  }
})();
function cardId(v) {
  const id = String(v ?? "").replace(/[^0-9A-Za-z]/g, "").toUpperCase();
  if (id.length < 4 || id.length > 20) throw new EngineError("That card couldn't be read. Tap it again.");
  return id;
}
function saveCards() {
  try {
    (0, import_node_fs10.mkdirSync)((0, import_node_path10.resolve)(CARDS_FILE, ".."), { recursive: true });
    (0, import_node_fs10.writeFileSync)(CARDS_FILE, JSON.stringify(cards, null, 1));
  } catch {
  }
}
function sendHome(pilotId) {
  rememberPhoto(pilotId);
  engine.leave(pilotId);
  try {
    (0, import_promises2.unlink)(photoFile(pilotId)).catch(() => {
    });
  } catch {
  }
}
function restorePhotos() {
  for (const p of engine.pilots.values()) {
    if (p.photo) continue;
    const known2 = knownFile(p.callsign);
    if (!(0, import_node_fs10.existsSync)(known2)) continue;
    try {
      (0, import_node_fs10.mkdirSync)(PHOTOS, { recursive: true });
      (0, import_node_fs10.copyFileSync)(known2, photoFile(p.id));
      engine.setPilotPhoto(p.id, Date.now().toString(36));
    } catch {
    }
  }
}
var OLD_DATA = (0, import_node_path10.join)(ROOT, "data", "eztimer.json");
if (!process.env.TGIFLYDAY_DATA && !(0, import_node_fs10.existsSync)(DATA_FILE) && (0, import_node_fs10.existsSync)(OLD_DATA)) (0, import_node_fs10.renameSync)(OLD_DATA, DATA_FILE);
var clients = /* @__PURE__ */ new Set();
function broadcast(type, payload) {
  const msg = `event: ${type}
data: ${JSON.stringify(payload)}

`;
  for (const res of clients) {
    if (res.destroyed || res.writableEnded) {
      clients.delete(res);
      continue;
    }
    try {
      res.write(msg);
    } catch {
      clients.delete(res);
    }
  }
}
var trackRecords = new TrackRecords((0, import_node_path10.resolve)(DATA_FILE, ".."));
function todayTag() {
  const t = tracks.data.today;
  if (!t || !Number.isFinite(t.seed)) return null;
  return { code: code(t.seed), id: stableId("track", pairing.state.id, t.seed, JSON.stringify(t.opts)) };
}
var stateDirty = false;
var saved = load(DATA_FILE);
var timerLink = null;
var outbox = null;
var engine = new Engine(saved, {
  onEvent: (type, data) => {
    if (type === "heat") {
      const tag = todayTag();
      trackRecords.add(tag, data);
      data = { ...data, track: tag };
    }
    outbox?.add(type, data);
  },
  onTimer: (cmd) => timerLink?.command(cmd),
  onAudio: (e) => broadcast("audio", { ...e, at: Date.now() }),
  onChange: () => {
    stateDirty = true;
    store.soon();
  }
});
var store = saver(DATA_FILE, () => engine.toSaved());
var pairing = new Install((0, import_node_path10.resolve)(DATA_FILE, ".."));
outbox = new Outbox((0, import_node_path10.resolve)(DATA_FILE, ".."), () => engine.config.cloud, (0, import_node_os2.hostname)(), (m) => console.log((/* @__PURE__ */ new Date()).toLocaleTimeString(), m), pairing);
var screenFeed = new ScreenFeed((0, import_node_path10.resolve)(DATA_FILE, ".."));
var wallNames = new WallNames((0, import_node_path10.resolve)(DATA_FILE, ".."));
var kioskAskedAt = null;
var kioskRestartAt = null;
var kioskNow = (now) => kioskScreen({
  sleep: engine.config.kioskSleep !== false,
  data: screenFeed.data,
  now,
  practice: engine.clock.phase !== "stopped" && engine.clock.phase !== "waiting",
  lastActivity: engine.lastActivity
});
var snapshot = (now) => ({
  ...engine.snapshot(now),
  kioskScreen: { ...kioskNow(now), askedAt: kioskAskedAt, restartAt: kioskRestartAt },
  trackdayUrl: pairing.state.trackdayUrl,
  trackdayScreen: screenFeed.data,
  trackdayScreenError: screenFeed.lastError,
  trackdayScreenTry: screenFeed.lastTry,
  outbox: { ...outbox.status(), venue: outbox.venue(), base: outbox.base(), flyday: publicInstall(pairing.state) }
});
async function helloFlyday() {
  await pairing.hello(outbox.base(), outbox.venue(), (0, import_node_os2.hostname)(), VERSION);
  stateDirty = true;
  await outbox.flush();
  stateDirty = true;
}
void helloFlyday();
var lastHelloTry = Date.now();
setInterval(() => {
  if (Date.now() - lastHelloTry >= 10 * 6e4) {
    lastHelloTry = Date.now();
    void helloFlyday();
  }
}, 6e4);
async function refreshScreen(now = false) {
  if (pairing.state.status !== "approved" || !pairing.state.token) {
    screenFeed.lastError = pairing.state.status !== "approved" ? "this PC is not approved in the Flyday admin yet" : "no token from Flyday yet";
    return;
  }
  if (!now && !screenFeed.due()) return;
  if (await screenFeed.refresh(outbox.base(), pairing.state.token)) stateDirty = true;
  else console.log((/* @__PURE__ */ new Date()).toLocaleTimeString(), `Screen data from Flyday: ${screenFeed.lastError}`);
}
setTimeout(() => void refreshScreen(), 5e3);
setInterval(() => void refreshScreen(), 3e4);
setInterval(() => {
  void outbox.flush().then(() => {
    stateDirty = true;
  });
  void sendTrack();
}, 3e4);
var trackSend = new TrackSend((0, import_node_path10.resolve)(DATA_FILE, ".."));
async function queueTrack(saved2) {
  try {
    const tr = saved2 ? rebuild(saved2) : null;
    if (!tr) return;
    const doc = { seed: saved2.seed, opts: saved2.opts, edits: saved2.edits || {}, removed: saved2.removed || [], added: saved2.added || [], ladders: saved2.ladders || {}, order: saved2.order || {} };
    const body = {
      schema: 1,
      install: pairing.state.id,
      track: {
        id: stableId("track", pairing.state.id, saved2.seed, JSON.stringify(saved2.opts)),
        code: code(saved2.seed),
        name: code(saved2.seed),
        saved_at: saved2.savedAt || (/* @__PURE__ */ new Date()).toISOString(),
        pieces: tr.pieces.filter((p) => p.type !== "timing" && p.type !== "flag").length,
        lap_m: Math.round(tr.levels.full.facts.length * 10) / 10,
        pro: await webfpvPayload(tr, "full"),
        beginner: await webfpvPayload(tr, "easy"),
        trk: null,
        doc
      }
    };
    trackSend.queue(body);
    void sendTrack();
  } catch (e) {
    console.log((/* @__PURE__ */ new Date()).toLocaleTimeString(), `Today's track for Flyday: ${e?.message ?? e}`);
  }
}
var SENT_FILE = (0, import_node_path10.resolve)(DATA_FILE, "..", "track-sent.json");
function sentBy() {
  try {
    return JSON.parse((0, import_node_fs10.readFileSync)(SENT_FILE, "utf8")).version ?? null;
  } catch {
    return null;
  }
}
if (tracks.data.today && sentBy() !== VERSION && !trackSend.pending) void queueTrack(tracks.data.today);
async function sendTrack() {
  if (pairing.state.status !== "approved") return;
  if (await trackSend.flush(outbox.base(), pairing.state.token)) {
    try {
      (0, import_node_fs10.writeFileSync)(SENT_FILE, JSON.stringify({ version: VERSION, at: (/* @__PURE__ */ new Date()).toISOString() }));
    } catch {
    }
    console.log((/* @__PURE__ */ new Date()).toLocaleTimeString(), "Today's track is on Flyday (sim.hobizone.org).");
  } else if (trackSend.pending && trackSend.lastError) console.log((/* @__PURE__ */ new Date()).toLocaleTimeString(), `Today's track to Flyday: ${trackSend.lastError}`);
}
engine.resume(saved.clock, Date.now());
for (const p of engine.pilots.values()) if (p.photo && !(0, import_node_fs10.existsSync)(knownFile(p.callsign))) rememberPhoto(p.id);
restorePhotos();
timerLink = new RotorHazardLink(engine, (m) => console.log((/* @__PURE__ */ new Date()).toLocaleTimeString(), m));
var webVersion = String(Date.now());
var reloadTimer = null;
try {
  if (WEB_FROM_DISK && !APP_DIR) (0, import_node_fs10.watch)(WEB, { recursive: true }, () => {
    if (reloadTimer) clearTimeout(reloadTimer);
    reloadTimer = setTimeout(() => {
      webVersion = String(Date.now());
      broadcast("reload", { v: webVersion });
    }, 3e3);
  });
} catch (err) {
  console.warn("Pages will not reload by themselves:", err.message);
}
setInterval(() => {
  engine.tick(Date.now());
  const d = /* @__PURE__ */ new Date();
  engine.nightTick(Date.now(), d.getHours() * 60 + d.getMinutes());
  engine.finishTick(Date.now());
  engine.lightTick(Date.now());
  engine.spectrumTick(Date.now());
  if (stateDirty) {
    stateDirty = false;
    broadcast("state", snapshot(Date.now()));
  }
}, 50);
setInterval(() => broadcast("ping", { t: Date.now(), v: webVersion }), 5e3);
var PAGES = {
  "/": "index.html",
  "/console": "console.html",
  "/kiosk": "kiosk.html",
  "/screen": "screen.html",
  "/mobile": "mobile.html",
  "/me": "me.html",
  "/track": "track.html",
  "/sim": "sim.html",
  "/ar": "ar.html",
  "/trackview": "trackview.html"
};
var TYPES2 = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".sh": "text/plain; charset=utf-8"
};
async function readBody(req, limit = 1e5) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > limit) throw new EngineError("Request too large.");
  }
  const body = raw ? JSON.parse(raw) : {};
  if (body === null || typeof body !== "object" || Array.isArray(body)) throw new EngineError("Bad request.");
  return body;
}
function json(res, status, body) {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
}
var API2 = {
  "/api/track/save": (b) => {
    const d = tracks.save(b);
    void queueTrack(d.today);
    return d;
  },
  "/api/track/pin": (b) => tracks.setPin(b),
  "/api/track/kit": (b) => tracks.setKit(b),
  "/api/action": (b) => engine.action(String(b.type), Date.now()),
  "/api/join": (b) => {
    const pilot = engine.join(b.name, Number(b.heat), Number(b.slot));
    rememberChannel(pilot.id);
    return pilot;
  },
  "/api/walkin": (b) => {
    const k = known[knownKey(String(b.name ?? ""))];
    const r = engine.walkIn(b.name, k?.channel, b.club === void 0 ? !!k?.club : !!b.club);
    rememberChannel(r.pilot.id);
    if (b.card !== void 0) {
      cards[cardId(b.card)] = r.pilot.callsign;
      saveCards();
      engine.noteCardTap(r.pilot.callsign, "in", Date.now());
    }
    return { ...r, channel: engine.channelOf(r.heat, r.slot) };
  },
  // The big screen, opened on the RD PC's second monitor from the console (its QR code).
  "/api/open-screen": () => {
    if (process.platform !== "win32") throw new EngineError("The big screen opens by itself only on the Windows RD PC. Open /screen in a browser there.");
    return openBigScreen(PORT);
  },
  // The kiosk's card reader: a known card signs its pilot in, or out when they're signed in.
  "/api/card": (b) => {
    const id = cardId(b.card);
    const name = cards[id];
    if (!name) return { action: "new" };
    const here = engine.pilotNamed(name);
    if (here) rememberPhoto(here.id);
    const k = known[knownKey(name)];
    const r = engine.cardTap(name, Date.now(), k?.channel, !!k?.club);
    if (r.action === "out") {
      if (here && !engine.pilots.has(here.id)) try {
        (0, import_promises2.unlink)(photoFile(here.id)).catch(() => {
        });
      } catch {
      }
      return r;
    }
    rememberChannel(r.pilot.id);
    return { ...r, channel: engine.channelOf(r.heat, r.slot) };
  },
  // "Not you?" after a card tap: the card belongs to nobody again, and whoever it just signed in goes.
  "/api/card/forget": (b) => {
    const id = cardId(b.card);
    const name = cards[id];
    delete cards[id];
    saveCards();
    const p = name && b.pilotId ? engine.pilots.get(String(b.pilotId)) : void 0;
    if (p && p.callsign.toLowerCase() === name.toLowerCase()) sendHome(p.id);
    return { action: "new" };
  },
  "/api/still-flying": () => engine.stillFlying(Date.now()),
  "/api/leave": (b) => sendHome(String(b.pilotId)),
  "/api/slot": (b) => engine.setSlot(Number(b.heat), Number(b.slot), b.pilotId ?? null),
  "/api/pilot/add": (b) => engine.addPilot(b.callsign),
  "/api/pilot/update": (b) => {
    engine.updatePilot(String(b.id), b);
    rememberPhoto(String(b.id));
  },
  "/api/pilot/delete": (b) => {
    rememberPhoto(String(b.id));
    engine.deletePilot(String(b.id));
    try {
      (0, import_promises2.unlink)(photoFile(String(b.id))).catch(() => {
      });
    } catch {
    }
  },
  "/api/config": (b) => engine.setConfig(b),
  "/api/compact": () => engine.compact(),
  // Kiosk webcam: the room's brightness (0–255). Answers whether the kiosk should keep reading it.
  // The RD PC's console reading the spectrum analyser: a sweep, or why there isn't one.
  "/api/spectrum": (b) => {
    if (typeof b.problem === "string") engine.spectrumProblem(b.problem, Date.now());
    else engine.spectrumReading(b.f0, b.db, Date.now());
    return { enabled: engine.config.spectrum.enabled, gain: engine.config.spectrum.gain };
  },
  "/api/light": (b) => {
    const now = Date.now();
    if (typeof b.problem === "string") {
      engine.lightProblem(b.problem, now);
      logLight({ t: now, p: String(b.problem).slice(0, 160) });
    } else {
      engine.lightReading(Number(b.level), now, b.exposure);
      logLight({ t: now, l: engine.light.level, e: engine.light.exposure === "fixed" ? "f" : engine.light.exposure === "auto" ? "a" : void 0, s: engine.light.state, d: engine.config.lights.dark });
    }
    return { enabled: true };
  },
  "/api/club-quads": (b) => engine.setClubQuads(b.quads),
  // RD: the session's end time as "HH:MM" local time (the next time the clock shows it), or null.
  "/api/finish": (b) => {
    if (b.time == null || b.time === "") return engine.setFinish(null, Date.now());
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(b.time));
    if (!m || +m[1] > 23 || +m[2] > 59) throw new EngineError("End time looks like 20:30.");
    const at = /* @__PURE__ */ new Date();
    at.setHours(+m[1], +m[2], 0, 0);
    if (at.getTime() <= Date.now()) at.setDate(at.getDate() + 1);
    return engine.setFinish(at.getTime(), Date.now());
  },
  "/api/move": (b) => engine.movePilot(String(b.pilotId), Number(b.heat), Number(b.slot)),
  "/api/club-quad/assign": (b) => engine.assignClubQuad(String(b.pilotId), b.quad ?? null),
  "/api/arm-measured": (b) => engine.setArmMeasured(b.text, b.ms),
  "/api/pilots-per-heat": (b) => engine.setPilotsPerHeat(Number(b.count)),
  "/api/slot-channel": (b) => engine.setSlotChannel(Number(b.slot), String(b.channel)),
  "/api/heat-channel": (b) => engine.setHeatChannel(Number(b.heat), Number(b.slot), b.channel ? String(b.channel) : null),
  "/api/empty-heat": (b) => engine.emptyHeat(Number(b.heat)),
  "/api/distribute": (b) => engine.distribute(Array.isArray(b.pilotIds) ? b.pilotIds.map(String) : []),
  "/api/shared-quad/remove": (b) => engine.removeSharedQuad(b.quad),
  "/api/shared-quad": (b) => engine.placeSharedQuad(b.quad, Number(b.slot), Array.isArray(b.names) ? b.names : [])
};
async function handle(req, res) {
  const url = new URL(req.url ?? "/", "http://local");
  const path = url.pathname;
  if (path === "/api/events") {
    res.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-store",
      connection: "keep-alive"
    });
    req.socket.setKeepAlive(true, 1e4);
    req.socket.setNoDelay(true);
    res.write(`retry: 1000
event: ping
data: ${JSON.stringify({ t: Date.now(), v: webVersion })}

`);
    res.write(`event: state
data: ${JSON.stringify(snapshot(Date.now()))}

`);
    clients.add(res);
    const drop = () => clients.delete(res);
    req.on("close", drop);
    res.on("close", drop);
    res.on("error", drop);
    return;
  }
  if (path === "/api/state" && req.method === "GET") return json(res, 200, snapshot(Date.now()));
  if (path === "/api/remember-me" && req.method === "POST") {
    const name = String((await readBody(req)).name ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
    res.setHeader("set-cookie", `tgiflyday_last=${encodeURIComponent(name)}; Path=/; Max-Age=${name ? 400 * 86400 : 0}; SameSite=Lax`);
    return json(res, 200, { ok: true, result: null });
  }
  if (path === "/api/times" && req.method === "GET") return json(res, 200, { ...engine.timesReport(), track: trackRecords.report(todayTag()?.code) });
  if (path === "/api/laps" && req.method === "GET") {
    const name = url.searchParams.get("name") ?? "";
    return json(res, 200, { ...engine.lapReport(name), track: trackRecords.report(todayTag()?.code, name) });
  }
  if (path === "/api/known" && req.method === "GET") {
    const name = url.searchParams.get("name") ?? "";
    return json(res, 200, known[knownKey(name)] ?? {});
  }
  if (path === "/api/kiosk-screen" && req.method === "GET") {
    kioskAskedAt = Date.now();
    const k = kioskNow(kioskAskedAt);
    const restartNow = kioskRestartAt !== null && kioskAskedAt - kioskRestartAt < 5 * 6e4;
    if (kioskRestartAt !== null) {
      kioskRestartAt = null;
      stateDirty = true;
    }
    res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
    return res.end(`${restartNow ? "restart" : k.awake ? "on" : "dark"}
`);
  }
  if ((path === "/api/light-log" || path === "/api/light-log.csv") && req.method === "GET") {
    const days = Math.min(31, Math.max(1, Number(url.searchParams.get("days")) || 1));
    const rows = readLightLog(Date.now() - days * 864e5);
    if (path.endsWith(".csv")) {
      const iso2 = (t) => {
        const d = new Date(t);
        const p = (n) => String(n).padStart(2, "0");
        return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
      };
      const csv = [
        "time,brightness,exposure,lights,dark_line,problem",
        ...rows.map((r) => [iso2(r.t), r.l ?? "", r.e === "f" ? "fixed" : r.e === "a" ? "auto" : "", r.s ?? "", r.d ?? "", r.p ? `"${String(r.p).replace(/"/g, '""')}"` : ""].join(","))
      ].join("\r\n");
      res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="tgiflyday-light-${days}d.csv"`, "cache-control": "no-store" });
      return res.end(csv);
    }
    return json(res, 200, { rows, dark: engine.config.lights.dark });
  }
  if (path === "/api/track" && req.method === "GET") return json(res, 200, { ...tracks.view(), wallNames: wallNames.now(Date.now(), screenFeed.data?.thanks?.names.map((n) => n.name)) });
  if (path === "/api/kiosk/restart" && req.method === "POST") {
    kioskRestartAt = Date.now();
    stateDirty = true;
    return json(res, 200, { ok: true });
  }
  if (path === "/kiosk.sh" && req.method === "GET") {
    let text2 = "";
    try {
      text2 = (await webFile((0, import_node_path10.join)(WEB, "kiosk.sh"))).toString("utf8");
    } catch {
      try {
        text2 = await (0, import_promises2.readFile)((0, import_node_path10.join)(ROOT, "kiosk.sh"), "utf8");
      } catch {
      }
    }
    if (!text2) return json(res, 404, { error: "kiosk.sh is not in this version" });
    const q = url.searchParams;
    const host = (req.headers.host ?? "").replace(/:\d+$/, "");
    const rdpc = /^[\w.-]{1,100}$/.test(q.get("rdpc") ?? "") ? q.get("rdpc") : /^[\w.-]{1,100}$/.test(host) ? host : "";
    const port = /^\d{2,5}$/.test(q.get("port") ?? "") ? q.get("port") : String(PORT);
    const page = q.get("page") === "screen" ? "screen" : "kiosk";
    if (rdpc) text2 = text2.replace(/^RDPC=.*$/m, `RDPC=${rdpc}`);
    text2 = text2.replace(/^PORT=.*$/m, `PORT=${port}`).replace(/^PAGE=.*$/m, `PAGE=${page}`);
    res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
    return res.end(text2);
  }
  if (path === "/api/info" && req.method === "GET") return json(res, 200, { hostname: (0, import_node_os2.hostname)(), port: PORT, addresses: lanAddresses(), version: VERSION, firewall: firewallNow() });
  if (path === "/api/firewall/allow" && req.method === "POST") {
    const { accepted, error } = await firewallAllow(PORT);
    firewall = await firewallStatus(PORT);
    return json(res, 200, { ok: true, result: { accepted, error, firewall: firewallNow() } });
  }
  if (path === "/api/update/progress" && req.method === "GET") return json(res, 200, { ...updateProgress, version: VERSION });
  if (path === "/api/update" && req.method === "POST") {
    if (!IN_EXE && process.env.TGIFLYDAY_FAKE_UPDATE) return fakeUpdate(res);
    return json(res, 200, { ok: true, result: await updateNow() });
  }
  if (path === "/api/pilot/photo" && req.method === "POST") {
    try {
      const b = await readBody(req, 4e6);
      const id = String(b.id);
      const file2 = photoFile(id);
      if (!engine.pilots.has(id)) throw new EngineError("No such pilot.");
      if (b.data == null) {
        await (0, import_promises2.unlink)(file2).catch(() => {
        });
        try {
          (0, import_node_fs10.unlinkSync)(knownFile(engine.pilots.get(id).callsign));
        } catch {
        }
        engine.setPilotPhoto(id, null);
      } else {
        const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(b.data));
        if (!m) throw new EngineError("The photo must be a JPEG.");
        const bytes = Buffer.from(m[1], "base64");
        if (bytes.length > 25e5) throw new EngineError("That photo is too big.");
        await (0, import_promises2.mkdir)(PHOTOS, { recursive: true });
        const tmp = `${file2}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
        await (0, import_promises2.writeFile)(tmp, bytes);
        await (0, import_promises2.rename)(tmp, file2);
        engine.setPilotPhoto(id, Date.now().toString(36));
        rememberPhoto(id);
      }
      return json(res, 200, { ok: true, result: null });
    } catch (err) {
      const known2 = err instanceof EngineError || err instanceof SyntaxError;
      if (!known2) console.error(err);
      return json(res, known2 ? 400 : 500, { error: known2 ? err.message : "Could not save the photo." });
    }
  }
  const photo = /^\/photos\/([A-Za-z0-9_-]{1,40})\.jpg$/.exec(path);
  if (photo && req.method === "GET") {
    try {
      const body = await (0, import_promises2.readFile)(photoFile(photo[1]));
      res.writeHead(200, { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" });
      return res.end(body);
    } catch {
      return json(res, 404, { error: "Not found." });
    }
  }
  if (path === "/api/outbox/send" && req.method === "POST") {
    lastHelloTry = Date.now();
    await pairing.hello(outbox.base(), outbox.venue(), (0, import_node_os2.hostname)(), VERSION);
    const st = { ...await outbox.flush(true), flyday: publicInstall(pairing.state) };
    await refreshScreen(true);
    stateDirty = true;
    return json(res, 200, { ok: true, result: st });
  }
  if (path in API2) {
    if (req.method !== "POST") return json(res, 405, { error: "Use POST." });
    try {
      const result = API2[path](await readBody(req));
      if (path !== "/api/light" && path !== "/api/spectrum" && path !== "/api/arm-measured") engine.noteActivity(Date.now());
      restorePhotos();
      engine.tick(Date.now());
      return json(res, 200, { ok: true, result: result ?? null });
    } catch (err) {
      const known2 = err instanceof EngineError || err instanceof SyntaxError;
      if (!known2) console.error(err);
      return json(res, known2 ? 400 : 500, { error: known2 ? err.message : "Something went wrong on the server." });
    }
  }
  const file = PAGES[path] ?? (0, import_node_path10.normalize)(path).replace(/^([/\\])+/, "");
  const full = (0, import_node_path10.join)(WEB, file);
  if (!full.startsWith(WEB)) return json(res, 404, { error: "Not found." });
  try {
    const body = await webFile(full);
    res.writeHead(200, { "content-type": TYPES2[(0, import_node_path10.extname)(full)] ?? "application/octet-stream", "cache-control": "no-cache" });
    res.end(body);
  } catch {
    json(res, 404, { error: "Not found." });
  }
}
var server = (0, import_node_http.createServer)((req, res) => {
  const from = (req.socket.remoteAddress ?? "").replace(/^::ffff:/, "");
  if (from && from !== "127.0.0.1" && from !== "::1" && !ownAddresses().has(from)) reachedFromOutside = Date.now();
  handle(req, res).catch((err) => {
    console.error(err);
    if (!res.headersSent) json(res, 500, { error: "Something went wrong on the server." });
  });
});
function lanAddresses() {
  const VIRTUAL = /vEthernet|WSL|Hyper-?V|Default Switch|VirtualBox|VMware|vmnet|vbox|docker|br-|veth|Loopback|Bluetooth|Tailscale|ZeroTier|Npcap|TAP|TUN|VPN|Hamachi|Radmin/i;
  const REAL = /Wi-?Fi|WLAN|Wireless|Ethernet|Local Area Connection|^eth|^en|^wl/i;
  const score2 = (name, a) => {
    let s = 0;
    if (VIRTUAL.test(name)) s -= 100;
    if (REAL.test(name)) s += 10;
    if (a.startsWith("169.254.")) s -= 200;
    if (a.startsWith("192.168.56.")) s -= 50;
    if (a.startsWith("192.168.")) s += 3;
    else if (a.startsWith("10.")) s += 2;
    else if (/^172\.(1[6-9]|2\d|3[01])\./.test(a)) s += 1;
    return s;
  };
  return Object.entries((0, import_node_os2.networkInterfaces)()).flatMap(([name, list]) => (list ?? []).filter((i) => i.family === "IPv4" && !i.internal).map((i) => ({ a: i.address, s: score2(name, i.address) }))).sort((x, y) => y.s - x.s).map((x) => x.a);
}
var AFTER_UPDATE = process.argv.includes("--after-update");
if (AFTER_UPDATE) kioskRestartAt = Date.now();
var OPEN_WINDOWS = process.platform === "win32" && (IN_EXE || process.argv.includes("--open")) && !AFTER_UPDATE;
var updating = false;
var updateProgress = { stage: "idle", done: 0, total: 0 };
async function updateNow() {
  if (!IN_EXE) return { status: "dev", version: VERSION };
  if (updating) return { status: "busy", version: VERSION };
  updating = true;
  updateProgress = { stage: "check", done: 0, total: 0 };
  try {
    const { release, commit } = await latest();
    if (!(release.version > VERSION)) {
      updating = false;
      updateProgress = { stage: "idle", done: 0, total: 0 };
      return { status: "current", version: VERSION };
    }
    console.log(`
Updating tgiFlyDay ${VERSION} -> ${release.version} ...`);
    updateProgress = { stage: "download", done: 0, total: release.files.length, to: release.version };
    await install(ROOT, release, commit, (done, total) => {
      updateProgress = { stage: "download", done, total, to: release.version };
    });
    updateProgress = { stage: "restart", done: release.files.length, total: release.files.length, to: release.version };
    setTimeout(restartIntoUpdate, 400);
    return { status: "updated", version: release.version };
  } catch (err) {
    updating = false;
    updateProgress = { stage: "idle", done: 0, total: 0 };
    console.log(`Update check failed (carrying on with ${VERSION}): ${why(err)}`);
    return { status: "offline", version: VERSION, error: why(err) };
  }
}
var lastNightlyUpdate = "";
setInterval(() => {
  if (!IN_EXE || updating || engine.clock.phase !== "stopped") return;
  const d = /* @__PURE__ */ new Date();
  const night = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  if (pairing.state.updateRequested) {
    pairing.state.updateRequested = false;
    console.log("Flyday asked for an update.");
    void updateNow();
  } else if (d.getHours() >= 3 && d.getHours() < 5 && lastNightlyUpdate !== night) {
    lastNightlyUpdate = night;
    void updateNow();
  }
}, 6e4);
async function fakeUpdate(res) {
  const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
  updateProgress = { stage: "check", done: 0, total: 0 };
  await pause(1200);
  const total = 31;
  for (let i = 0; i <= total; i++) {
    updateProgress = { stage: "download", done: i, total, to: "test" };
    await pause(120);
  }
  updateProgress = { stage: "restart", done: total, total, to: "test" };
  json(res, 200, { ok: true, result: { status: "updated", version: "test" } });
  setTimeout(() => {
    updateProgress = { stage: "idle", done: 0, total: 0 };
  }, 1e3);
}
var firewall = null;
var reachedFromOutside = 0;
var firewallNow = () => reachedFromOutside && firewall && !firewall.ok ? { ok: true, network: firewall.network, reason: "other devices reach this PC" } : firewall;
var ownCache = { at: 0, set: /* @__PURE__ */ new Set() };
function ownAddresses() {
  if (Date.now() - ownCache.at > 6e4) {
    const set = /* @__PURE__ */ new Set();
    for (const list of Object.values((0, import_node_os2.networkInterfaces)())) for (const a of list ?? []) set.add(a.address);
    ownCache = { at: Date.now(), set };
  }
  return ownCache.set;
}
function restartIntoUpdate() {
  store.now();
  relaunch(["--after-update"]);
  server.close();
  setTimeout(() => process.exit(0), 300);
}
var listenTries = 0;
if (IN_EXE) process.title = "tgiFlyDay server: keep this window open (minimised is fine)";
server.on("error", (err) => {
  if (err?.code !== "EADDRINUSE") throw err;
  if (AFTER_UPDATE && listenTries++ < 40) {
    setTimeout(() => server.listen(PORT, "0.0.0.0"), 500);
    return;
  }
  console.log(`
tgiFlyDay is already running on this PC (port ${PORT} is in use).`);
  if (OPEN_WINDOWS) {
    console.log("Opening its windows...");
    closeOldWindows();
    openRdWindows(PORT);
  }
  setTimeout(() => process.exit(0), 4e3);
});
server.listen(PORT, "0.0.0.0", () => {
  if (OPEN_WINDOWS) {
    closeOldWindows();
    openRdWindows(PORT);
  }
  if (process.platform === "win32" && (OPEN_WINDOWS || AFTER_UPDATE)) tameConsole();
  keepAwake();
  firewallStatus(PORT).then((f) => {
    firewall = f;
    if (f && !f.ok) console.log(`
  Phones and the kiosk can't reach this PC: ${f.reason} (${f.network} network).
  Fix it in the RD console: "Let them in".`);
  });
  if (IN_EXE) setTimeout(() => tidy(ROOT, [VERSION]), 1e4);
  const lan = lanAddresses();
  console.log(`
tgiFlyDay ${VERSION} is running.${AFTER_UPDATE ? " (just updated)" : ""}
`);
  console.log(`  RD console      http://localhost:${PORT}/console`);
  console.log(`  Spectator view  http://localhost:${PORT}/screen`);
  console.log(`  Pilot kiosk     http://localhost:${PORT}/kiosk`);
  console.log(`  RD phone        http://localhost:${PORT}/mobile`);
  console.log(`
  Kiosk on another PC: http://${(0, import_node_os2.hostname)()}:${PORT}/kiosk`);
  for (const ip of lan) console.log(`                   or http://${ip}:${PORT}/kiosk`);
  console.log(`
  Data file: ${DATA_FILE}
  Press Ctrl+C to stop.
`);
});
server.requestTimeout = 0;
server.headersTimeout = 0;
server.timeout = 0;
process.on("uncaughtException", (err) => console.error((/* @__PURE__ */ new Date()).toLocaleTimeString(), "Unexpected error (still running):", err));
process.on("unhandledRejection", (err) => console.error((/* @__PURE__ */ new Date()).toLocaleTimeString(), "Unexpected error (still running):", err));
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    store.now();
    process.exit(0);
  });
}
