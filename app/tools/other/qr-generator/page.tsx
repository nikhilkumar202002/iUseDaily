"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import {
  QrCode,
  Globe,
  FileText,
  Wifi,
  Mail,
  Phone,
  MessageSquare,
  Contact,
  Download,
  Copy,
  Check,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
  Palette,
  CheckCircle2,
} from "lucide-react";
import {
  ToolPageLayout,
  ToolSidebar,
  type ToolMetadata,
} from "@/app/components/tool-detail";
import {
  buildUrlPayload,
  buildTextPayload,
  buildWifiPayload,
  buildEmailPayload,
  buildPhonePayload,
  buildSmsPayload,
  buildVCardPayload,
  generateQRPNGDataUrl,
  generateQRSVGString,
  getContrastRatio,
  type QRCodeType,
  type QRErrorCorrectionLevel,
  type QROptions,
} from "@/src/components/tools/processors/other/qr-generator";
import { triggerDownload } from "@/src/components/tools/processors/other/other-utils";

// ---------------------------------------------------------------------------
// Tool Metadata
// ---------------------------------------------------------------------------

const qrGeneratorMetadata: ToolMetadata = {
  id: "qr-generator",
  name: "QR Code Generator",
  description:
    "Free online QR code generator. Create high-resolution QR codes for websites, plain text, Wi-Fi networks, emails, phone numbers, SMS, and vCard contact cards with custom colors and instant PNG/SVG export.",
  category: "Other",
  categoryHref: "/tools?category=Other",
  icon: QrCode,
  badge: "Free",
  privacyNote:
    "Your QR code is generated locally in your browser. Your text, links and Wi-Fi details are not uploaded to iUseDaily.",
  instructions: [
    {
      step: 1,
      title: "Choose content type",
      description:
        "Select whether you want to link a website URL, share Wi-Fi credentials, format an email/phone/SMS, encode a contact vCard, or paste plain text.",
    },
    {
      step: 2,
      title: "Enter details & customize",
      description:
        "Input your details and adjust foreground/background colors, export resolution (up to 1024px+), and error correction level.",
    },
    {
      step: 3,
      title: "Download PNG or SVG",
      description:
        "Preview your scannable QR code in real-time, test it with your smartphone camera, and export as crisp vector SVG or high-resolution PNG.",
    },
  ],
  features: [
    {
      title: "7 Content Formats",
      description:
        "Generate specialized payloads for URLs, Plain Text, Wi-Fi networks (WPA/WEP), Email, Phone calls, SMS messages, and vCard contacts.",
      icon: QrCode,
    },
    {
      title: "Vector SVG & High-Res PNG",
      description:
        "Download sharp vector SVGs for print, flyers, and merchandise, or raster PNGs at 256px, 512px, or 1024px resolutions.",
      icon: Download,
    },
    {
      title: "Custom Colors & Contrast Check",
      description:
        "Personalize foreground and background colors with real-time contrast ratio validation to ensure reliable smartphone scanning.",
      icon: Palette,
    },
    {
      title: "100% In-Browser & Private",
      description:
        "All QR codes are synthesized locally inside your browser tab. Your passwords, Wi-Fi credentials, and contact details are never transmitted.",
      icon: ShieldCheck,
    },
  ],
  faqs: [
    {
      question: "How do Wi-Fi QR codes work?",
      answer:
        "When scanned by an iOS or Android smartphone camera, a Wi-Fi QR code automatically prompts the user to join your wireless network without typing the password manually. All characters are safely escaped.",
    },
    {
      question: "What are the Error Correction Levels (L, M, Q, H)?",
      answer:
        "Error correction enables a QR code to remain scannable even if partly damaged, obscured, or printed on textured surfaces. Level L recovers up to 7% of lost data, Level M (recommended) recovers 15%, Level Q recovers 25%, and Level H recovers up to 30%.",
    },
    {
      question: "Will my generated QR codes expire?",
      answer:
        "No! These are static QR codes. The data is encoded directly into the pixel matrix itself without any intermediary redirect server. They will work indefinitely as long as your website link or phone number remains valid.",
    },
    {
      question: "Should I download PNG or SVG?",
      answer:
        "For digital screens, social media, and email signatures, PNG at 512px or 1024px is ideal. For physical printing on posters, banners, restaurant menus, or business cards, SVG is recommended because it scales infinitely without pixelation.",
    },
    {
      question: "Why does the contrast ratio matter?",
      answer:
        "Smartphone cameras rely on luminance contrast to detect QR grid patterns. Dark foreground patterns on light backgrounds (contrast ratio ≥ 4:1) scan most reliably across different lighting conditions.",
    },
  ],
};

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function QRCodeGeneratorPage() {
  // Content Type Tab
  const [contentType, setContentType] = useState<QRCodeType>("url");

  // Inputs state
  // 1. URL
  const [urlInput, setUrlInput] = useState<string>("https://iusedaily.com");

  // 2. Text
  const [textInput, setTextInput] = useState<string>("Scan this QR code to visit iUseDaily free tools!");

  // 3. Wi-Fi
  const [wifiSsid, setWifiSsid] = useState<string>("MyHomeNetwork");
  const [wifiPassword, setWifiPassword] = useState<string>("supersecret123");
  const [wifiSecurity, setWifiSecurity] = useState<"WPA" | "WEP" | "nopass">("WPA");
  const [wifiHidden, setWifiHidden] = useState<boolean>(false);
  const [showWifiPassword, setShowWifiPassword] = useState<boolean>(false);

  // 4. Email
  const [emailAddress, setEmailAddress] = useState<string>("support@example.com");
  const [emailSubject, setEmailSubject] = useState<string>("Product Feedback");
  const [emailBody, setEmailBody] = useState<string>("Hello team,\n\nI wanted to share my feedback.");

  // 5. Phone
  const [phoneNumber, setPhoneNumber] = useState<string>("+1 (555) 019-2834");

  // 6. SMS
  const [smsPhone, setSmsPhone] = useState<string>("+1 (555) 019-2834");
  const [smsMessage, setSmsMessage] = useState<string>("Hi! Checking in on our scheduled meeting.");

  // 7. vCard
  const [vcardFirst, setVcardFirst] = useState<string>("Alex");
  const [vcardLast, setVcardLast] = useState<string>("Morgan");
  const [vcardPhone, setVcardPhone] = useState<string>("+1 (555) 234-5678");
  const [vcardEmail, setVcardEmail] = useState<string>("alex.morgan@company.com");
  const [vcardOrg, setVcardOrg] = useState<string>("Design & Tech Labs");
  const [vcardTitle, setVcardTitle] = useState<string>("Senior Product Specialist");
  const [vcardUrl, setVcardUrl] = useState<string>("https://company.com");

  // Customization Settings
  const [qrSize, setQrSize] = useState<number>(512);
  const [ecLevel, setEcLevel] = useState<QRErrorCorrectionLevel>("M");
  const [fgColor, setFgColor] = useState<string>("#000000");
  const [bgColor, setBgColor] = useState<string>("#ffffff");
  const [margin, setMargin] = useState<number>(4);

  // QR Output States
  const [generatedPng, setGeneratedPng] = useState<string>("");
  const [generatedSvg, setGeneratedSvg] = useState<string>("");
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Clipboard copy states
  const [copiedPayload, setCopiedPayload] = useState<boolean>(false);
  const [copiedImage, setCopiedImage] = useState<boolean>(false);

  // ---------------------------------------------------------------------------
  // Build Active Payload
  // ---------------------------------------------------------------------------
  const activePayloadInfo = useMemo(() => {
    switch (contentType) {
      case "url":
        return buildUrlPayload(urlInput);
      case "text":
        return buildTextPayload(textInput);
      case "wifi":
        return buildWifiPayload({
          ssid: wifiSsid,
          password: wifiPassword,
          security: wifiSecurity,
          hidden: wifiHidden,
        });
      case "email":
        return buildEmailPayload({
          address: emailAddress,
          subject: emailSubject,
          body: emailBody,
        });
      case "phone":
        return buildPhonePayload(phoneNumber);
      case "sms":
        return buildSmsPayload({
          phone: smsPhone,
          message: smsMessage,
        });
      case "vcard":
        return buildVCardPayload({
          firstName: vcardFirst,
          lastName: vcardLast,
          phone: vcardPhone,
          email: vcardEmail,
          organization: vcardOrg,
          title: vcardTitle,
          url: vcardUrl,
        });
    }
  }, [
    contentType,
    urlInput,
    textInput,
    wifiSsid,
    wifiPassword,
    wifiSecurity,
    wifiHidden,
    emailAddress,
    emailSubject,
    emailBody,
    phoneNumber,
    smsPhone,
    smsMessage,
    vcardFirst,
    vcardLast,
    vcardPhone,
    vcardEmail,
    vcardOrg,
    vcardTitle,
    vcardUrl,
  ]);

  // Color contrast verification
  const contrastRatio = useMemo(() => {
    return getContrastRatio(fgColor, bgColor);
  }, [fgColor, bgColor]);

  // Derived effective QR image, error and state
  const activeQrPng = activePayloadInfo.isValid ? generatedPng : "";
  const activeQrSvg = activePayloadInfo.isValid ? generatedSvg : "";
  const displayError = !activePayloadInfo.isValid
    ? (activePayloadInfo.error || "Please enter valid input.")
    : generationError;
  const isGenerating = activePayloadInfo.isValid && !activeQrPng && !generationError;

  // ---------------------------------------------------------------------------
  // Generate QR Code (PNG & SVG)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    let isCancelled = false;

    if (!activePayloadInfo.isValid || !activePayloadInfo.payload) {
      return;
    }

    const options: QROptions = {
      width: qrSize,
      errorCorrectionLevel: ecLevel,
      margin,
      color: {
        dark: fgColor,
        light: bgColor,
      },
    };

    Promise.all([
      generateQRPNGDataUrl(activePayloadInfo.payload, options),
      generateQRSVGString(activePayloadInfo.payload, options),
    ])
      .then(([png, svg]) => {
        if (!isCancelled) {
          setGeneratedPng(png);
          setGeneratedSvg(svg);
          setGenerationError(null);
        }
      })
      .catch((err: unknown) => {
        if (!isCancelled) {
          const message =
            err instanceof Error ? err.message : "Failed to synthesize QR code.";
          setGenerationError(
            message.includes("too big")
              ? "Content is too large for the selected error correction level. Try reducing text length or setting Error Correction to Low (L)."
              : message
          );
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [activePayloadInfo, qrSize, ecLevel, fgColor, bgColor, margin]);

  // ---------------------------------------------------------------------------
  // Action Handlers
  // ---------------------------------------------------------------------------
  const handleDownloadPNG = useCallback(() => {
    if (!activeQrPng) return;
    triggerDownload(activeQrPng, `iusedaily-qr-${contentType}-${qrSize}x${qrSize}.png`);
  }, [activeQrPng, contentType, qrSize]);

  const handleDownloadSVG = useCallback(() => {
    if (!activeQrSvg) return;
    const blob = new Blob([activeQrSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `iusedaily-qr-${contentType}.svg`);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }, [activeQrSvg, contentType]);

  const handleCopyPayload = useCallback(async () => {
    if (!activePayloadInfo.payload) return;
    try {
      await navigator.clipboard.writeText(activePayloadInfo.payload);
      setCopiedPayload(true);
      setTimeout(() => setCopiedPayload(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [activePayloadInfo.payload]);

  const handleCopyImage = useCallback(async () => {
    if (!activeQrPng) return;
    try {
      const response = await fetch(activeQrPng);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      setCopiedImage(true);
      setTimeout(() => setCopiedImage(false), 2000);
    } catch {
      // Ignore clipboard write failure
    }
  }, [activeQrPng]);

  const handleResetSettings = useCallback(() => {
    setQrSize(512);
    setEcLevel("M");
    setFgColor("#000000");
    setBgColor("#ffffff");
    setMargin(4);
  }, []);

  // ---------------------------------------------------------------------------
  // Navigation Tabs Configuration
  // ---------------------------------------------------------------------------
  const contentTabs = [
    { id: "url" as QRCodeType, label: "Website URL", icon: Globe },
    { id: "text" as QRCodeType, label: "Plain Text", icon: FileText },
    { id: "wifi" as QRCodeType, label: "Wi-Fi Network", icon: Wifi },
    { id: "email" as QRCodeType, label: "Email", icon: Mail },
    { id: "phone" as QRCodeType, label: "Phone", icon: Phone },
    { id: "sms" as QRCodeType, label: "SMS", icon: MessageSquare },
    { id: "vcard" as QRCodeType, label: "vCard Contact", icon: Contact },
  ];

  // ---------------------------------------------------------------------------
  // Sidebar Content: Customization & Presets
  // ---------------------------------------------------------------------------
  const sidebarContent = (
    <ToolSidebar title="Styling & Settings">
      <div className="flex flex-1 flex-col gap-6 text-xs">
        {/* QR Resolution / Size */}
        <div className="space-y-2">
          <label className="font-semibold text-foreground flex items-center justify-between">
            <span>Download Resolution</span>
            <span className="font-mono text-muted-foreground">{qrSize} × {qrSize} px</span>
          </label>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-muted/30 p-1">
            {[256, 512, 1024].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setQrSize(size)}
                className={`rounded-lg py-1.5 text-center font-medium transition-all ${
                  qrSize === size
                    ? "bg-card text-primary font-bold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {size}px
              </button>
            ))}
          </div>
        </div>

        {/* Error Correction Level */}
        <div className="space-y-2">
          <label className="font-semibold text-foreground flex items-center justify-between">
            <span>Error Correction</span>
            <span className="font-mono text-muted-foreground">Level {ecLevel}</span>
          </label>
          <div className="grid grid-cols-4 gap-1 rounded-xl border border-border bg-muted/30 p-1">
            {[
              { id: "L" as QRErrorCorrectionLevel, label: "L (7%)" },
              { id: "M" as QRErrorCorrectionLevel, label: "M (15%)" },
              { id: "Q" as QRErrorCorrectionLevel, label: "Q (25%)" },
              { id: "H" as QRErrorCorrectionLevel, label: "H (30%)" },
            ].map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                onClick={() => setEcLevel(lvl.id)}
                className={`rounded-lg py-1.5 text-center font-medium transition-all ${
                  ecLevel === lvl.id
                    ? "bg-card text-primary font-bold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {lvl.id}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Higher levels allow scanning when obscured or printed, but increase grid density.
          </p>
        </div>

        {/* Color Customization */}
        <div className="space-y-3">
          <span className="font-semibold text-foreground flex items-center gap-1.5">
            <Palette className="h-3.5 w-3.5 text-primary" />
            Custom Colors
          </span>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-muted-foreground">Foreground</label>
              <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-1.5">
                <input
                  type="color"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="h-7 w-7 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                />
                <span className="font-mono text-[11px] uppercase text-foreground">{fgColor}</span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-muted-foreground">Background</label>
              <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-1.5">
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-7 w-7 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                />
                <span className="font-mono text-[11px] uppercase text-foreground">{bgColor}</span>
              </div>
            </div>
          </div>

          {/* Quick Color Presets */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {[
              { name: "Classic", fg: "#000000", bg: "#ffffff" },
              { name: "iUseDaily Blue", fg: "#2563eb", bg: "#ffffff" },
              { name: "Dark Slate", fg: "#0f172a", bg: "#f8fafc" },
              { name: "Emerald", fg: "#059669", bg: "#ecfdf5" },
            ].map((theme, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setFgColor(theme.fg);
                  setBgColor(theme.bg);
                }}
                className="rounded-lg border border-border/80 bg-muted/40 px-2.5 py-1 text-[10px] font-medium text-foreground hover:bg-muted"
              >
                {theme.name}
              </button>
            ))}
          </div>

          {/* Contrast Warning */}
          {contrastRatio < 3.0 && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>
                Low contrast ({contrastRatio.toFixed(1)}:1). Smartphone cameras may fail to read this QR code reliably.
              </span>
            </div>
          )}
        </div>

        {/* Quiet Zone Margin */}
        <div className="space-y-2">
          <div className="flex items-center justify-between font-semibold text-foreground">
            <span>Quiet Zone Margin</span>
            <span className="font-mono text-muted-foreground">{margin} modules</span>
          </div>
          <input
            type="range"
            min="0"
            max="10"
            step="1"
            value={margin}
            onChange={(e) => setMargin(parseInt(e.target.value, 10))}
            className="w-full accent-primary"
          />
          <p className="text-[11px] text-muted-foreground">
            A 4-module quiet zone margin is recommended by the QR specification for reliable scanning.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetSettings}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-card py-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Styling Defaults</span>
        </button>
      </div>
    </ToolSidebar>
  );

  // ---------------------------------------------------------------------------
  // Workspace Content
  // ---------------------------------------------------------------------------
  const workspaceContent = (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* ── Left Column: Content Type & Form Inputs (7 cols) ── */}
      <div className="space-y-6 lg:col-span-7">
        {/* Content Type Selector Tabs */}
        <div className="rounded-2xl border border-border bg-card p-2 shadow-xs">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {contentTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = contentType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setContentType(tab.id)}
                  className={`flex items-center gap-2 rounded-xl p-2.5 text-left text-xs transition-all ${
                    isActive
                      ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Inputs Card */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <span className="text-sm font-semibold text-foreground flex items-center gap-2">
              {contentType === "url" && <Globe className="h-4 w-4 text-primary" />}
              {contentType === "text" && <FileText className="h-4 w-4 text-primary" />}
              {contentType === "wifi" && <Wifi className="h-4 w-4 text-primary" />}
              {contentType === "email" && <Mail className="h-4 w-4 text-primary" />}
              {contentType === "phone" && <Phone className="h-4 w-4 text-primary" />}
              {contentType === "sms" && <MessageSquare className="h-4 w-4 text-primary" />}
              {contentType === "vcard" && <Contact className="h-4 w-4 text-primary" />}
              <span>{contentTabs.find((t) => t.id === contentType)?.label} Details</span>
            </span>
          </div>

          {/* 1. URL Input Form */}
          {contentType === "url" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Website URL</label>
                <div className="relative">
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://example.com"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-medium text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  The protocol (https://) will be added automatically if omitted.
                </p>
              </div>

              {/* Sample URL chip */}
              <div className="flex gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setUrlInput("https://iusedaily.com")}
                  className="rounded-lg border border-border/80 bg-muted/30 px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  Use iUseDaily.com
                </button>
              </div>
            </div>
          )}

          {/* 2. Text Input Form */}
          {contentType === "text" && (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Plain Text Content</span>
                <span className="font-mono text-[11px] text-muted-foreground">{textInput.length} chars</span>
              </label>
              <textarea
                rows={5}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Type or paste any text, notes, or instructions here..."
                className="w-full rounded-xl border border-border bg-background p-3 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary resize-y"
              />
              <p className="text-[11px] text-muted-foreground">
                Supports Unicode, emoji, and multiline text.
              </p>
            </div>
          )}

          {/* 3. Wi-Fi Input Form */}
          {contentType === "wifi" && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Network Name (SSID)</label>
                <input
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  placeholder="e.g. CoffeeShop_Guest"
                  className="h-10 w-full rounded-xl border border-border bg-background px-3.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Security Encryption</label>
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-muted/30 p-1">
                  {[
                    { id: "WPA", label: "WPA/WPA2" },
                    { id: "WEP", label: "WEP" },
                    { id: "nopass", label: "None / Open" },
                  ].map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => setWifiSecurity(sec.id as "WPA" | "WEP" | "nopass")}
                      className={`rounded-lg py-1.5 text-center text-xs font-medium transition-all ${
                        wifiSecurity === sec.id
                          ? "bg-card text-foreground font-semibold shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {sec.label}
                    </button>
                  ))}
                </div>
              </div>

              {wifiSecurity !== "nopass" && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-foreground">Wi-Fi Password</label>
                    <button
                      type="button"
                      onClick={() => setShowWifiPassword((prev) => !prev)}
                      className="text-[11px] text-primary hover:underline flex items-center gap-1"
                    >
                      {showWifiPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      <span>{showWifiPassword ? "Hide" : "Show"}</span>
                    </button>
                  </div>
                  <input
                    type={showWifiPassword ? "text" : "password"}
                    value={wifiPassword}
                    onChange={(e) => setWifiPassword(e.target.value)}
                    placeholder="Enter network password"
                    className="h-10 w-full rounded-xl border border-border bg-background px-3.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={wifiHidden}
                  onChange={(e) => setWifiHidden(e.target.checked)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                />
                <span className="text-xs font-medium text-foreground">Hidden network (SSID not broadcasting)</span>
              </label>
            </div>
          )}

          {/* 4. Email Input Form */}
          {contentType === "email" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Recipient Email Address</label>
                <input
                  type="email"
                  value={emailAddress}
                  onChange={(e) => setEmailAddress(e.target.value)}
                  placeholder="name@example.com"
                  className="h-10 w-full rounded-xl border border-border bg-background px-3.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Subject Line (Optional)</label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="Inquiry / Feedback"
                  className="h-10 w-full rounded-xl border border-border bg-background px-3.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Email Body (Optional)</label>
                <textarea
                  rows={3}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  placeholder="Message content pre-filled in email client..."
                  className="w-full rounded-xl border border-border bg-background p-3 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none resize-y"
                />
              </div>
            </div>
          )}

          {/* 5. Phone Input Form */}
          {contentType === "phone" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Phone Number</label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <p className="text-[11px] text-muted-foreground">
                  Include international country codes (e.g. +1, +44, +91) for global compatibility.
                </p>
              </div>
            </div>
          )}

          {/* 6. SMS Input Form */}
          {contentType === "sms" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Recipient Phone Number</label>
                <input
                  type="tel"
                  value={smsPhone}
                  onChange={(e) => setSmsPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="h-10 w-full rounded-xl border border-border bg-background px-3.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Pre-filled SMS Message (Optional)</label>
                <textarea
                  rows={3}
                  value={smsMessage}
                  onChange={(e) => setSmsMessage(e.target.value)}
                  placeholder="Text to automatically populate in the SMS app..."
                  className="w-full rounded-xl border border-border bg-background p-3 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none resize-y"
                />
              </div>
            </div>
          )}

          {/* 7. vCard Input Form */}
          {contentType === "vcard" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">First Name</label>
                  <input
                    type="text"
                    value={vcardFirst}
                    onChange={(e) => setVcardFirst(e.target.value)}
                    placeholder="e.g. Alex"
                    className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Last Name</label>
                  <input
                    type="text"
                    value={vcardLast}
                    onChange={(e) => setVcardLast(e.target.value)}
                    placeholder="e.g. Morgan"
                    className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Phone Number</label>
                  <input
                    type="tel"
                    value={vcardPhone}
                    onChange={(e) => setVcardPhone(e.target.value)}
                    placeholder="+1 555 234 5678"
                    className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Email</label>
                  <input
                    type="email"
                    value={vcardEmail}
                    onChange={(e) => setVcardEmail(e.target.value)}
                    placeholder="alex@company.com"
                    className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Organization</label>
                  <input
                    type="text"
                    value={vcardOrg}
                    onChange={(e) => setVcardOrg(e.target.value)}
                    placeholder="Company Name"
                    className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Job Title</label>
                  <input
                    type="text"
                    value={vcardTitle}
                    onChange={(e) => setVcardTitle(e.target.value)}
                    placeholder="Product Manager"
                    className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Website URL</label>
                <input
                  type="url"
                  value={vcardUrl}
                  onChange={(e) => setVcardUrl(e.target.value)}
                  placeholder="https://company.com"
                  className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Right Column: Live QR Preview & Actions (5 cols) ── */}
      <div className="space-y-6 lg:col-span-5">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5 sticky top-24">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Live QR Preview
            </span>
            {activePayloadInfo.isValid && activeQrPng && (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Ready to scan</span>
              </span>
            )}
          </div>

          {/* QR Display Area */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border/80 bg-muted/20 p-6 min-h-[300px]">
            {isGenerating ? (
              <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground animate-pulse">
                <QrCode className="h-8 w-8 text-primary" />
                <span>Synthesizing QR code...</span>
              </div>
            ) : activeQrPng ? (
              <div className="flex flex-col items-center gap-3">
                <div
                  className="rounded-2xl border border-border/80 p-3 shadow-md transition-all"
                  style={{ backgroundColor: bgColor }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeQrPng}
                    alt="Generated QR Code Preview"
                    className="h-56 w-56 object-contain"
                  />
                </div>
                <span className="text-[11px] font-mono text-muted-foreground">
                  {qrSize} × {qrSize} px • Level {ecLevel}
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 text-center text-xs text-muted-foreground p-4">
                <AlertCircle className="h-8 w-8 text-muted-foreground/60" />
                <span className="font-semibold text-foreground">
                  {displayError || "Enter content to generate QR code"}
                </span>
                <span className="text-[11px]">
                  Fill in the required fields on the left to synthesize a scannable QR code.
                </span>
              </div>
            )}
          </div>

          {/* Export & Download Buttons */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!activeQrPng}
                onClick={handleDownloadPNG}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download PNG</span>
              </button>

              <button
                type="button"
                disabled={!activeQrSvg}
                onClick={handleDownloadSVG}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card py-2.5 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download SVG</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!activeQrPng}
                onClick={handleCopyImage}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-muted/40 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {copiedImage ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-primary" />
                    <span className="text-primary font-semibold">Image Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Copy Image</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={!activePayloadInfo.payload}
                onClick={handleCopyPayload}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-muted/40 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {copiedPayload ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-primary" />
                    <span className="text-primary font-semibold">Text Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Copy Content</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Raw Payload Preview Box */}
          {activePayloadInfo.payload && (
            <div className="rounded-xl border border-border/80 bg-muted/30 p-3 space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Encoded Payload
              </span>
              <p className="font-mono text-[11px] leading-relaxed text-foreground/80 break-all select-all">
                {activePayloadInfo.payload}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <ToolPageLayout
      tool={qrGeneratorMetadata}
      workspaceContent={workspaceContent}
      sidebarContent={sidebarContent}
    />
  );
}
