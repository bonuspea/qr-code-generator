"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";

type QrMode = "url" | "text" | "wifi" | "vcard";

type FormState = {
  mode: QrMode;
  url: string;
  text: string;
  wifiSsid: string;
  wifiPassword: string;
  wifiEncryption: "WPA" | "WEP" | "nopass";
  vName: string;
  vPhone: string;
  vEmail: string;
  vCompany: string;
  vWebsite: string;
  foreground: string;
  background: string;
  frameText: string;
};

const initialState: FormState = {
  mode: "url",
  url: "https://example.com",
  text: "Hello from Vivid QR Studio",
  wifiSsid: "My WiFi",
  wifiPassword: "super-secret",
  wifiEncryption: "WPA",
  vName: "Akai Creator",
  vPhone: "+66 81 234 5678",
  vEmail: "hello@example.com",
  vCompany: "Vivid Studio",
  vWebsite: "https://example.com",
  foreground: "#16104f",
  background: "#fff7d6",
  frameText: "SCAN ME",
};

const colorPresets = [
  ["#16104f", "#fff7d6"],
  ["#003d3b", "#b8fff1"],
  ["#8b004b", "#ffe1f1"],
  ["#133c55", "#f7f3a6"],
  ["#2f0f3d", "#c9ff7d"],
];

function escapeQrValue(value: string) {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

function buildPayload(form: FormState) {
  if (form.mode === "url") return form.url.trim() || "https://example.com";
  if (form.mode === "text") return form.text.trim() || "Hello";
  if (form.mode === "wifi") {
    const ssid = escapeQrValue(form.wifiSsid.trim());
    const password = escapeQrValue(form.wifiPassword.trim());
    return `WIFI:T:${form.wifiEncryption};S:${ssid};P:${password};;`;
  }

  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${form.vName.trim() || "Contact"}`,
    form.vCompany.trim() ? `ORG:${form.vCompany.trim()}` : "",
    form.vPhone.trim() ? `TEL:${form.vPhone.trim()}` : "",
    form.vEmail.trim() ? `EMAIL:${form.vEmail.trim()}` : "",
    form.vWebsite.trim() ? `URL:${form.vWebsite.trim()}` : "",
    "END:VCARD",
  ]
    .filter(Boolean)
    .join("\n");
}

function downloadFile(data: string, filename: string, mimeType: string) {
  const blob = new Blob([data], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function svgToDataUri(svg: string) {
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
}

export default function Home() {
  const [form, setForm] = useState<FormState>(initialState);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrSvg, setQrSvg] = useState("");
  const cardRef = useRef<HTMLDivElement>(null);
  const payload = useMemo(() => buildPayload(form), [form]);

  useEffect(() => {
    let active = true;
    const options = {
      margin: 1,
      width: 860,
      color: {
        dark: form.foreground,
        light: form.background,
      },
      errorCorrectionLevel: "H" as const,
    };

    Promise.all([
      QRCode.toDataURL(payload, options),
      QRCode.toString(payload, { ...options, type: "svg" as const }),
    ]).then(([png, svg]) => {
      if (!active) return;
      setQrDataUrl(png);
      setQrSvg(svg);
    });

    return () => {
      active = false;
    };
  }, [payload, form.foreground, form.background]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const exportSvg = () => {
    const frame = form.frameText.trim();
    if (!frame) {
      downloadFile(qrSvg, "vivid-qr.svg", "image/svg+xml");
      return;
    }

    const escapedFrame = frame
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
    const framedSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200" role="img" aria-label="${escapedFrame}">
  <rect width="1200" height="1200" rx="24" fill="${form.background}"/>
  <rect x="56" y="56" width="1088" height="1088" rx="18" fill="none" stroke="${form.foreground}" stroke-width="28"/>
  <text x="600" y="118" text-anchor="middle" font-family="Arial, sans-serif" font-size="70" font-weight="900" fill="${form.foreground}">${escapedFrame}</text>
  <image href="${svgToDataUri(qrSvg)}" x="170" y="190" width="860" height="860"/>
  <text x="600" y="1110" text-anchor="middle" font-family="Arial, sans-serif" font-size="52" font-weight="900" fill="${form.foreground}">${escapedFrame}</text>
</svg>`;
    downloadFile(framedSvg, "vivid-qr.svg", "image/svg+xml");
  };

  const exportPng = async () => {
    if (!cardRef.current) return;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const image = new Image();
    const size = 1200;
    const padding = 110;
    canvas.width = size;
    canvas.height = size;
    image.src = qrDataUrl;
    await image.decode();
    if (!ctx) return;
    ctx.fillStyle = form.background;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = form.foreground;
    ctx.font = "900 70px Arial";
    ctx.textAlign = "center";
    if (form.frameText.trim()) ctx.fillText(form.frameText.trim(), size / 2, 92);
    ctx.drawImage(image, padding, padding + 30, size - padding * 2, size - padding * 2);
    const png = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = png;
    link.download = "vivid-qr.png";
    link.click();
  };

  return (
    <main className="shell">
      <section className="intro">
        <div>
          <p className="eyebrow">Vivid QR Studio</p>
          <h1>QR code generator สีสด ใช้งานง่าย ครบทุกหน้าจอ</h1>
        </div>
        <div className="spark" aria-hidden="true" />
      </section>

      <section className="workspace" aria-label="QR generator">
        <div className="panel controls">
          <div className="modeGrid" role="tablist" aria-label="QR type">
            {(["url", "text", "wifi", "vcard"] as QrMode[]).map((mode) => (
              <button
                key={mode}
                className={form.mode === mode ? "mode active" : "mode"}
                onClick={() => update("mode", mode)}
                type="button"
              >
                {mode === "url" ? "URL" : mode === "text" ? "Text" : mode === "wifi" ? "WiFi" : "vCard"}
              </button>
            ))}
          </div>

          <div className="fields">
            {form.mode === "url" && (
              <label>
                URL
                <input value={form.url} onChange={(e) => update("url", e.target.value)} placeholder="https://..." />
              </label>
            )}
            {form.mode === "text" && (
              <label>
                Text
                <textarea value={form.text} onChange={(e) => update("text", e.target.value)} rows={5} />
              </label>
            )}
            {form.mode === "wifi" && (
              <>
                <label>
                  Network name
                  <input value={form.wifiSsid} onChange={(e) => update("wifiSsid", e.target.value)} />
                </label>
                <label>
                  Password
                  <input value={form.wifiPassword} onChange={(e) => update("wifiPassword", e.target.value)} />
                </label>
                <label>
                  Security
                  <select
                    value={form.wifiEncryption}
                    onChange={(e) => update("wifiEncryption", e.target.value as FormState["wifiEncryption"])}
                  >
                    <option value="WPA">WPA/WPA2</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">No password</option>
                  </select>
                </label>
              </>
            )}
            {form.mode === "vcard" && (
              <>
                <label>
                  Name
                  <input value={form.vName} onChange={(e) => update("vName", e.target.value)} />
                </label>
                <label>
                  Phone
                  <input value={form.vPhone} onChange={(e) => update("vPhone", e.target.value)} />
                </label>
                <label>
                  Email
                  <input value={form.vEmail} onChange={(e) => update("vEmail", e.target.value)} />
                </label>
                <label>
                  Company
                  <input value={form.vCompany} onChange={(e) => update("vCompany", e.target.value)} />
                </label>
                <label>
                  Website
                  <input value={form.vWebsite} onChange={(e) => update("vWebsite", e.target.value)} />
                </label>
              </>
            )}
          </div>

          <div className="colorTools">
            <label>
              Foreground
              <input type="color" value={form.foreground} onChange={(e) => update("foreground", e.target.value)} />
            </label>
            <label>
              Background
              <input type="color" value={form.background} onChange={(e) => update("background", e.target.value)} />
            </label>
          </div>

          <div className="swatches" aria-label="Color presets">
            {colorPresets.map(([fg, bg]) => (
              <button
                key={`${fg}-${bg}`}
                type="button"
                style={{ background: `linear-gradient(135deg, ${fg} 0 50%, ${bg} 50% 100%)` }}
                onClick={() => setForm((current) => ({ ...current, foreground: fg, background: bg }))}
                aria-label={`Use ${fg} and ${bg}`}
              />
            ))}
          </div>

          <label>
            Frame text
            <input value={form.frameText} onChange={(e) => update("frameText", e.target.value)} placeholder="SCAN ME" />
          </label>
        </div>

        <div className="panel previewPanel">
          <div className="qrFrame" ref={cardRef} style={{ backgroundColor: form.background, color: form.foreground }}>
            <span>{form.frameText}</span>
            {qrDataUrl ? <img src={qrDataUrl} alt="Generated QR code preview" /> : <div className="loading">Generating</div>}
          </div>
          <div className="actions">
            <button type="button" onClick={exportPng}>Export PNG</button>
            <button type="button" onClick={exportSvg}>Export SVG</button>
          </div>
        </div>
      </section>
    </main>
  );
}
