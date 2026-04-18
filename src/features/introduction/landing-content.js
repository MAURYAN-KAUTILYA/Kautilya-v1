import rawLandingContent from "./landing-content.json";
const mockupAssetMap = {
    "mockup:hero-primary": {
        variant: "primary",
        badge: "Hero Surface",
        title: "Adaptive Build Console",
        subtitle: "Prompt, preview, and ship from one cinematic flow.",
        metric: "Launch",
        accentStart: "#F97316",
        accentEnd: "#FACC15",
    },
    "mockup:hero-secondary": {
        variant: "secondary",
        badge: "Scene Layer",
        title: "Cinematic Intro",
        subtitle: "Shader-backed reveal and launch framing.",
        metric: "Flow",
        accentStart: "#F97316",
        accentEnd: "#FB7185",
    },
    "mockup:models-primary": {
        variant: "primary",
        badge: "Model Routing",
        title: "812+ Orchestration",
        subtitle: "Tribunal checks, model lanes, and aligned outputs.",
        metric: "Safety",
        accentStart: "#22C55E",
        accentEnd: "#38BDF8",
    },
    "mockup:models-secondary": {
        variant: "secondary",
        badge: "Tribunal Pass",
        title: "Audit Matrix",
        subtitle: "Red-team signals, badges, and release review.",
        metric: "Trust",
        accentStart: "#22C55E",
        accentEnd: "#2DD4BF",
    },
    "mockup:ide-primary": {
        variant: "primary",
        badge: "IDE View",
        title: "Web-Native Builder",
        subtitle: "Editor, terminal, and live preview moving together.",
        metric: "Runtime",
        accentStart: "#38BDF8",
        accentEnd: "#818CF8",
    },
    "mockup:ide-secondary": {
        variant: "secondary",
        badge: "CLI Layer",
        title: "Command Grid",
        subtitle: "Scaffold, test, and deploy without friction.",
        metric: "Speed",
        accentStart: "#38BDF8",
        accentEnd: "#22D3EE",
    },
    "mockup:docs-primary": {
        variant: "primary",
        badge: "Docs Space",
        title: "Human-First Drafting",
        subtitle: "Raw ideas preserved while polish stays light-touch.",
        metric: "Draft",
        accentStart: "#F59E0B",
        accentEnd: "#FB7185",
    },
    "mockup:docs-secondary": {
        variant: "secondary",
        badge: "Editing Pass",
        title: "Clarity Assist",
        subtitle: "Grammar, punctuation, and export-ready structure.",
        metric: "Polish",
        accentStart: "#F59E0B",
        accentEnd: "#F97316",
    },
    "mockup:community-primary": {
        variant: "primary",
        badge: "Community Hub",
        title: "Shared AI Gallery",
        subtitle: "Projects, kits, and collaborators in one social layer.",
        metric: "Reputation",
        accentStart: "#A855F7",
        accentEnd: "#3B82F6",
    },
    "mockup:community-secondary": {
        variant: "secondary",
        badge: "Signal Feed",
        title: "Mentor Network",
        subtitle: "Showcases, reuse paths, and co-build channels.",
        metric: "Reach",
        accentStart: "#A855F7",
        accentEnd: "#22D3EE",
    },
    "mockup:wallet-primary": {
        variant: "primary",
        badge: "Wallet Vault",
        title: "Key Access Center",
        subtitle: "Secrets, rotation, and audit trails with calmer control.",
        metric: "2FA",
        accentStart: "#14B8A6",
        accentEnd: "#22C55E",
    },
    "mockup:wallet-secondary": {
        variant: "secondary",
        badge: "Security Layer",
        title: "Audit Timeline",
        subtitle: "Encrypted storage, roles, and safe copy flow.",
        metric: "Shield",
        accentStart: "#14B8A6",
        accentEnd: "#38BDF8",
    },
};
function escapeXml(value) {
    return value
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}
function svgToDataUri(svg) {
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg.trim())}`;
}
function buildPrimaryMockupSvg(config) {
    const badge = escapeXml(config.badge);
    const title = escapeXml(config.title);
    const subtitle = escapeXml(config.subtitle);
    const metric = escapeXml(config.metric);
    return svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1600" fill="none">
      <defs>
        <linearGradient id="bg" x1="120" y1="60" x2="1120" y2="1540" gradientUnits="userSpaceOnUse">
          <stop stop-color="#0D1420"/>
          <stop offset="1" stop-color="#080B11"/>
        </linearGradient>
        <linearGradient id="accent" x1="160" y1="0" x2="1040" y2="1600" gradientUnits="userSpaceOnUse">
          <stop stop-color="${config.accentStart}"/>
          <stop offset="1" stop-color="${config.accentEnd}"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="1600" rx="56" fill="#060A10"/>
      <rect x="36" y="36" width="1128" height="1528" rx="44" fill="url(#bg)" stroke="#FFFFFF" stroke-opacity="0.08"/>
      <circle cx="108" cy="108" r="10" fill="#FFFFFF" fill-opacity="0.35"/>
      <circle cx="142" cy="108" r="10" fill="#FFFFFF" fill-opacity="0.18"/>
      <circle cx="176" cy="108" r="10" fill="#FFFFFF" fill-opacity="0.1"/>
      <rect x="88" y="156" width="258" height="44" rx="22" fill="#FFFFFF" fill-opacity="0.08"/>
      <text x="118" y="184" fill="#FFFFFF" fill-opacity="0.72" font-family="Inter, Arial, sans-serif" font-size="22" letter-spacing="3">${badge}</text>
      <rect x="88" y="238" width="1024" height="228" rx="34" fill="#FFFFFF" fill-opacity="0.04" stroke="#FFFFFF" stroke-opacity="0.07"/>
      <rect x="122" y="276" width="296" height="16" rx="8" fill="url(#accent)" fill-opacity="0.88"/>
      <text x="122" y="350" fill="#F8FAFC" font-family="Inter, Arial, sans-serif" font-size="54" font-weight="700">${title}</text>
      <text x="122" y="402" fill="#D5DDE7" fill-opacity="0.74" font-family="Inter, Arial, sans-serif" font-size="28">${subtitle}</text>
      <rect x="870" y="284" width="180" height="126" rx="28" fill="#0F1724" stroke="#FFFFFF" stroke-opacity="0.08"/>
      <text x="904" y="330" fill="#FFFFFF" fill-opacity="0.48" font-family="Inter, Arial, sans-serif" font-size="20">${metric}</text>
      <text x="904" y="388" fill="#F8FAFC" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="700">LIVE</text>
      <rect x="88" y="514" width="292" height="142" rx="28" fill="#FFFFFF" fill-opacity="0.03"/>
      <rect x="88" y="680" width="292" height="142" rx="28" fill="#FFFFFF" fill-opacity="0.03"/>
      <rect x="88" y="846" width="292" height="142" rx="28" fill="#FFFFFF" fill-opacity="0.03"/>
      <rect x="418" y="514" width="694" height="474" rx="34" fill="#0A111B" stroke="#FFFFFF" stroke-opacity="0.06"/>
      <polyline points="474,876 584,760 670,786 764,670 860,704 946,608 1044,640" fill="none" stroke="url(#accent)" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="474" y="592" width="118" height="212" rx="20" fill="#FFFFFF" fill-opacity="0.05"/>
      <rect x="618" y="540" width="118" height="264" rx="20" fill="#FFFFFF" fill-opacity="0.08"/>
      <rect x="762" y="470" width="118" height="334" rx="20" fill="url(#accent)" fill-opacity="0.42"/>
      <rect x="906" y="624" width="118" height="180" rx="20" fill="#FFFFFF" fill-opacity="0.06"/>
      <rect x="88" y="1032" width="1024" height="430" rx="34" fill="#081018" stroke="#FFFFFF" stroke-opacity="0.06"/>
      <rect x="126" y="1074" width="460" height="20" rx="10" fill="#FFFFFF" fill-opacity="0.08"/>
      <rect x="126" y="1116" width="332" height="16" rx="8" fill="#FFFFFF" fill-opacity="0.05"/>
      <rect x="126" y="1190" width="948" height="48" rx="24" fill="#FFFFFF" fill-opacity="0.03"/>
      <rect x="126" y="1270" width="948" height="48" rx="24" fill="#FFFFFF" fill-opacity="0.03"/>
      <rect x="126" y="1350" width="948" height="48" rx="24" fill="#FFFFFF" fill-opacity="0.03"/>
    </svg>
  `);
}
function buildSecondaryMockupSvg(config) {
    const badge = escapeXml(config.badge);
    const title = escapeXml(config.title);
    const subtitle = escapeXml(config.subtitle);
    const metric = escapeXml(config.metric);
    return svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200" fill="none">
      <defs>
        <linearGradient id="bg" x1="120" y1="40" x2="1080" y2="1160" gradientUnits="userSpaceOnUse">
          <stop stop-color="#0B111A"/>
          <stop offset="1" stop-color="#06090F"/>
        </linearGradient>
        <linearGradient id="accent" x1="150" y1="120" x2="1040" y2="1080" gradientUnits="userSpaceOnUse">
          <stop stop-color="${config.accentStart}"/>
          <stop offset="1" stop-color="${config.accentEnd}"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="1200" rx="56" fill="#06090F"/>
      <rect x="42" y="42" width="1116" height="1116" rx="44" fill="url(#bg)" stroke="#FFFFFF" stroke-opacity="0.08"/>
      <rect x="90" y="118" width="226" height="42" rx="21" fill="#FFFFFF" fill-opacity="0.07"/>
      <text x="120" y="145" fill="#FFFFFF" fill-opacity="0.68" font-family="Inter, Arial, sans-serif" font-size="20" letter-spacing="3">${badge}</text>
      <rect x="90" y="210" width="1020" height="280" rx="34" fill="#0B131D" stroke="#FFFFFF" stroke-opacity="0.06"/>
      <rect x="126" y="248" width="300" height="14" rx="7" fill="url(#accent)" fill-opacity="0.88"/>
      <text x="126" y="324" fill="#F8FAFC" font-family="Inter, Arial, sans-serif" font-size="52" font-weight="700">${title}</text>
      <text x="126" y="378" fill="#D7DFE8" fill-opacity="0.72" font-family="Inter, Arial, sans-serif" font-size="28">${subtitle}</text>
      <rect x="870" y="246" width="192" height="170" rx="28" fill="#FFFFFF" fill-opacity="0.04"/>
      <rect x="904" y="286" width="124" height="12" rx="6" fill="#FFFFFF" fill-opacity="0.12"/>
      <text x="904" y="348" fill="#FFFFFF" fill-opacity="0.48" font-family="Inter, Arial, sans-serif" font-size="22">${metric}</text>
      <text x="904" y="392" fill="#F8FAFC" font-family="Inter, Arial, sans-serif" font-size="38" font-weight="700">READY</text>
      <rect x="90" y="536" width="476" height="574" rx="34" fill="#0A1018" stroke="#FFFFFF" stroke-opacity="0.06"/>
      <rect x="634" y="536" width="476" height="574" rx="34" fill="#0A1018" stroke="#FFFFFF" stroke-opacity="0.06"/>
      <rect x="126" y="576" width="404" height="64" rx="22" fill="#FFFFFF" fill-opacity="0.04"/>
      <rect x="126" y="676" width="404" height="64" rx="22" fill="#FFFFFF" fill-opacity="0.04"/>
      <rect x="126" y="776" width="404" height="64" rx="22" fill="url(#accent)" fill-opacity="0.36"/>
      <rect x="126" y="876" width="404" height="64" rx="22" fill="#FFFFFF" fill-opacity="0.04"/>
      <rect x="670" y="590" width="404" height="220" rx="28" fill="#FFFFFF" fill-opacity="0.03"/>
      <rect x="670" y="848" width="404" height="220" rx="28" fill="#FFFFFF" fill-opacity="0.03"/>
      <circle cx="746" cy="700" r="46" fill="url(#accent)" fill-opacity="0.52"/>
      <circle cx="998" cy="958" r="46" fill="#FFFFFF" fill-opacity="0.08"/>
      <rect x="722" y="650" width="300" height="18" rx="9" fill="#FFFFFF" fill-opacity="0.06"/>
      <rect x="722" y="690" width="240" height="14" rx="7" fill="#FFFFFF" fill-opacity="0.05"/>
      <rect x="722" y="908" width="272" height="18" rx="9" fill="#FFFFFF" fill-opacity="0.06"/>
      <rect x="722" y="948" width="220" height="14" rx="7" fill="#FFFFFF" fill-opacity="0.05"/>
    </svg>
  `);
}
function resolveMockupSource(source) {
    const config = mockupAssetMap[source];
    if (!config) {
        return source;
    }
    return config.variant === "primary" ? buildPrimaryMockupSvg(config) : buildSecondaryMockupSvg(config);
}
function resolveMediaPlaceholderContent(content) {
    return {
        ...content,
        primaryImageSrc: resolveMockupSource(content.primaryImageSrc),
        secondaryImageSrc: resolveMockupSource(content.secondaryImageSrc),
    };
}
function resolveLandingContent(content) {
    return {
        ...content,
        doc1: {
            ...content.doc1,
            mediaPlaceholder: resolveMediaPlaceholderContent(content.doc1.mediaPlaceholder),
        },
        doc2: {
            ...content.doc2,
            mediaPlaceholder: resolveMediaPlaceholderContent(content.doc2.mediaPlaceholder),
        },
        doc3: {
            ...content.doc3,
            mediaPlaceholder: resolveMediaPlaceholderContent(content.doc3.mediaPlaceholder),
        },
        doc4: {
            ...content.doc4,
            mediaPlaceholder: resolveMediaPlaceholderContent(content.doc4.mediaPlaceholder),
        },
        doc5: {
            ...content.doc5,
            mediaPlaceholder: resolveMediaPlaceholderContent(content.doc5.mediaPlaceholder),
        },
        doc6: {
            ...content.doc6,
            mediaPlaceholder: resolveMediaPlaceholderContent(content.doc6.mediaPlaceholder),
        },
    };
}
export const landingContent = resolveLandingContent(rawLandingContent);
export function getTribunalModalContent() {
    return landingContent.doc2.tribunal.modal;
}
export function getFeatureModalContent(key) {
    return landingContent.featureModals[key];
}
