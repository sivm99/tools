/** Names of query parameters: exact, or a prefix when it ends with *. */
type Rule = { names: string; why: string };

const EVERYWHERE: Rule[] = [
  { names: "utm_* utm", why: "Says which campaign brought you" },
  {
    names: "gclid gclsrc dclid gbraid wbraid gad_source gad_campaignid srsltid",
    why: "Google Ads click ID",
  },
  { names: "_ga _gl _gac", why: "Google Analytics visitor ID" },
  {
    names: "fbclid fb_action_ids fb_action_types fb_source",
    why: "Facebook click ID",
  },
  { names: "igshid igsh", why: "Says who shared it on Instagram" },
  { names: "mc_eid mc_cid", why: "Mailchimp: your email address as an ID" },
  { names: "msclkid", why: "Microsoft Ads click ID" },
  { names: "ttclid", why: "TikTok click ID" },
  { names: "twclid", why: "X (Twitter) click ID" },
  { names: "li_fat_id", why: "LinkedIn click ID" },
  { names: "yclid _openstat", why: "Yandex click ID" },
  { names: "epik", why: "Pinterest click ID" },
  { names: "sccid", why: "Snapchat click ID" },
  {
    names: "_hsenc _hsmi hsctatracking __hstc __hssc __hsfp",
    why: "HubSpot email tracking",
  },
  { names: "mkt_tok", why: "Marketo email tracking" },
  {
    names: "vero_id vero_conv oly_enc_id oly_anon_id ck_subscriber_id wickedid",
    why: "Newsletter tracking",
  },
  { names: "spm scm", why: "Shop click tracking" },
  {
    names: "xtor at_medium at_campaign cmpid s_cid icid",
    why: "Says which campaign brought you",
  },
  {
    names: "ref ref_ ref_src ref_url referrer referer",
    why: "Says where you came from",
  },
];

type Site = { host: RegExp; rules: Rule[] };

/** Short names mean different things elsewhere, so these only count on their own site. */
const SITES: Site[] = [
  {
    host: /(^|\.)amazon\.[a-z.]+$/,
    rules: [
      {
        names: "tag linkcode linkid ascsubtag camp creative creativeasin",
        why: "Pays someone for your purchase",
      },
      {
        names: "pd_rd_* pf_rd_* content-id",
        why: "Which Amazon suggestion you clicked",
      },
      {
        names: "qid sr keywords crid sprefix dib dib_tag s rnid",
        why: "Your search on Amazon",
      },
      {
        names: "_encoding ufe spla aref sp_csd",
        why: "Not needed to open the page",
      },
    ],
  },
  {
    host: /(^|\.)(youtube\.com|youtu\.be)$/,
    rules: [
      { names: "si", why: "Says who shared it" },
      {
        names:
          "pp feature ab_channel embeds_referring_euri embeds_referring_origin source_ve_path",
        why: "How you found the video",
      },
    ],
  },
  {
    host: /(^|\.)spotify\.(com|link)$/,
    rules: [{ names: "si nd context pi", why: "Says who shared it" }],
  },
  {
    host: /(^|\.)(x|twitter)\.com$/,
    rules: [{ names: "s t", why: "Says how it was shared" }],
  },
  {
    host: /(^|\.)instagram\.com$/,
    rules: [{ names: "utm hl", why: "Not needed to open the page" }],
  },
  {
    host: /(^|\.)facebook\.com$/,
    rules: [
      {
        names: "mibextid rdid share_url __cft__* __tn__ eav paipv",
        why: "Facebook share and click tracking",
      },
    ],
  },
  {
    host: /(^|\.)tiktok\.com$/,
    rules: [
      {
        names:
          "_t _r is_from_webapp sender_device is_copy_url share_* u_code sec_user_id",
        why: "Says who shared it",
      },
    ],
  },
  {
    host: /(^|\.)linkedin\.com$/,
    rules: [
      {
        names: "trk trackingid lipi rcm midtoken midsig trkemail refid",
        why: "LinkedIn click tracking",
      },
    ],
  },
  {
    host: /(^|\.)reddit\.com$/,
    rules: [{ names: "share_id rdt", why: "Says who shared it" }],
  },
  {
    host: /(^|\.)google\.[a-z.]+$/,
    rules: [
      {
        names:
          "ved ei sxsrf sca_esv sca_upv gs_lp gs_lcrp gs_lcp sclient sa usg oq aqs sourceid biw bih dpr uact rlz iflsig source",
        why: "About your browser and search session",
      },
      { names: "entry g_ep", why: "Google Maps session" },
    ],
  },
  {
    host: /(^|\.)flipkart\.com$/,
    rules: [
      {
        names: "affid affextparam1 affextparam2",
        why: "Pays someone for your purchase",
      },
      {
        names: "lid srno otracker otracker1 fm iid ppt ppn ssid qh _refid",
        why: "Your clicks on Flipkart",
      },
    ],
  },
  {
    host: /(^|\.)ebay\.[a-z.]+$/,
    rules: [
      {
        names: "_trkparms _trksid mkcid mkevt mkrid campid toolid customid",
        why: "eBay click tracking",
      },
    ],
  },
  {
    host: /(^|\.)medium\.com$/,
    rules: [{ names: "source sk", why: "Says where you came from" }],
  },
];

/** Here `ref` is a branch or a commit, not a tracker. */
const REF_MATTERS =
  /(^|\.)(github|gitlab|bitbucket)\.(com|org)$|(^|\.)githubusercontent\.com$/;

const matches = (rule: Rule, name: string) =>
  rule.names
    .split(" ")
    .some((known) =>
      known.endsWith("*")
        ? name.startsWith(known.slice(0, -1))
        : name === known,
    );

/** Why this parameter can go, or null when it may be needed. */
export function whyTracker(host: string, param: string): string | null {
  const name = param.toLowerCase();
  const own = SITES.filter((site) => site.host.test(host)).flatMap(
    (site) => site.rules,
  );
  const rule = [...own, ...EVERYWHERE].find((r) => matches(r, name));
  if (!rule || (name === "ref" && REF_MATTERS.test(host))) return null;
  return rule.why;
}

/** Pages that only pass you on, and the parameter with the real address. */
const REDIRECTORS: { host: RegExp; path: RegExp; params: string[] }[] = [
  {
    host: /(^|\.)google\.[a-z.]+$/,
    path: /^\/(url|imgres)$/,
    params: ["q", "url", "imgrefurl"],
  },
  { host: /^(l|lm)\.facebook\.com$/, path: /^\/l\.php$/, params: ["u"] },
  {
    host: /^l\.(instagram|messenger|threads)\.com$/,
    path: /^\//,
    params: ["u"],
  },
  { host: /(^|\.)youtube\.com$/, path: /^\/redirect$/, params: ["q"] },
  { host: /^out\.reddit\.com$/, path: /^\//, params: ["url"] },
  {
    host: /(^|\.)linkedin\.com$/,
    path: /^\/(redir\/redirect|safety\/go|authwall)/,
    params: ["url", "sessionRedirect"],
  },
  {
    host: /^steamcommunity\.com$/,
    path: /^\/linkfilter/,
    params: ["url", "u"],
  },
  { host: /(^|\.)duckduckgo\.com$/, path: /^\/l\/?$/, params: ["uddg"] },
  {
    host: /(^|\.)safelinks\.protection\.outlook\.com$/,
    path: /^\//,
    params: ["url"],
  },
  { host: /^slack-redir\.net$/, path: /^\/link/, params: ["url"] },
  { host: /^t\.umblr\.com$/, path: /^\/redirect/, params: ["z"] },
  { host: /(^|\.)vk\.com$/, path: /^\/away\.php$/, params: ["to"] },
  { host: /^medium\.com$/, path: /^\/r\/?$/, params: ["url"] },
];

/** The address inside a redirecting link, read from the link itself: nothing is opened. */
export function innerLink(url: URL): URL | null {
  const amp = /^\/amp\/s\/(.+)$/.exec(url.pathname);
  if (amp && /(^|\.)google\.[a-z.]+$/.test(url.hostname))
    return URL.parse(`https://${amp[1]}${url.search}`);
  const known = REDIRECTORS.find(
    ({ host, path }) => host.test(url.hostname) && path.test(url.pathname),
  );
  for (const name of known?.params ?? []) {
    const inner = URL.parse(url.searchParams.get(name) ?? "");
    if (inner && /^https?:$/.test(inner.protocol)) return inner;
  }
  return null;
}
