"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, Loader2, AlertCircle } from "lucide-react";
import axios from "axios";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // 1. Call API
      const res = await axios.post('/api/auth/login', { email, password });

      if (res.data.success) {
        // 2. Set Cookie for Middleware (valid for 1 day)
        // Note: In a production app, it's safer to set this HttpOnly from the API response header.
        // For this prototype, document.cookie is sufficient.
        document.cookie = `auth_token=true; path=/; max-age=86400; SameSite=Strict`;
        
        // 3. Store User Info for UI
        localStorage.setItem('userEmail', res.data.user.email);
        localStorage.setItem('userName', res.data.user.name);
        localStorage.setItem('userRole', res.data.user.role);
        
        // 4. Redirect
        router.push('/dashboard');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || "Invalid email or password.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-100 font-sans">
      {/* Left Pane */}
      <div className="hidden lg:flex w-1/2 items-center justify-center bg-[#F59B05]">
        <div className="text-center text-white p-12">
          <div className="mb-6 bg-white w-24 h-24 rounded-2xl mx-auto flex items-center justify-center shadow-lg">
            <span className="text-5xl font-extrabold text-[#F59B05]">A</span>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight">Archbridge Capital</h1>
          <p className="mt-4 text-xl opacity-90 font-medium">Internal Document Portal</p>
        </div>
      </div>

      {/* Right Pane */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white lg:bg-gray-50">
        <div className="w-full max-w-md bg-white p-10 rounded-2xl shadow-xl border border-gray-100">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-gray-800">Welcome Back</h2>
            <p className="text-gray-500 mt-2">Please enter your details to sign in</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            {error && (
                <div className="bg-red-50 text-red-600 text-sm p-4 rounded-lg border border-red-200 flex items-center gap-2">
                    <AlertCircle size={16} /> {error}
                </div>
            )}

            <div className="space-y-4">
              <div className="relative group">
                  <Mail className="absolute left-3 top-3.5 text-gray-400 group-focus-within:text-[#F59B05]" size={20} />
                  <input type="email" placeholder="Email address" required value={email} onChange={e => setEmail(e.target.value)} 
                      className="w-full pl-10 p-3.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#F59B05] outline-none transition bg-gray-50 focus:bg-white"/>
              </div>
              <div className="relative group">
                  <Lock className="absolute left-3 top-3.5 text-gray-400 group-focus-within:text-[#F59B05]" size={20} />
                  <input type="password" placeholder="Password" required value={password} onChange={e => setPassword(e.target.value)} 
                      className="w-full pl-10 p-3.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#F59B05] outline-none transition bg-gray-50 focus:bg-white"/>
              </div>
            </div>

            <button type="submit" disabled={loading} className="w-full py-3.5 bg-[#F59B05] text-white font-bold rounded-lg hover:bg-[#d48604] transition-all disabled:opacity-70 flex justify-center items-center gap-2">
                {loading ? <><Loader2 className="animate-spin" size={20}/> Signing in...</> : "Sign In"}
            </button>
          </form>
          <div className="mt-8 text-center text-xs text-gray-400 border-t pt-6">&copy; 2025 Archbridge Capital Pvt Ltd.</div>
        </div>
      </div>
    </div>
  );
}