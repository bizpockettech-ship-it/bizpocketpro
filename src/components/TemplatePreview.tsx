import { cn } from "@/lib/utils";

type Variant = "classic" | "modern" | "minimal";
type DocType = "QUOTATION" | "INVOICE" | "RECEIPT";

const BRAND = "#16A34A";

export function TemplatePreview({ variant, docType, className }: { variant: Variant; docType: DocType; className?: string }) {
  return (
    <div className={cn("relative w-full aspect-[0.72] bg-white rounded-md border overflow-hidden shadow-sm", className)}>
      <svg viewBox="0 0 216 300" className="w-full h-full">
        {variant === "classic" && <ClassicSvg docType={docType} />}
        {variant === "modern" && <ModernSvg docType={docType} />}
        {variant === "minimal" && <MinimalSvg docType={docType} />}
      </svg>
    </div>
  );
}

function textLine(x: number, y: number, w: number, color = "#D1D5DB", h = 3) {
  return <rect x={x} y={y} width={w} height={h} rx={1} fill={color} />;
}

function ClassicSvg({ docType }: { docType: DocType }) {
  return (
    <g>
      <rect x={0} y={0} width={216} height={3} fill={BRAND} />
      <rect x={12} y={16} width={22} height={16} rx={2} fill="#E5E7EB" />
      {textLine(38, 20, 60, "#111827", 4)}
      {textLine(38, 28, 70)}
      {textLine(38, 34, 50)}
      <text x={204} y={24} textAnchor="end" fontSize="11" fontWeight="700" fill={BRAND}>{docType}</text>
      {textLine(150, 34, 54)}
      {textLine(150, 40, 54)}
      <line x1={12} y1={54} x2={204} y2={54} stroke="#E5E7EB" />
      {textLine(12, 62, 20, "#9CA3AF", 2)}
      {textLine(12, 70, 60, "#111827", 4)}
      {textLine(12, 78, 50)}
      <rect x={12} y={94} width={192} height={10} fill="#F5F7F5" />
      {[0,1,2,3].map(i => <rect key={i} x={12} y={108 + i*10} width={192} height={1} fill="#F3F4F6" />)}
      {[0,1,2,3].map(i => textLine(16, 112 + i*10, 100 + (i%2)*20, "#9CA3AF", 2))}
      {textLine(140, 210, 60, "#111827", 4)}
      {textLine(140, 218, 60, "#111827", 4)}
    </g>
  );
}

function ModernSvg({ docType }: { docType: DocType }) {
  return (
    <g>
      <rect x={0} y={0} width={216} height={70} fill={BRAND} />
      <rect x={12} y={14} width={20} height={14} rx={2} fill="rgba(255,255,255,0.25)" />
      <text x={38} y={24} fontSize="9" fontWeight="700" fill="#fff">Your Business</text>
      {textLine(38, 30, 60, "rgba(255,255,255,0.7)", 2)}
      {textLine(38, 36, 50, "rgba(255,255,255,0.7)", 2)}
      <text x={204} y={26} textAnchor="end" fontSize="13" fontWeight="700" fill="#fff">{docType}</text>
      {textLine(150, 40, 54, "rgba(255,255,255,0.7)", 2)}
      {textLine(150, 48, 54, "rgba(255,255,255,0.7)", 2)}
      {textLine(12, 90, 20, "#9CA3AF", 2)}
      {textLine(12, 98, 70, "#111827", 4)}
      {textLine(12, 106, 50)}
      <rect x={12} y={122} width={192} height={10} fill="#F1F5F1" />
      {[0,1,2,3].map(i => textLine(16, 138 + i*10, 100 + (i%2)*20, "#9CA3AF", 2))}
      {textLine(140, 220, 60, "#111827", 4)}
    </g>
  );
}

function MinimalSvg({ docType }: { docType: DocType }) {
  return (
    <g>
      <text x={12} y={26} fontSize="12" fontWeight="700" fill="#111827">{docType}</text>
      {textLine(12, 34, 40, "#9CA3AF", 2)}
      <rect x={170} y={14} width={34} height={12} rx={2} fill="#E5E7EB" />
      <text x={204} y={40} textAnchor="end" fontSize="7" fontWeight="700" fill="#111827">Your Business</text>
      {textLine(160, 46, 44, "#9CA3AF", 2)}
      {textLine(160, 52, 44, "#9CA3AF", 2)}
      <line x1={12} y1={70} x2={204} y2={70} stroke="#111827" strokeWidth={1} />
      {textLine(12, 80, 20, "#9CA3AF", 2)}
      {textLine(12, 88, 60, "#111827", 4)}
      {textLine(12, 96, 50)}
      {[0,1,2,3].map(i => <line key={i} x1={12} y1={116 + i*12} x2={204} y2={116 + i*12} stroke="#F3F4F6" />)}
      {[0,1,2,3].map(i => textLine(16, 110 + i*12, 100 + (i%2)*20, "#6B7280", 2))}
      <line x1={140} y1={200} x2={204} y2={200} stroke="#111827" />
      {textLine(140, 210, 60, "#111827", 4)}
    </g>
  );
}
