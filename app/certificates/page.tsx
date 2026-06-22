"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";

export default function CertificatePage() {
  const [searchName, setSearchName] = useState("");
  const [type, setType] = useState<"student" | "mentor">("student");
  const [status, setStatus] = useState<
    "idle" | "loading" | "found" | "not_found" | "generating"
  >("idle");
  // We need to store the exact name from the database to put on the certificate,
  // not just what they typed (to fix any weird capitalization they used)
  const [verifiedName, setVerifiedName] = useState("");

  const checkEligibility = async () => {
    if (!searchName.trim()) return;
    setStatus("loading");

    const table = type === "mentor" ? "web3_mentors" : "web3_talents";

    const { data, error } = await supabase
      .from(table)
      .select("*")
      .ilike("full_name", searchName.trim())
      .limit(1) // 👉 Fix 1: If there are duplicates, just grab the first one
      .maybeSingle(); // 👉 Fix 2: If nothing is found, return gracefully instead of crashing
    console.log("SUPABASE ERROR:", error, "DATA:", data);
    if (error || !data) {
      setStatus("not_found");
    } else {
      setVerifiedName(data.full_name);
      setStatus("found");
    }
  };

  const downloadCertificate = async () => {
    setStatus("generating");

    try {
      const response = await fetch("/api/generate-certificate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: verifiedName, type }),
      });

      if (!response.ok) throw new Error("Failed to generate");

      // Convert the response to a hidden downloadable link
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const filePrefix = type === "mentor" ? "Web3_Mentor" : "Web3_Talents";
      link.download = `${filePrefix}_${verifiedName.replace(/\s+/g, "_")}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();

      setStatus("found"); // Reset button state
    } catch (error) {
      alert(
        "Something went wrong generating your certificate. Please contact an admin.",
      );
      setStatus("found");
    }
  };

  return (
    <main className="min-h-screen bg-[#0e0008] text-white flex flex-col items-center justify-center py-12 px-4">
      {/* ── Back Button ── */}
      <Link
        href="/"
        className="absolute top-8 left-8 md:top-12 md:left-12 text-gray-500 hover:text-orange-500 transition-colors font-bold text-sm uppercase tracking-widest flex items-center gap-2"
      >
        &larr; Back
      </Link>
      <div className="max-w-md w-full bg-[#1a0510] p-8 rounded-xl border border-[#4a2040] shadow-2xl">
        <h1 className="text-3xl font-black mb-2 text-center tracking-wide uppercase">
          {type === "mentor" ? "Web3 Mentors" : "Web3 Talents"}
        </h1>
        <h2 className="text-lg text-orange-500 font-bold mb-8 text-center uppercase tracking-widest">
          Certificate Portal
        </h2>

        {/* ── Type Toggle ── */}
        <div className="flex bg-[#2a1020] p-1 rounded-lg mb-8 border border-[#4a2040]">
          <button
            onClick={() => {
              setType("student");
              setStatus("idle");
            }}
            className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-md transition ${type === "student" ? "bg-orange-600 text-white" : "text-gray-400 hover:text-white"}`}
          >
            Student
          </button>
          <button
            onClick={() => {
              setType("mentor");
              setStatus("idle");
            }}
            className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-md transition ${type === "mentor" ? "bg-orange-600 text-white" : "text-gray-400 hover:text-white"}`}
          >
            Mentor
          </button>
        </div>

        <div className="flex flex-col gap-5">
          <input
            type="text"
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
            placeholder={`Enter your ${type === "mentor" ? "Mentor" : "Full"} Name`}
            disabled={status === "found" || status === "generating"}
            className="w-full bg-[#2a1020] border border-[#4a2040] rounded-lg px-4 py-3 text-white focus:outline-none focus:border-orange-500 disabled:opacity-50"
          />

          {status !== "found" && status !== "generating" ? (
            <button
              onClick={checkEligibility}
              disabled={status === "loading"}
              className="w-full bg-white text-black hover:bg-gray-200 font-bold py-3 rounded-xl transition disabled:opacity-50"
            >
              {status === "loading" ? "Searching..." : "Check Eligibility"}
            </button>
          ) : (
            <button
              onClick={downloadCertificate}
              disabled={status === "generating"}
              className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-3 rounded-xl transition disabled:opacity-50"
            >
              {status === "generating"
                ? "Generating PDF..."
                : "Download Certificate"}
            </button>
          )}

          {status === "not_found" && (
            <div className="p-4 bg-red-900/30 border border-red-500/50 rounded-lg text-red-200 text-center text-sm">
              No matching record found. Please ensure your name matches the
              registration exactly.
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
