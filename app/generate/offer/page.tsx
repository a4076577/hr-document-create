"use client";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Save, Calculator, RefreshCw, User, FileText, AlertCircle } from "lucide-react";
import axios from "axios";
import { calculateSalary, formatCurrency, SalaryBreakdown } from "@/utils/salaryCalculator";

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
    // If already YYYY-MM-DD
    if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) return dateStr;
    // If DD/MM/YYYY
    if (dateStr.includes('/')) {
        const [d, m, y] = dateStr.split('/');
        return `${y}-${m}-${d}`;
    }
    return '';
};

function GenerateOfferContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editRef = searchParams.get('edit');

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [salaryMode, setSalaryMode] = useState<'monthly' | 'annually'>('monthly');
  const [hasConveyance, setHasConveyance] = useState(false);
  const [salary, setSalary] = useState<SalaryBreakdown | null>(null);

  const [formData, setFormData] = useState({
    ref_no: 'ACPL:HO:25-26:',
    date: new Date().toISOString().split('T')[0],
    name_prf: 'Mr.', name: '', location: '', hr_name: 'Komal',
    desigination: 'Branch Relationship officer', custom_designation: '', 
    department: 'Business Development', custom_department: '',
    band: '1a', custom_band: '',
    doj: '', ctc: ''
  });

  // --- 1. EDIT MODE: FETCH DATA ---
  useEffect(() => {
    if (editRef) {
        setFetching(true);
        axios.get(`/api/documents?ref_no=${editRef}`)
            .then(res => {
                const data = res.data;
                if (data && data.form_data) {
                    // 1. Merge basic fields
                    setFormData(prev => {
                        const newData = { ...prev, ...data.form_data, ref_no: data.ref_no };
                        
                        // 2. Intelligent Date Recovery
                        // Priority A: Raw Date saved in form_data
                        if (data.form_data.raw_date) newData.date = data.form_data.raw_date;
                        // Priority B: Convert formatted date
                        else if (data.form_data.date) newData.date = convertToInputDate(data.form_data.date);

                        // Priority A: Raw DOJ saved in form_data
                        if (data.form_data.raw_doj) newData.doj = data.form_data.raw_doj;
                        
                        return newData;
                    });

                    // 3. Recover Salary & Checkbox
                    if (data.form_data.salaryData) {
                        setSalary(data.form_data.salaryData);
                        // Fix for Conveyance Checkbox
                        if (Number(data.form_data.salaryData.con_month) > 0) {
                            setHasConveyance(true);
                        } else {
                            setHasConveyance(false);
                        }
                    }
                }
            })
            .catch(err => console.error("Failed to load edit data", err))
            .finally(() => setFetching(false));
    }
  }, [editRef]);

  // --- Auto-populate Department ---
  useEffect(() => {
    if (!fetching) {
        const des = formData.desigination;
        if (des.includes("Relationship officer") || des.includes("Branch manager")) {
          setFormData(prev => ({ ...prev, department: "Business Development" }));
        } else if (des.includes("credit manager")) {
          setFormData(prev => ({ ...prev, department: "Credit" }));
        } else if (des === "Enter manually") {
          setFormData(prev => ({ ...prev, department: "Enter manually" }));
        }
    }
  }, [formData.desigination, fetching]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCalc = () => {
    const amount = parseFloat(formData.ctc);
    if (isNaN(amount) || amount <= 0) return;
    const result = calculateSalary(amount, salaryMode, hasConveyance);
    setSalary(result);
  };

  const handleGenerate = async () => {
    if (!salary) { alert("Please calculate salary first."); return; }
    setLoading(true);

    const finalDesignation = formData.desigination === 'Enter manually' ? formData.custom_designation : formData.desigination;
    const finalDepartment = formData.department === 'Enter manually' ? formData.custom_department : formData.department;
    const finalBand = formData.band === 'Enter manually' ? formData.custom_band : formData.band;
    
    // Dates for Document (Formatted)
    const formattedDate = new Date(formData.date).toLocaleDateString('en-GB'); 
    const formattedDoj = getOrdinalDate(formData.doj);

    try {
      await axios.post('/api/generate', {
        type: 'Offer Package',
        ...formData,
        // Send Raw Dates for future editing
        raw_date: formData.date,
        raw_doj: formData.doj,
        // Send Formatted Dates for Template
        date: formattedDate,
        doj: formattedDoj,
        desigination: finalDesignation,
        department: finalDepartment,
        band: finalBand,
        salaryData: salary
      });

      alert(editRef ? 'New version generated successfully!' : 'Offer Package generated successfully!');
      router.push('/dashboard');
    } catch (err) {
      console.error(err);
      alert('Error generating documents. Please check console.');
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
        {/* LEFT: FORM */}
        <div className="w-1/2 bg-white border-r flex flex-col h-full overflow-y-auto shadow-xl z-10">
          <div className="p-4 border-b flex items-center gap-3 sticky top-0 bg-white z-20">
            <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-full transition"><ChevronLeft className="text-gray-600"/></button>
            <div>
              <h2 className="font-bold text-xl text-gray-800">
                {editRef ? 'Update Offer Package' : 'New Offer Package'}
              </h2>
              <p className="text-xs text-gray-500 flex items-center gap-1">
                <FileText size={10} /> {editRef ? `Creating new version for ${editRef}` : 'Generates Offer Letter & Letter of Intent'}
              </p>
            </div>
          </div>

          <div className="p-8 space-y-6">
              {editRef && (
                  <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded flex items-center gap-2 text-sm">
                      <AlertCircle size={16}/>
                      <span>You are editing <strong>{editRef}</strong>. Saving will create a new version history.</span>
                  </div>
              )}

              {/* Candidate Details */}
              <div>
                <h3 className="text-sm font-bold text-[#F59B05] uppercase mb-3 border-b pb-1">Candidate Details</h3>
                <div className="grid grid-cols-12 gap-4">
                    <div className="col-span-3">
                      <label className="text-xs text-gray-500 mb-1 block">Prefix</label>
                      <select name="name_prf" value={formData.name_prf} onChange={handleChange} className="w-full p-2 border rounded bg-gray-50">
                          <option>Mr.</option><option>Ms.</option><option>Mrs.</option>
                      </select>
                    </div>
                    <div className="col-span-9">
                      <label className="text-xs text-gray-500 mb-1 block">Full Name</label>
                      <input name="name" value={formData.name} onChange={handleChange} className="w-full p-2 border rounded"/>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4 mt-4">
                    <div>
                      <label className="text-xs text-gray-500 mb-1 block">Date</label>
                      <input type="date" name="date" value={formData.date} onChange={handleChange} className="w-full p-2 border rounded"/>
                    </div>
                    <div>
                      <label className="text-xs text-gray-500 mb-1 block">Ref No</label>
                      <input name="ref_no" value={formData.ref_no} onChange={handleChange} readOnly={!!editRef} className={`w-full p-2 border rounded ${editRef ? 'bg-gray-100 cursor-not-allowed' : ''}`}/>
                    </div>
                </div>
              </div>

              {/* Employment Details */}
              <div>
                <h3 className="text-sm font-bold text-[#F59B05] uppercase mb-3 border-b pb-1">Employment Details</h3>
                <div className="space-y-4">
                  <div>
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

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs text-gray-500 mb-1 block">Department</label>
                        <select name="department" value={formData.department} onChange={handleChange} className="w-full p-2 border rounded bg-gray-50">
                            <option>Business Development</option><option>Credit</option><option>Operations</option><option>HR</option>
                            <option value="Enter manually">Enter manually...</option>
                        </select>
                        {formData.department === 'Enter manually' && (
                            <input name="custom_department" value={formData.custom_department} onChange={handleChange} placeholder="Type Department" className="w-full p-2 border rounded mt-2 text-sm bg-blue-50"/>
                        )}
                    </div>
                    <div>
                        <label className="text-xs text-gray-500 mb-1 block">Band</label>
                        <select name="band" value={formData.band} onChange={handleChange} className="w-full p-2 border rounded bg-gray-50">
                            <option>1a</option><option>1b</option><option>2a</option><option>2b</option><option>3a</option>
                            <option value="Enter manually">Enter manually...</option>
                        </select>
                        {formData.band === 'Enter manually' && (
                            <input name="custom_band" value={formData.custom_band} onChange={handleChange} placeholder="Type Band" className="w-full p-2 border rounded mt-2 text-sm bg-blue-50"/>
                        )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                      <div><label className="text-xs text-gray-500 mb-1 block">Location</label><input name="location" value={formData.location} onChange={handleChange} className="w-full p-2 border rounded"/></div>
                      <div><label className="text-xs text-gray-500 mb-1 block">Date of Joining</label><input type="date" name="doj" value={formData.doj} onChange={handleChange} className="w-full p-2 border rounded"/></div>
                  </div>
                </div>
              </div>
              
              {/* Compensation */}
              <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm font-bold text-[#F59B05] uppercase flex items-center gap-2"><Calculator size={16}/> Compensation Plan</label>
                    <div className="flex text-xs bg-white rounded border overflow-hidden">
                        <button onClick={() => setSalaryMode('monthly')} className={`px-2 py-1 ${salaryMode === 'monthly' ? 'bg-orange-500 text-white' : 'text-gray-600'}`}>Monthly</button>
                        <button onClick={() => setSalaryMode('annually')} className={`px-2 py-1 ${salaryMode === 'annually' ? 'bg-orange-500 text-white' : 'text-gray-600'}`}>Annually</button>
                    </div>
                  </div>
                  <div className="flex gap-2 items-center mb-3">
                      <input type="number" name="ctc" placeholder={`Enter ${salaryMode} CTC`} value={formData.ctc} onChange={handleChange} className="flex-1 p-2 border rounded"/>
                      <button onClick={handleCalc} className="bg-[#F59B05] text-white px-4 py-2 rounded hover:bg-[#d48604] transition">Calculate</button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="conveyance" checked={hasConveyance} onChange={(e) => setHasConveyance(e.target.checked)} className="w-4 h-4 text-orange-600"/>
                    <label htmlFor="conveyance" className="text-sm text-gray-700">Add Conveyance Allowance (Fixed ₹2000)</label>
                  </div>
              </div>
              
              <button onClick={handleGenerate} disabled={loading} className="w-full bg-gray-900 text-white py-4 rounded-lg flex justify-center items-center gap-2 text-lg font-bold hover:bg-black transition shadow-lg mt-4">
                  {loading ? <><RefreshCw className="animate-spin" size={20}/> Processing...</> : <><Save size={20}/> {editRef ? 'Save New Version' : 'Generate Offer Package'}</>}
              </button>
          </div>
        </div>

        {/* RIGHT: PREVIEW */}
        <div className="w-1/2 bg-gray-100 p-8 overflow-y-auto flex items-center justify-center">
          {salary ? (
              <div className="bg-white p-8 shadow-2xl w-full max-w-lg rounded-sm">
                  <h3 className="text-center font-bold text-xl underline decoration-[#F59B05] mb-6">COMPENSATION PREVIEW</h3>
                  <table className="w-full text-xs border-collapse border border-gray-800 font-mono">
                      <thead className="bg-gray-100">
                          <tr><th className="border p-2">Head</th><th className="border p-2 text-right">Monthly</th><th className="border p-2 text-right">Annually</th></tr>
                      </thead>
                      <tbody>
                          <tr><td colSpan={3} className="border border-gray-800 p-2 font-bold bg-gray-50 text-gray-700">A: Salary & Wages</td></tr>
                          <tr><td className="border p-2">Basic</td><td className="border p-2 text-right">{formatCurrency(salary.basic_month)}</td><td className="border p-2 text-right">{formatCurrency(salary.basic_year)}</td></tr>
                          <tr><td className="border p-2">HRA</td><td className="border p-2 text-right">{formatCurrency(salary.hra_month)}</td><td className="border p-2 text-right">{formatCurrency(salary.hra_year)}</td></tr>
                          {salary.con_month > 0 && (
                            <tr><td className="border p-2">Conveyance Allowance</td><td className="border p-2 text-right">{formatCurrency(salary.con_month)}</td><td className="border p-2 text-right">{formatCurrency(salary.con_year)}</td></tr>
                          )}
                          <tr><td className="border p-2">Special Allowance</td><td className="border p-2 text-right">{formatCurrency(salary.spc_month)}</td><td className="border p-2 text-right">{formatCurrency(salary.spc_year)}</td></tr>
                          <tr className="font-bold bg-orange-50"><td className="border p-2">Total - A</td><td className="border p-2 text-right">{formatCurrency(salary.total_A_month)}</td><td className="border p-2 text-right">{formatCurrency(salary.total_A_year)}</td></tr>
                          
                          <tr><td colSpan={3} className="border border-gray-800 p-2 font-bold bg-gray-50 text-gray-700">B: Retirals & Benefits</td></tr>
                          <tr><td className="border p-2">PF (Employer)</td><td className="border p-2 text-right">{formatCurrency(salary.pf_month)}</td><td className="border p-2 text-right">{formatCurrency(salary.pf_year)}</td></tr>
                          <tr><td className="border p-2">Gratuity</td><td className="border p-2 text-right">{formatCurrency(salary.grad_month)}</td><td className="border p-2 text-right">{formatCurrency(salary.grad_year)}</td></tr>
                          <tr className="font-bold bg-orange-50"><td className="border p-2">Total - B</td><td className="border p-2 text-right">{formatCurrency(salary.total_B_month)}</td><td className="border p-2 text-right">{formatCurrency(salary.total_B_year)}</td></tr>
                          
                          <tr className="bg-[#F59B05] text-white font-bold"><td className="border p-3">Cost to Company (A+B)</td><td className="border p-3 text-right">{formatCurrency(salary.total_month)}</td><td className="border p-3 text-right">{formatCurrency(salary.total_year)}</td></tr>
                      </tbody>
                  </table>
              </div>
          ) : (
              <div className="text-gray-400 text-center flex flex-col items-center">
                  <Calculator size={40} className="mb-4"/>
                  <h3 className="text-lg font-medium">No Salary Calculated</h3>
              </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function GenerateOffer() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <GenerateOfferContent />
    </Suspense>
  );
}