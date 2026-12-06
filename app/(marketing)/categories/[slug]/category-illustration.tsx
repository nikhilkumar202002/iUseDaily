import type { ToolCategory } from "@/app/config/tools";

export function CategoryIllustration({ category }: { category: ToolCategory }) {
  const art = {
    Data: <>
      <rect x="90" y="49" width="142" height="126" rx="14" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
      <rect x="105" y="65" width="112" height="20" rx="5" fill="var(--category-accent)" />
      <path d="M105 106h112m-112 22h112m-112 22h112m-77-56v67m38-67v67" stroke="var(--category-line)" strokeWidth="2" />
      <circle cx="222" cy="151" r="23" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
      <path d="m212 151 6 6 14-13" fill="none" stroke="var(--category-ink)" strokeWidth="3" strokeLinecap="round" />
    </>,
    Developer: <>
      <rect x="78" y="48" width="164" height="122" rx="14" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
      <path d="M78 74h164" stroke="var(--category-line)" strokeWidth="2" />
      <circle cx="93" cy="61" r="4" fill="var(--category-line)" /><circle cx="106" cy="61" r="4" fill="var(--category-line)" /><circle cx="119" cy="61" r="4" fill="var(--category-accent)" />
      <path d="m112 102-14 14 14 14m38-28 14 14-14 14m-14-34-10 42" fill="none" stroke="var(--category-accent)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M180 100h42m-42 14h30m-30 14h36m-42 22h48" stroke="var(--category-line)" strokeWidth="4" strokeLinecap="round" />
      <circle cx="232" cy="160" r="23" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
      <path d="M224 152h-3v16h3m16-16h3v16h-3" fill="none" stroke="var(--category-ink)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </>,
    Business: <>
      <rect x="85" y="73" width="149" height="97" rx="15" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
      <path d="M135 73V58a8 8 0 0 1 8-8h33a8 8 0 0 1 8 8v15M85 114h149" fill="none" stroke="var(--category-accent)" strokeWidth="3" />
      <rect x="144" y="104" width="31" height="22" rx="5" fill="var(--category-accent)" />
      <rect x="196" y="133" width="56" height="44" rx="7" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
      <path d="M208 145v20m6-20v20m6-20v20m8-20v20m5-20v20m7-20v20" stroke="var(--category-ink)" strokeWidth="2" />
    </>,
    PDF: (
      <>
        <rect x="132" y="52" width="104" height="126" rx="13" transform="rotate(12 184 115)" fill="var(--category-line)" />
        <rect x="95" y="53" width="101" height="130" rx="13" transform="rotate(-12 145 118)" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
        <path d="M132 39h49l31 30v98a12 12 0 0 1-12 12h-68a12 12 0 0 1-12-12V51a12 12 0 0 1 12-12Z" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
        <path d="M181 40v22a8 8 0 0 0 8 8h22" fill="none" stroke="var(--category-line)" strokeWidth="2" />
        <rect x="137" y="84" width="52" height="28" rx="7" fill="var(--category-accent)" />
        <text x="163" y="103" textAnchor="middle" fill="white" fontFamily="system-ui,sans-serif" fontSize="13" fontWeight="700" letterSpacing="1">PDF</text>
        <path d="M139 127h52m-52 12h42m-42 12h31" stroke="var(--category-line)" strokeWidth="4" strokeLinecap="round" />
        <circle cx="220" cy="146" r="24" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
        <path d="m211 146 6 6 12-12" fill="none" stroke="var(--category-ink)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    Image: (
      <>
        <rect x="100" y="47" width="141" height="124" rx="15" transform="rotate(9 170 109)" fill="var(--category-line)" />
        <rect x="85" y="44" width="150" height="130" rx="15" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
        <rect x="99" y="59" width="122" height="100" rx="9" fill="var(--category-tint)" />
        <circle cx="183" cy="85" r="11" fill="var(--category-line)" />
        <path d="m100 142 35-38a7 7 0 0 1 10 0l19 21 12-12a6 6 0 0 1 8 0l36 29v8a8 8 0 0 1-8 8H108a8 8 0 0 1-8-8Z" fill="var(--category-accent)" opacity=".7" />
        <path d="M111 89V72h17m63 0h17v17m0 40v17h-17m-63 0h-17v-17" stroke="var(--category-ink)" strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle cx="235" cy="150" r="22" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
        <path d="M227 143v15h15m-11-18v14h14" stroke="var(--category-ink)" strokeWidth="2" fill="none" strokeLinecap="round" />
      </>
    ),
    Text: (
      <>
        <rect x="126" y="49" width="111" height="120" rx="14" transform="rotate(10 181 109)" fill="var(--category-line)" />
        <rect x="91" y="42" width="139" height="133" rx="14" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
        <path d="M91 68h139" stroke="var(--category-line)" strokeWidth="2" />
        <circle cx="105" cy="55" r="2.7" fill="var(--category-accent)" /><circle cx="115" cy="55" r="2.7" fill="var(--category-line)" /><circle cx="125" cy="55" r="2.7" fill="var(--category-line)" />
        <rect x="111" y="83" width="42" height="19" rx="3" fill="var(--category-tint)" />
        <text x="114" y="99" fill="var(--category-ink)" fontFamily="system-ui,sans-serif" fontSize="23" fontWeight="700">Aa</text>
        <path d="M114 119h89m-89 13h68m-68 13h83" stroke="var(--category-line)" strokeWidth="4" strokeLinecap="round" />
        <circle cx="231" cy="150" r="23" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
        <path d="m224 154 2-6 9-9 5 5-9 9-7 2zm9-13 5 5" stroke="var(--category-ink)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    Calculators: (
      <>
        <rect x="147" y="57" width="100" height="106" rx="14" transform="rotate(11 197 110)" fill="var(--category-line)" />
        <rect x="100" y="35" width="110" height="151" rx="16" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
        <rect x="113" y="49" width="84" height="39" rx="8" fill="var(--category-tint)" stroke="var(--category-line)" />
        <text x="186" y="76" textAnchor="end" fill="var(--category-ink)" fontFamily="system-ui,sans-serif" fontSize="23" fontWeight="700">24.5</text>
        <path d="M123 105h7m22 0h7m22 0h7m-65 20h7m22 0h7m22 0h7m-65 20h7m22 0h7m22 0h7m-65 20h7m22 0h7" stroke="var(--category-line)" strokeWidth="9" strokeLinecap="round" />
        <path d="M181 165h7" stroke="var(--category-accent)" strokeWidth="9" strokeLinecap="round" />
        <circle cx="226" cy="140" r="24" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
        <path d="m219 147 14-14" stroke="var(--category-ink)" strokeWidth="2.5" strokeLinecap="round" /><circle cx="220" cy="134" r="2.7" fill="var(--category-ink)" /><circle cx="232" cy="146" r="2.7" fill="var(--category-ink)" />
      </>
    ),
    Other: (
      <>
        <rect x="133" y="56" width="122" height="103" rx="15" transform="rotate(12 194 108)" fill="var(--category-line)" />
        <rect x="83" y="44" width="146" height="132" rx="16" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
        <rect x="96" y="59" width="77" height="100" rx="9" fill="var(--category-tint)" />
        <path d="M108 86h17v17h-17zm35 0h17v17h-17zm-35 35h17v17h-17zm35 0h7v7h-7zm12 10h5v7h-5zm-25-21h8v7h-8z" fill="none" stroke="var(--category-ink)" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="183" y="62" width="32" height="45" rx="8" fill="var(--category-tint)" /><rect x="183" y="115" width="32" height="41" rx="8" fill="var(--category-tint)" />
        <path d="M194 84h11m-5-6v12m-6 45h12" stroke="var(--category-line)" strokeWidth="3" strokeLinecap="round" />
        <circle cx="231" cy="146" r="23" fill="var(--category-paper)" stroke="var(--category-line)" strokeWidth="2" />
        <circle cx="231" cy="146" r="10" stroke="var(--category-ink)" strokeWidth="2" fill="none" /><path d="M231 140v6l4 3" stroke="var(--category-ink)" strokeWidth="2" strokeLinecap="round" fill="none" />
      </>
    ),
  };

  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 320 218" className="mx-auto h-auto w-full max-w-80">
      <defs>
        <pattern id="category-art-dots" x="7" y="8" width="15" height="15" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.2" fill="var(--category-accent)" opacity=".25" />
        </pattern>
      </defs>
      <rect x="21" y="15" width="278" height="188" rx="28" fill="url(#category-art-dots)" />
      <ellipse cx="159" cy="111" rx="106" ry="83" fill="var(--category-tint)" stroke="var(--category-line)" strokeWidth="1.5" />
      <path d="M62 59v14m-7-7h14m197 75v12m-6-6h12" stroke="var(--category-ink)" opacity=".45" strokeWidth="2" strokeLinecap="round" />
      {art[category]}
    </svg>
  );
}
