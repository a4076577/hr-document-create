"use client";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Save, RefreshCw, User, FileText, AlertCircle } from "lucide-react";
import axios from "axios";

// Helper for ordinal date (e.g. 1st January 2026)
const getOrdinalDate = (dateString: string) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const day = date.getDate();
  const month = date.toLocaleString('en-GB', { month: 'long' });
  const year = date.getFullYear();
  const j = day % 10, k = day % 100;
  let suffix = "th";
  if (j === 1 && k !== 11) suffix = "st";
  else if (j === 2 && k !== 12) suffix = "nd";
  else if (j === 3 && k !== 13) suffix = "rd";
  return `${day}${suffix} ${month} ${year}`;
};

// Helper to convert DD/MM/YYYY back to YYYY-MM-DD for input fields
const convertToInputDate = (dateStr: string) => {
    if (!dateStr) return '';
    if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) return dateStr;
    if (dateStr.includes('/')) {
        const [d, m, y] = dateStr.split('/');
        return `${y}-${m}-${d}`;
    }
    return '';
};

function GenerateRelievingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editRef = searchParams.get('edit');

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  const [formData, setFormData] = useState({
    ref_no: 'ACPL:',
    date: new Date().toISOString().split('T')[0],
    name_prf: 'Mr.', 
    name: '', 
    father_name_prf: 'Mr.',
    father_name: '',
    location: 'Gurugram', 
    hr_name: 'Komal',
    desigination: 'Branch Relationship officer', 
    custom_designation: '', 
    start_date: '',
    end_date: ''
  });

  // --- 1. EDIT MODE: FETCH DATA ---
  useEffect(() => {
    if (editRef) {
        setFetching(true);
        axios.get(`/api/documents?ref_no=${editRef}`)
            .then(res => {
                const data = res.data;
                if (data && data.form_data) {
                    setFormData(prev => {
                        const newData = { ...prev, ...data.form_data, ref_no: data.ref_no };
                        
                        // Recover Main Date
                        if (data.form_data.raw_date) newData.date = data.form_data.raw_date;
                        else if (data.form_data.date) newData.date = convertToInputDate(data.form_data.date);

                        // Recover Start/End Dates
                        if (data.form_data.raw_start_date) newData.start_date = data.form_data.raw_start_date;
                        if (data.form_data.raw_end_date) newData.end_date = data.form_data.raw_end_date;
                        
                        return newData;
                    });
                }
            })
            .catch(err => console.error("Failed to load edit data", err))
            .finally(() => setFetching(false));
    }
  }, [editRef]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleGenerate = async () => {
    if (!formData.name || !formData.start_date || !formData.end_date) {
        alert("Please fill in all required fields.");
        return;
    }
    setLoading(true);

    const finalDesignation = formData.desigination === 'Enter manually' ? formData.custom_designation : formData.desigination;
    
    // Formatting Dates
    const formattedDate = new Date(formData.date).toLocaleDateString('en-GB'); 
    const formattedStart = getOrdinalDate(formData.start_date);
    const formattedEnd = getOrdinalDate(formData.end_date);

    try {
      await axios.post('/api/generate', {
        type: 'Relieving Letter',
        ...formData,
        // Raw dates for future editing
        raw_date: formData.date,
        raw_start_date: formData.start_date,
        raw_end_date: formData.end_date,
        // Formatted dates for Template
        date: formattedDate,
        start: formattedStart,
        end: formattedEnd,
        desigination: finalDesignation,
      });

      alert(editRef ? 'New version generated successfully!' : 'Relieving Letter generated successfully!');
      router.push('/dashboard');
    } catch (err) {
      console.error(err);
      alert('Error generating document. Please check console.');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="flex h-screen items-center justify-center">Loading document data...</div>;

  return (
    <div className="flex flex-col h-screen bg-gray-100 font-sans text-gray-900">
      <header className="bg-white shadow-sm border-b border-gray-200 h-16 flex-none z-30 relative">
        <div className="max-w-full px-6 h-full flex justify-between items-center">
            <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded bg-[#F59B05] flex items-center justify-center text-white font-bold">A</div>
                <span className="text-xl font-bold text-gray-800">Archbridge Capital</span>
            </div>
             <div className="flex items-center gap-2 text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                <User size={18} />
                <span className="text-sm font-medium">Manager</span>
            </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* CENTERED FORM */}
        <div className="w-full max-w-4xl mx-auto bg-white border-l border-r flex flex-col h-full overflow-y-auto shadow-xl z-10">
          <div className="p-4 border-b flex items-center gap-3 sticky top-0 bg-white z-20">
            <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-full transition"><ChevronLeft className="text-gray-600"/></button>
            <div>
              <h2 className="font-bold text-xl text-gray-800">
                {editRef ? 'Update Relieving Letter' : 'New Relieving Letter'}
              </h2>
              <p className="text-xs text-gray-500 flex items-center gap-1">
                <FileText size={10} /> {editRef ? `Creating new version for ${editRef}` : 'Generates single Relieving Letter document'}
              </p>
            </div>
          </div>

          <div className="p-8 space-y-8">
              {editRef && (
                  <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded flex items-center gap-2 text-sm">
                      <AlertCircle size={16}/>
                      <span>You are editing <strong>{editRef}</strong>. Saving will create a new version history.</span>
                  </div>
              )}

              {/* 1. Employee Details */}
              <section>
                <h3 className="text-sm font-bold text-[#F59B05] uppercase mb-4 border-b pb-2">Employee Details</h3>
                
                <div className="grid grid-cols-12 gap-4 mb-4">
                    <div className="col-span-3">
                      <label className="text-xs text-gray-500 mb-1 block">Prefix</label>
                      <select name="name_prf" value={formData.name_prf} onChange={handleChange} className="w-full p-2 border rounded bg-gray-50">
                          <option>Mr.</option><option>Ms.</option><option>Mrs.</option>
                      </select>
                    </div>
                    <div className="col-span-9">
                      <label className="text-xs text-gray-500 mb-1 block">Full Name</label>
                      <input name="name" value={formData.name} onChange={handleChange} className="w-full p-2 border rounded focus:ring-2 focus:ring-[#F59B05] outline-none"/>
                    </div>
                </div>

                <div className="grid grid-cols-12 gap-4">
                    <div className="col-span-3">
                      <label className="text-xs text-gray-500 mb-1 block">Father's Prefix</label>
                      <select name="father_name_prf" value={formData.father_name_prf} onChange={handleChange} className="w-full p-2 border rounded bg-gray-50">
                          <option>Mr.</option><option>Late</option><option>Dr.</option>
                      </select>
                    </div>
                    <div className="col-span-9">
                      <label className="text-xs text-gray-500 mb-1 block">Father's Name</label>
                      <input name="father_name" value={formData.father_name} onChange={handleChange} className="w-full p-2 border rounded focus:ring-2 focus:ring-[#F59B05] outline-none"/>
                    </div>
                </div>
              </section>

              {/* 2. Document Details */}
              <section>
                <h3 className="text-sm font-bold text-[#F59B05] uppercase mb-4 border-b pb-2">Employment & Document Details</h3>
                
                <div className="grid grid-cols-2 gap-6 mb-4">
                    <div>
                      <label className="text-xs text-gray-500 mb-1 block">Ref No</label>
                      <input name="ref_no" value={formData.ref_no} onChange={handleChange} readOnly={!!editRef} className={`w-full p-2 border rounded ${editRef ? 'bg-gray-100 cursor-not-allowed' : ''}`}/>
                    </div>
                    <div>
                      <label className="text-xs text-gray-500 mb-1 block">Document Date</label>
                      <input type="date" name="date" value={formData.date} onChange={handleChange} className="w-full p-2 border rounded"/>
                    </div>
                </div>

                <div className="mb-4">
                    <label className="text-xs text-gray-500 mb-1 block">Designation</label>
                    <select name="desigination" value={formData.desigination} onChange={handleChange} className="w-full p-2 border rounded bg-gray-50">
                          <option>Branch Relationship officer</option>
                          <option>Senior Branch Relationship officer</option>
                          <option>Branch manager</option>
                          <option>Senior Branch manager</option>
                          <option>Branch credit manager</option>
                          <option value="Enter manually">Enter manually...</option>
                    </select>
                    {formData.desigination === 'Enter manually' && (
                        <input name="custom_designation" value={formData.custom_designation} onChange={handleChange} placeholder="Type Designation" className="w-full p-2 border rounded mt-2 text-sm bg-blue-50"/>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="text-xs text-gray-500 mb-1 block">Start Date (Joining)</label>
                      <input type="date" name="start_date" value={formData.start_date} onChange={handleChange} className="w-full p-2 border rounded"/>
                    </div>
                    <div>
                      <label className="text-xs text-gray-500 mb-1 block">End Date (Relieving)</label>
                      <input type="date" name="end_date" value={formData.end_date} onChange={handleChange} className="w-full p-2 border rounded"/>
                    </div>
                </div>
              </section>
              
              <button onClick={handleGenerate} disabled={loading} className="w-full bg-gray-900 text-white py-4 rounded-lg flex justify-center items-center gap-2 text-lg font-bold hover:bg-black transition shadow-lg mt-8">
                  {loading ? <><RefreshCw className="animate-spin" size={20}/> Processing...</> : <><Save size={20}/> {editRef ? 'Save New Version' : 'Generate Relieving Letter'}</>}
              </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function GenerateRelieving() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <GenerateRelievingContent />
    </Suspense>
  );
}