"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { Search, Plus, FileText, Download, History, Edit, FileCheck, X, Clock } from "lucide-react";
import axios from "axios";

export default function Dashboard() {
  const router = useRouter();
  const [docs, setDocs] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // History Modal State
  const [historyRef, setHistoryRef] = useState<string | null>(null);
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const fetchDocs = async () => {
    try {
      const res = await axios.get(`/api/documents?search=${search}`);
      setDocs(res.data);
    } catch (err) { console.error(err); } 
    finally { setLoading(false); }
  };

  const fetchHistory = async (ref_no: string) => {
    setHistoryRef(ref_no);
    setLoadingHistory(true);
    try {
        const res = await axios.get(`/api/history?ref_no=${ref_no}`);
        setHistoryData(res.data);
    } catch (err) { console.error(err); }
    finally { setLoadingHistory(false); }
  };

  const closeHistory = () => {
      setHistoryRef(null);
      setHistoryData([]);
  };

  useEffect(() => { fetchDocs(); }, [search]);

  return (
    <div className="min-h-screen bg-gray-50 relative">
      <Navbar user="Manager" />
      <main className="max-w-7xl mx-auto px-4 py-8">
        
        {/* Header Actions */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <div className="flex gap-3">
             <button onClick={() => router.push('/generate/offer')} className="flex items-center gap-2 px-4 py-2 bg-[#F59B05] text-white rounded hover:bg-[#d48604]">
               <Plus size={18} /> New Offer Package
             </button>
             <button onClick={() => router.push('/generate/relieving')} className="flex items-center gap-2 px-4 py-2 bg-gray-800 text-white rounded hover:bg-gray-700">
               <Plus size={18} /> New Relieving Letter
             </button>
          </div>
        </div>

        {/* Search */}
        <div className="bg-white p-4 rounded-lg shadow-sm border mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input type="text" placeholder="Search by Name or Ref No..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border rounded focus:outline-none focus:border-[#F59B05]" />
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow border overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Document</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Candidate</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Generated Files (Latest)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? <tr><td colSpan={4} className="p-4 text-center">Loading...</td></tr> : docs.map((doc) => (
                <tr key={doc.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                        <span className="flex items-center gap-2 font-medium text-gray-900">
                            {doc.document_type === 'Offer Package' ? <FileText size={16} className="text-blue-500"/> : <FileCheck size={16} className="text-green-500"/>}
                            {doc.document_type}
                        </span>
                        <span className="text-xs text-gray-500">{doc.ref_no}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium">{doc.candidate_name}</div>
                    <div className="text-xs text-gray-500">{new Date(doc.document_date).toLocaleDateString()}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-2 items-start">
                        {/* 1. Appointment/Offer Letter */}
                        {(doc.file_path_offer || doc.file_path) && (
                            <a href={doc.file_path_offer || doc.file_path} download className="text-xs flex items-center gap-1 text-blue-600 hover:underline bg-blue-50 px-2 py-1 rounded border border-blue-100">
                                <Download size={12}/> {doc.document_type === 'Offer Package' ? 'Offer Letter' : 'Relieving Letter'}
                            </a>
                        )}
                        {/* 2. Letter of Intent (Offer Package Only) */}
                        {doc.file_path_loi && (
                            <a href={doc.file_path_loi} download className="text-xs flex items-center gap-1 text-purple-600 hover:underline bg-purple-50 px-2 py-1 rounded border border-purple-100">
                                <Download size={12}/> Letter of Intent
                            </a>
                        )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                        <span className="text-xs font-bold bg-gray-200 px-2 py-0.5 rounded text-gray-700">v{doc.version}</span>
                        <button 
                            onClick={() => router.push(`/generate/${doc.document_type === 'Relieving Letter' ? 'relieving' : 'offer'}?edit=${doc.ref_no}`)}
                            className="text-gray-500 hover:text-black" title="Update / Create New Version">
                            <Edit size={16}/>
                        </button>
                        <button 
                            onClick={() => fetchHistory(doc.ref_no)}
                            className="text-gray-400 hover:text-gray-600" title="View History">
                            <History size={16}/>
                        </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      {/* HISTORY MODAL */}
      {historyRef && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-6 relative m-4">
                <button onClick={closeHistory} className="absolute top-4 right-4 text-gray-500 hover:text-gray-800"><X size={20}/></button>
                <div className="mb-4 pb-2 border-b">
                    <h2 className="text-xl font-bold flex items-center gap-2"><Clock className="text-[#F59B05]"/> Version History</h2>
                    <p className="text-sm text-gray-500">Ref No: {historyRef}</p>
                </div>
                
                {loadingHistory ? (
                    <div className="text-center py-8">Loading history...</div>
                ) : historyData.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">No previous versions found.</div>
                ) : (
                    <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                        {historyData.map((ver: any) => (
                            <div key={ver.version} className="bg-gray-50 p-4 rounded border flex justify-between items-center">
                                <div>
                                    <span className="font-bold text-gray-800">Version {ver.version}</span>
                                    <div className="text-xs text-gray-500">{new Date(ver.created_at).toLocaleString()}</div>
                                </div>
                                <div className="flex gap-2">
                                     {/* Offer / Relieving */}
                                     {ver.file_path_offer && (
                                        <a href={ver.file_path_offer} download className="text-xs bg-white border px-2 py-1 rounded hover:bg-gray-100 text-blue-600">
                                            {ver.file_path_loi ? 'Offer Letter' : 'Document'}
                                        </a>
                                     )}
                                     {/* LOI */}
                                     {ver.file_path_loi && (
                                        <a href={ver.file_path_loi} download className="text-xs bg-white border px-2 py-1 rounded hover:bg-gray-100 text-purple-600">
                                            Letter of Intent
                                        </a>
                                     )}
                                     {ver.file_path_relieving && (
                                         <a href={ver.file_path_relieving} download className="text-xs bg-white border px-2 py-1 rounded hover:bg-gray-100 text-green-600">
                                            Relieving Letter
                                         </a>
                                     )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
      )}
    </div>
  );
}