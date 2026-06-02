"use client";

import { signIn, signOut } from "next-auth/react";

export default function LoginButton({ isLogout = false }: { isLogout?: boolean }) {
  if (isLogout) {
    return (
      <button 
        onClick={() => signOut()} 
        className="bg-[#2a1020] border border-[#4a2040] hover:bg-[#4a2040] text-gray-300 px-4 py-2 rounded transition"
      >
        Sign Out
      </button>
    );
  }

  return (
    <button 
      onClick={() => signIn("google")} 
      className="bg-white text-black font-bold px-6 py-3 rounded-xl hover:bg-gray-200 transition w-full"
    >
      Sign In with Google
    </button>
  );
}