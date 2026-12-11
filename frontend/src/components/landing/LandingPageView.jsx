import { assetUrl } from "../../api/axios.js";
import { DEFAULT_THEME } from "../../landing/config.js";
import { fontStack, isSafeHttpUrl, readableTextOn, shade } from "../../landing/theme.js";
import { formatDateTime } from "../../utils/format.js";

const BORDER = "rgba(127,127,127,0.28)";

const hasText = (value) => typeof value === "string" && value.trim() !== "";

const rowHasContent = (row) =>
  !!row && Object.entries(row).some(([key, value]) => key !== "id" && hasText(value));

const isBlank = (content) => {
  if (!content || typeof content !== "object") return true;
  return Object.values(content).every((value) => {
    if (Array.isArray(value)) return value.every((row) => !rowHasContent(row));
    return !hasText(value);
  });
};

const nonEmptyRows = (content) =>
  Array.isArray(content?.items) ? content.items.filter(rowHasContent) : [];

const groupBy = (rows, key) => {
  const groups = [];
  rows.forEach((row) => {
    const label = hasText(row[key]) ? row[key].trim() : "";
    let group = groups.find((g) => g.label === label);
    if (!group) {
      group = { label, rows: [] };
      groups.push(group);
    }
    group.rows.push(row);
  });
  return groups;
};

function Heading({ title, primary }) {
  return (
    <div className="mb-8">
      <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
      <div className="mt-3 h-1 w-14 rounded-full" style={{ backgroundColor: primary }} />
    </div>
  );
}

function AboutSection({ content }) {
  const image = assetUrl(content.imageUrl);
  return (
    <div className={image ? "grid gap-8 md:grid-cols-2 md:items-center" : ""}>
      {image && <img src={image} alt="" className="w-full rounded-2xl object-cover shadow-md" />}
      {hasText(content.text) && (
        <p className="whitespace-pre-line text-base leading-relaxed opacity-90">{content.text}</p>
      )}
    </div>
  );
}

function ScheduleSection({ content, primary }) {
  const groups = groupBy(nonEmptyRows(content), "day");
  return (
    <div className="space-y-8">
      {groups.map((group, groupIndex) => (
        <div key={`${group.label}-${groupIndex}`}>
          {group.label && (
            <h3 className="mb-3 text-lg font-semibold" style={{ color: primary }}>
              {group.label}
            </h3>
          )}
          <ol className="space-y-3">
            {group.rows.map((row, index) => (
              <li
                key={row.id || index}
                className="flex gap-4 rounded-xl border p-4"
                style={{ borderColor: BORDER }}
              >
                {hasText(row.time) && (
                  <div className="w-24 shrink-0 text-sm font-semibold" style={{ color: primary }}>
                    {row.time}
                  </div>
                )}
                <div className="min-w-0">
                  {hasText(row.title) && <p className="font-semibold">{row.title}</p>}
                  {hasText(row.description) && (
                    <p className="mt-1 text-sm opacity-80">{row.description}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

function SpeakersSection({ content, primary }) {
  const rows = nonEmptyRows(content);
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((row, index) => {
        const photo = assetUrl(row.photoUrl);
        return (
          <div
            key={row.id || index}
            className="rounded-2xl border p-5 text-center"
            style={{ borderColor: BORDER }}
          >
            {photo ? (
              <img src={photo} alt="" className="mx-auto h-24 w-24 rounded-full object-cover" />
            ) : (
              <div
                className="mx-auto flex h-24 w-24 items-center justify-center rounded-full text-3xl font-bold"
                style={{ backgroundColor: primary, color: readableTextOn(primary) }}
              >
                {(row.name || "?").trim().charAt(0).toUpperCase()}
              </div>
            )}
            {hasText(row.name) && <p className="mt-4 text-lg font-semibold">{row.name}</p>}
            {hasText(row.role) && (
              <p className="text-sm font-medium" style={{ color: primary }}>
                {row.role}
              </p>
            )}
            {hasText(row.bio) && <p className="mt-2 text-sm opacity-80">{row.bio}</p>}
          </div>
        );
      })}
    </div>
  );
}

function SponsorsSection({ content, primary }) {
  const groups = groupBy(nonEmptyRows(content), "tier");
  return (
    <div className="space-y-8">
      {groups.map((group, groupIndex) => (
        <div key={`${group.label}-${groupIndex}`}>
          {group.label && (
            <h3
              className="mb-3 text-sm font-semibold uppercase tracking-wide"
              style={{ color: primary }}
            >
              {group.label}
            </h3>
          )}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {group.rows.map((row, index) => {
              const logo = assetUrl(row.logoUrl);
              const body = (
                <>
                  {logo ? (
                    <img src={logo} alt={row.name || "Sponsor"} className="h-16 w-full object-contain" />
                  ) : (
                    <div className="flex h-16 items-center justify-center text-center font-semibold">
                      {row.name}
                    </div>
                  )}
                  {logo && hasText(row.name) && (
                    <p className="mt-2 text-center text-xs opacity-70">{row.name}</p>
                  )}
                </>
              );
              const className = "block rounded-xl border p-4";
              return isSafeHttpUrl(row.website) ? (
                <a
                  key={row.id || index}
                  href={row.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={className}
                  style={{ borderColor: BORDER }}
                >
                  {body}
                </a>
              ) : (
                <div key={row.id || index} className={className} style={{ borderColor: BORDER }}>
                  {body}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function VenueSection({ content, primary }) {
  return (
    <div className="rounded-2xl border p-6" style={{ borderColor: BORDER }}>
      {hasText(content.name) && <p className="text-xl font-semibold">{content.name}</p>}
      {hasText(content.address) && <p className="mt-1 opacity-80">{content.address}</p>}
      {hasText(content.notes) && (
        <p className="mt-3 whitespace-pre-line text-sm opacity-80">{content.notes}</p>
      )}
      {isSafeHttpUrl(content.mapUrl) && (
        <a
          href={content.mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block rounded-lg px-4 py-2 text-sm font-semibold"
          style={{ backgroundColor: primary, color: readableTextOn(primary) }}
        >
          View on map
        </a>
      )}
    </div>
  );
}

function FaqsSection({ content }) {
  const rows = nonEmptyRows(content);
  return (
    <div className="space-y-3">
      {rows.map((row, index) => (
        <details
          key={row.id || index}
          className="group rounded-xl border p-4"
          style={{ borderColor: BORDER }}
        >
          <summary className="cursor-pointer font-semibold">{row.question || "Question"}</summary>
          {hasText(row.answer) && (
            <p className="mt-2 whitespace-pre-line text-sm opacity-80">{row.answer}</p>
          )}
        </details>
      ))}
    </div>
  );
}

function ContactSection({ content, primary }) {
  const phoneDigits = (content.phone || "").replace(/[^0-9+]/g, "");
  const linkStyle = { color: primary };
  return (
    <div className="space-y-2 rounded-2xl border p-6" style={{ borderColor: BORDER }}>
      {hasText(content.email) && (
        <p>
          <span className="opacity-70">Email: </span>
          <a href={`mailto:${content.email}`} className="font-medium underline" style={linkStyle}>
            {content.email}
          </a>
        </p>
      )}
      {hasText(content.phone) && (
        <p>
          <span className="opacity-70">Phone: </span>
          <a href={`tel:${phoneDigits}`} className="font-medium underline" style={linkStyle}>
            {content.phone}
          </a>
        </p>
      )}
      {isSafeHttpUrl(content.website) && (
        <p>
          <span className="opacity-70">Website: </span>
          <a
            href={content.website}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline"
            style={linkStyle}
          >
            {content.website}
          </a>
        </p>
      )}
      {hasText(content.notes) && (
        <p className="whitespace-pre-line text-sm opacity-80">{content.notes}</p>
      )}
    </div>
  );
}

const RENDERERS = {
  ABOUT: AboutSection,
  SCHEDULE: ScheduleSection,
  SPEAKERS: SpeakersSection,
  SPONSORS: SponsorsSection,
  VENUE: VenueSection,
  FAQS: FaqsSection,
  CONTACT: ContactSection,
};

/**
 * Renders a landing page from { event, config }.
 * Used by the builder's live preview (mode="preview") and by the public page (mode="public").
 * registrationSlot: optional content (the registration form) rendered after the sections.
 */
export default function LandingPageView({
  event,
  config,
  mode = "public",
  onRegisterClick,
  registrationSlot = null,
}) {
  const theme = { ...DEFAULT_THEME, ...(config.theme || {}) };
  const primary = theme.primaryColor;
  const onPrimary = readableTextOn(primary);
  const banner = assetUrl(event.bannerUrl);
  const logo = assetUrl(event.logoUrl);

  const heroText = banner ? "#ffffff" : onPrimary;
  const heroButtonBg = banner ? "#ffffff" : onPrimary;
  const heroButtonText = banner ? "#0f172a" : primary;
  const ctaLabel = hasText(config.ctaLabel) ? config.ctaLabel : "Register now";

  const sections = (config.sections || []).filter((section) => {
    if (!section.enabled) return false;
    if (mode === "public" && isBlank(section.content)) return false;
    return true;
  });

  return (
    <div
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
        fontFamily: fontStack(theme.fontFamily),
      }}
    >
      <header className="relative isolate overflow-hidden" style={{ color: heroText }}>
        <div
          className="absolute inset-0 -z-20"
          style={{
            background: `linear-gradient(135deg, ${primary}, ${shade(primary, -40)})`,
          }}
        />
        {banner && (
          <>
            <img src={banner} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
            <div
              className="absolute inset-0 -z-10"
              style={{
                background: "linear-gradient(to top, rgba(0,0,0,0.78), rgba(0,0,0,0.35))",
              }}
            />
          </>
        )}

        <div className="mx-auto max-w-4xl px-6 py-16 sm:py-24">
          {logo && (
            <img
              src={logo}
              alt=""
              className="mb-6 h-16 w-16 rounded-xl border-2 border-white bg-white object-cover shadow"
            />
          )}
          <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl">{event.title}</h1>
          {hasText(config.tagline) && (
            <p className="mt-4 max-w-2xl text-lg opacity-90">{config.tagline}</p>
          )}
          <div className="mt-6 space-y-1 text-sm opacity-90 sm:text-base">
            <p>
              {formatDateTime(event.startDateTime)} &ndash; {formatDateTime(event.endDateTime)}
            </p>
            <p>{event.venue}</p>
          </div>
          <button
            type="button"
            onClick={onRegisterClick}
            className="mt-8 rounded-xl px-6 py-3 text-base font-semibold shadow-lg"
            style={{ backgroundColor: heroButtonBg, color: heroButtonText }}
          >
            {ctaLabel}
          </button>
        </div>
      </header>

      <main>
        {sections.map((section, index) => {
          const Renderer = RENDERERS[section.type];
          if (!Renderer) return null;
          const blank = isBlank(section.content);
          return (
            <section
              key={section.id}
              className="px-6 py-12"
              style={{ backgroundColor: index % 2 === 1 ? "rgba(127,127,127,0.07)" : "transparent" }}
            >
              <div className="mx-auto max-w-4xl">
                <Heading title={section.title || section.type} primary={primary} />
                {blank ? (
                  <p className="rounded-xl border border-dashed p-6 text-sm opacity-60" style={{ borderColor: BORDER }}>
                    Nothing added to this section yet.
                  </p>
                ) : (
                  <Renderer content={section.content} primary={primary} />
                )}
              </div>
            </section>
          );
        })}
      </main>

      {registrationSlot && (
        <section id="register" className="px-6 py-14">
          <div className="mx-auto max-w-2xl">{registrationSlot}</div>
        </section>
      )}

      <footer className="px-6 py-14 text-center" style={{ backgroundColor: primary, color: onPrimary }}>
        <p className="text-xl font-bold">Join us at {event.title}</p>
        <button
          type="button"
          onClick={onRegisterClick}
          className="mt-5 rounded-xl px-6 py-3 text-base font-semibold shadow"
          style={{ backgroundColor: onPrimary, color: primary }}
        >
          {ctaLabel}
        </button>
      </footer>
    </div>
  );
}