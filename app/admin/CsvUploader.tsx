"use client";

import { useState } from "react";
import Papa from "papaparse";
import { supabase } from "@/lib/supabase";

export default function CsvUploader() {
  const [targetTable, setTargetTable] = useState<"web3_talents" | "web3_mentors">("web3_talents");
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
        const entityName = targetTable === "web3_talents" ? "students" : "mentors";
        setMessage(
          `Found ${results.data.length} ${entityName}. Sending to database...`,
        );

        // Map the CSV rows to match our Supabase table structure
        // This looks at the first column of the CSV, regardless of what the header is named
        const rowsToInsert = results.data.map((row: any) => {
          const firstColumnValue = Object.values(row)[0];
          return { full_name: String(firstColumnValue).trim() };
        });

        // Bulk insert into Supabase
        const { error } = await supabase
          .from(targetTable)
          .insert(rowsToInsert);

        if (error) {
          setStatus("error");
          setMessage(`Database Error: ${error.message}`);
        } else {
          setStatus("success");
          setMessage(
            `Successfully added ${rowsToInsert.length} ${entityName} to the database!`,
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
      <h3 className="text-xl font-bold mb-2">Upload Data</h3>
      <p className="text-gray-400 mb-8">
        Upload the spreadsheet (.csv) to automatically populate the
        Supabase database.
      </p>

      <div className="mb-8 max-w-xs mx-auto">
        <label className="block text-xs font-bold uppercase tracking-widest text-orange-500 mb-2">
          Target Database Table
        </label>
        <select 
          value={targetTable}
          onChange={(e) => setTargetTable(e.target.value as any)}
          className="w-full bg-[#1a0510] border border-[#4a2040] rounded-lg px-4 py-3 text-white focus:outline-none focus:border-orange-500 cursor-pointer"
        >
          <option value="web3_talents">Student Cohort</option>
          <option value="web3_mentors">Mentor Roster</option>
        </select>
      </div>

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
