import { getServerSession } from "next-auth/next";
import { authOptions } from "../api/auth/[...nextauth]/route";
import LoginButton from "./LoginButton";
import CsvUploader from "./CsvUploader";
import Link from "next/link";

export default async function AdminDashboard() {
  const session = await getServerSession(authOptions);

  if (!session) {
    return (
      <main className="min-h-screen bg-[#0e0008] text-white flex flex-col items-center justify-center p-4 relative">
        <Link 
          href="/" 
          className="absolute top-8 left-8 md:top-12 md:left-12 text-gray-500 hover:text-orange-500 transition-colors font-bold text-sm uppercase tracking-widest flex items-center gap-2"
        >
          &larr; Back
        </Link>

        <div className="bg-[#1a0510] border border-[#4a2040] p-8 rounded-xl max-w-md w-full text-center shadow-2xl">
          <h1 className="text-3xl font-black uppercase tracking-wide mb-2">Admin Portal</h1>
          <p className="text-gray-400 mb-8">Restricted access. Please log in to continue.</p>
          <LoginButton />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0e0008] text-white p-4 md:p-12 relative">
      <Link 
        href="/" 
        className="absolute top-8 left-8 md:top-12 md:left-12 text-gray-500 hover:text-orange-500 transition-colors font-bold text-sm uppercase tracking-widest flex items-center gap-2"
      >
        &larr; Back
      </Link>
      
      <div className="max-w-4xl mx-auto bg-[#1a0510] border border-[#4a2040] p-8 rounded-xl shadow-2xl mt-16 md:mt-8">
        
        <div className="flex justify-between items-center mb-8 border-b border-[#4a2040] pb-6">
          <h1 className="text-3xl font-black uppercase tracking-wide">Admin Dashboard</h1>
          <div className="flex items-center gap-4">
            <span className="text-orange-500 text-sm font-bold">{session.user?.email}</span>
            <LoginButton isLogout />
          </div>
        </div>
        
        <CsvUploader />

      </div>
    </main>
  );
}