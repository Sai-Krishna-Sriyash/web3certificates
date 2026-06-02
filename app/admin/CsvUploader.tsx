"use client";

import { useState } from "react";
import Papa from "papaparse";
import { supabase } from "@/lib/supabase";

export default function CsvUploader() {
  const [status, setStatus] = useState<
    "idle" | "parsing" | "uploading" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setStatus("parsing");
    setMessage("Reading file...");

    Papa.parse(file, {
      header: true, // Assumes your CSV has a header row (e.g., "Name")
      skipEmptyLines: true,
      complete: async (results) => {
        setStatus("uploading");
        setMessage(
          `Found ${results.data.length} students. Sending to database...`,
        );

        // Map the CSV rows to match our Supabase table structure
        // This looks at the first column of the CSV, regardless of what the header is named
        const rowsToInsert = results.data.map((row: any) => {
          const firstColumnValue = Object.values(row)[0];
          return { full_name: String(firstColumnValue).trim() };
        });

        // Bulk insert into Supabase
        const { error } = await supabase
          .from("web3_talents")
          .insert(rowsToInsert);

        if (error) {
          setStatus("error");
          setMessage(`Database Error: ${error.message}`);
        } else {
          setStatus("success");
          setMessage(
            `Successfully added ${rowsToInsert.length} students to the database!`,
          );
        }
      },
      error: (error) => {
        setStatus("error");
        setMessage(`Failed to parse CSV: ${error.message}`);
      },
    });
  };

  return (
    <div className="border-2 border-dashed border-[#4a2040] rounded-xl p-12 text-center bg-[#2a1020]/30 transition-all">
      <h3 className="text-xl font-bold mb-2">Upload Student Cohort</h3>
      <p className="text-gray-400 mb-8">
        Upload the Web3 Talents spreadsheet (.csv) to automatically populate the
        Supabase database.
      </p>

      {status === "idle" && (
        <input
          type="file"
          accept=".csv"
          onChange={handleFileUpload}
          className="text-sm text-gray-400 
            file:mr-4 file:py-3 file:px-6 
            file:rounded-xl file:border-0 
            file:text-sm file:font-bold 
            file:bg-orange-600 file:text-white 
            hover:file:bg-orange-500 cursor-pointer transition"
        />
      )}

      {status === "parsing" || status === "uploading" ? (
        <div className="text-orange-500 font-bold animate-pulse">{message}</div>
      ) : null}

      {status === "success" && (
        <div className="text-green-400 font-bold p-4 bg-green-900/30 rounded-lg border border-green-500/50">
          {message}
        </div>
      )}

      {status === "error" && (
        <div className="text-red-400 font-bold p-4 bg-red-900/30 rounded-lg border border-red-500/50">
          {message}
        </div>
      )}
    </div>
  );
}
