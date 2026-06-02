"use client";

import { useState, useRef, useCallback, useEffect, WheelEvent } from "react";
import Link from "next/link";

// ── Export resolution (must match tum-bg.png aspect ratio 4:5) ─────────────
const CARD_W = 1080;
const CARD_H = 1350;

// ── Circle — measured from tum-bg.png (4320×5400)  ─────────────────────────
// Left edge x=1750, top edge y=2750  →  center (3035, 4035), r=1285 px
const CIRCLE_CX = 0.702; // 3035 / 4320
const CIRCLE_CY = 0.747; // 4035 / 5400
const CIRCLE_R  = 0.297; // 1285 / 4320  (fraction of card width)

// ── Name — must end BEFORE "I WILL ATTEND" cap-top (y=1440/5400=360 on canvas)
const NAME_X  = 0.080; //  86 / 1080
const NAME_Y  = 0.167; // line-1 baseline: 225 / 1350  →  line-2 ends ~335px < 360 ✓
const NAME_FS = 0.072; // 97 px on 1350-px canvas

// ── Profession — must start AFTER "Munich" bottom (~2250/5400=562 on canvas)
const PROF_X  = 0.080;
const PROF_Y  = 0.455; // baseline line-1: ~615 px > 580 ✓, well left of circle ✓
const PROF_FS = 0.025; // 34 px on 1350-px canvas

// Max text width: stays left of the circle at every y
const MAX_TEXT_W_FRAC = CIRCLE_CX - NAME_X - 0.05; // ~0.572 → 617 px on canvas

export default function Page() {
  const [name, setName]           = useState("");
  const [role, setRole]           = useState("");
  const [photoSrc, setPhotoSrc]   = useState<string | null>(null);
  const [removeBg, setRemoveBg]   = useState(true);
  const [loading, setLoading]     = useState(false);

  const [photoScale, setPhotoScale] = useState(1);
  const [photoX, setPhotoX]         = useState(0);
  const [photoY, setPhotoY]         = useState(0);

  const dragging     = useRef(false);
  const dragStart    = useRef({ mx: 0, my: 0, px: 0, py: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef    = useRef<HTMLCanvasElement>(null);

  // Preview display size — bigger so the card is readable
  const PREVIEW_W = 540;
  const PREVIEW_H = Math.round(PREVIEW_W * (CARD_H / CARD_W)); // 675
  const sc = PREVIEW_W / CARD_W; // scale factor ≈ 0.5

  const circleX = CIRCLE_CX * PREVIEW_W;
  const circleY = CIRCLE_CY * PREVIEW_H;
  const circleR = CIRCLE_R  * PREVIEW_W;

  // ── Upload ────────────────────────────────────────────────────────────────
  const uploadFile = useCallback(async (file: File) => {
    setPhotoX(0); setPhotoY(0); setPhotoScale(1);
    if (removeBg) {
      setLoading(true);
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch("/api/remove-bg", { method: "POST", body: fd });
      if (!res.ok) {
        alert("Background removal failed. Check your REMOVE_BG_API_KEY.");
        setLoading(false);
        return;
      }
      setPhotoSrc(URL.createObjectURL(await res.blob()));
      setLoading(false);
    } else {
      setPhotoSrc(URL.createObjectURL(file));
    }
  }, [removeBg]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    e.target.files?.[0] && uploadFile(e.target.files[0]);

  // ── Mouse drag ────────────────────────────────────────────────────────────
  const onMouseDown = (e: React.MouseEvent) => {
    if (!photoSrc) return;
    e.preventDefault();
    dragging.current = true;
    dragStart.current = { mx: e.clientX, my: e.clientY, px: photoX, py: photoY };
  };
  const onMouseMove = useCallback((e: MouseEvent) => {
    if (!dragging.current) return;
    setPhotoX(dragStart.current.px + (e.clientX - dragStart.current.mx));
    setPhotoY(dragStart.current.py + (e.clientY - dragStart.current.my));
  }, []);
  const onMouseUp = useCallback(() => { dragging.current = false; }, []);

  // ── Touch drag ────────────────────────────────────────────────────────────
  const onTouchStart = (e: React.TouchEvent) => {
    if (!photoSrc) return;
    const t = e.touches[0];
    dragging.current = true;
    dragStart.current = { mx: t.clientX, my: t.clientY, px: photoX, py: photoY };
  };
  const onTouchMove = useCallback((e: TouchEvent) => {
    if (!dragging.current) return;
    e.preventDefault();
    const t = e.touches[0];
    setPhotoX(dragStart.current.px + (t.clientX - dragStart.current.mx));
    setPhotoY(dragStart.current.py + (t.clientY - dragStart.current.my));
  }, []);

  useEffect(() => {
    window.addEventListener("mousemove",  onMouseMove);
    window.addEventListener("mouseup",   onMouseUp);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend",  onMouseUp);
    return () => {
      window.removeEventListener("mousemove",  onMouseMove);
      window.removeEventListener("mouseup",   onMouseUp);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend",  onMouseUp);
    };
  }, [onMouseMove, onMouseUp, onTouchMove]);

  // Scroll = zoom
  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    setPhotoScale(s => Math.max(0.2, Math.min(5, s - e.deltaY * 0.002)));
  };

  // ── Canvas export ─────────────────────────────────────────────────────────
  const download = async () => {
    const canvas = canvasRef.current!;
    canvas.width  = CARD_W;
    canvas.height = CARD_H;
    const ctx = canvas.getContext("2d")!;

    // 1. Background PNG
    await new Promise<void>((resolve, reject) => {
      const bg = new Image();
      bg.onload  = () => { ctx.drawImage(bg, 0, 0, CARD_W, CARD_H); resolve(); };
      bg.onerror = reject;
      bg.src = "/tum-bg.png";
    });

    // 2. Photo clipped to circle
    if (photoSrc) {
      const es = CARD_W / PREVIEW_W; // export scale
      const cx = CIRCLE_CX * CARD_W;
      const cy = CIRCLE_CY * CARD_H;
      const cr = CIRCLE_R  * CARD_W;
      await new Promise<void>(resolve => {
        const img = new Image();
        img.onload = () => {
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, cr, 0, Math.PI * 2);
          ctx.clip();
          const iw = img.width  * photoScale * es;
          const ih = img.height * photoScale * es;
          ctx.drawImage(img,
            cx + photoX * es - iw / 2,
            cy + photoY * es - ih / 2,
            iw, ih);
          ctx.restore();
          resolve();
        };
        img.src = photoSrc;
      });
    }

    // 3. Name — above "I WILL ATTEND" (y=360px on canvas)
    if (name) {
      const fs   = NAME_FS * CARD_H;
      const maxW = MAX_TEXT_W_FRAC * CARD_W;
      ctx.font         = `900 ${fs}px Arial, sans-serif`;
      ctx.fillStyle    = "#ffffff";
      ctx.textBaseline = "alphabetic";
      const words = name.toUpperCase().split(" ");
      let line = "";
      let y    = NAME_Y * CARD_H;
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, NAME_X * CARD_W, y);
          line = word;
          y += fs * 1.05;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, NAME_X * CARD_W, y);
    }

    // 4. Profession — below "Munich" (y≈562px), left of circle
    if (role) {
      const fs = PROF_FS * CARD_H;
      ctx.font         = `bold ${fs}px Arial, sans-serif`;
      ctx.fillStyle    = "#ffffff";
      ctx.textBaseline = "alphabetic";
      role.split("\n").forEach((line, i) => {
        ctx.fillText(line, PROF_X * CARD_W, PROF_Y * CARD_H + i * fs * 1.4);
      });
    }

    const link = document.createElement("a");
    link.href     = canvas.toDataURL("image/png");
    link.download = `tum-blockchain-26-${(name || "attendee").replace(/\s+/g, "-").toLowerCase()}.png`;
    link.click();
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <main className="min-h-screen bg-[#0e0008] text-white flex flex-col items-center py-8 px-4">

      <div className="flex flex-col lg:flex-row gap-10 items-start justify-center w-full max-w-5xl mb-16">

        {/* ── Card preview ── */}
        <div
          className="relative shrink-0 select-none overflow-hidden"
          style={{ width: PREVIEW_W, height: PREVIEW_H }}
        >
          {/* Background — exact PNG, no changes */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/tum-bg.png"
            alt=""
            className="absolute inset-0 w-full h-full"
            draggable={false}
          />

          {/* Name overlay — above "I WILL ATTEND" */}
          {name && (
            <div
              className="absolute text-white font-black leading-none tracking-wide uppercase"
              style={{
                left:       NAME_X * PREVIEW_W,
                top:        (NAME_Y - NAME_FS * (CARD_H / CARD_W) * 0.82) * PREVIEW_H,
                fontSize:   NAME_FS * CARD_H * sc,
                maxWidth:   MAX_TEXT_W_FRAC * PREVIEW_W,
                lineHeight: 1.02,
              }}
            >
              {name}
            </div>
          )}

          {/* Profession overlay — below "Munich - House of Communication" */}
          {role && (
            <div
              className="absolute text-white font-bold whitespace-pre-line"
              style={{
                left:     PROF_X * PREVIEW_W,
                top:      (PROF_Y - PROF_FS * 0.82) * PREVIEW_H,
                fontSize: PROF_FS * CARD_H * sc,
                maxWidth: MAX_TEXT_W_FRAC * PREVIEW_W,
                lineHeight: 1.4,
              }}
            >
              {role}
            </div>
          )}

          {/* Photo circle — drag to reposition, scroll to zoom */}
          <div
            className="absolute rounded-full overflow-hidden cursor-grab active:cursor-grabbing"
            style={{
              width:  circleR * 2,
              height: circleR * 2,
              left:   circleX - circleR,
              top:    circleY - circleR,
              background: "transparent",
            }}
            onMouseDown={onMouseDown}
            onTouchStart={onTouchStart}
            onWheel={onWheel}
          >
            {photoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoSrc}
                alt="Your photo"
                draggable={false}
                style={{
                  position:        "absolute",
                  width:           "100%",
                  height:          "100%",
                  objectFit:       "cover",
                  transform:       `translate(${photoX}px,${photoY}px) scale(${photoScale})`,
                  transformOrigin: "center center",
                  pointerEvents:   "none",
                  userSelect:      "none",
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white/30 text-sm pointer-events-none">
                ＋ photo
              </div>
            )}
          </div>
        </div>

        {/* ── Controls ── */}
        <div className="flex flex-col gap-5 w-full max-w-xs pt-2">

          <div>
            <label className="block text-xs uppercase tracking-widest text-gray-400 mb-1">
              Name
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Ada Lovelace"
              className="w-full bg-[#2a1020] border border-[#4a2040] rounded-lg px-4 py-2 text-white text-lg font-bold placeholder-gray-600 focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-gray-400 mb-1">
              Role / Affiliation
            </label>
            <textarea
              value={role}
              onChange={e => setRole(e.target.value)}
              placeholder={"Blockchain Researcher\nTU Munich"}
              rows={3}
              className="w-full bg-[#2a1020] border border-[#4a2040] rounded-lg px-4 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 resize-none"
            />
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={removeBg}
              onChange={e => setRemoveBg(e.target.checked)}
              className="w-4 h-4 accent-orange-500"
            />
            <span className="text-sm text-gray-300">Remove photo background</span>
          </label>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            className="w-full bg-white text-black font-semibold py-2.5 rounded-xl hover:opacity-90 transition disabled:opacity-50"
          >
            {loading ? "Removing background…" : photoSrc ? "Change photo" : "Upload your photo"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onFileChange}
          />

          {photoSrc && (
            <p className="text-xs text-gray-500 text-center -mt-3">
              Drag to reposition · Scroll to zoom
            </p>
          )}

          <button
            onClick={download}
            className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-3 rounded-xl transition"
          >
            Download card
          </button>
        </div>
      </div>

      {/* ── Navigation Cards ── */}
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 pb-12 border-t border-[#4a2040] pt-12">
        <Link 
          href="/certificates"
          className="group bg-[#1a0510] border border-[#4a2040] rounded-xl p-8 hover:bg-[#2a1020] hover:-translate-y-2 hover:shadow-[0_8px_30px_rgb(234,88,12,0.15)] transition-all duration-300 ease-out"
        >
          <h2 className="text-2xl font-bold text-orange-500 mb-3 group-hover:text-orange-400 transition-colors">
            Get Certificate &rarr;
          </h2>
          <p className="text-gray-400 leading-relaxed">
            Check your eligibility and download your personalized Web3 Talents certificate.
          </p>
        </Link>

        <Link 
          href="/admin"
          className="group bg-[#1a0510] border border-[#4a2040] rounded-xl p-8 hover:bg-[#2a1020] hover:-translate-y-2 hover:shadow-[0_8px_30px_rgb(255,255,255,0.07)] transition-all duration-300 ease-out"
        >
          <h2 className="text-2xl font-bold text-white mb-3 group-hover:text-gray-200 transition-colors">
            Admin Portal &rarr;
          </h2>
          <p className="text-gray-400 leading-relaxed">
            Secure login for staff to manage cohort data and upload eligibility rosters.
          </p>
        </Link>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </main>
  );
}