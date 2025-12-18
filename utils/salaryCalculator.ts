export interface SalaryBreakdown {
  basic_month: number;
  basic_year: number;
  hra_month: number;
  hra_year: number;
  con_month: number;
  con_year: number;
  spc_month: number;
  spc_year: number;
  pf_month: number;
  pf_year: number;
  grad_month: number;
  grad_year: number;
  total_A_month: number;
  total_A_year: number;
  total_B_month: number;
  total_B_year: number;
  total_month: number;
  total_year: number;
}

/**
 * Calculates salary breakdown based on CTC.
 * Logic:
 * - Basic: 30% of CTC
 * - HRA: 50% of Basic
 * - Conveyance: 2000 if checked, else 0
 * - PF: 12% of Basic (Capped at 1800 if Basic > 15000)
 * - Gratuity: (Basic * 15) / 26
 * - Special: Balancing Figure
 */
export const calculateSalary = (
  amount: number, 
  inputType: 'monthly' | 'annually', 
  hasConveyance: boolean
): SalaryBreakdown => {
  if (!amount) return null as any;

  // 1. Normalize input to Monthly CTC
  const ctcMonthly = inputType === 'annually' ? amount / 12 : amount;

  // 2. Basic Salary (30% of CTC)
  const basic = Math.round(ctcMonthly * 0.30);

  // 3. HRA (50% of Basic)
  const hra = Math.round(basic * 0.50);

  // 4. Conveyance Allowance (Fixed 2000 if selected)
  const conveyance = hasConveyance ? 2000 : 0;

  // 5. Provident Fund (Employer Share)
  // Standard Rule: 12% of Basic. Capped at 1800 if Basic > 15000.
  const pf = basic > 15000 ? 1800 : Math.round(basic * 0.12);

  // 6. Gratuity (Provision)
  // Formula: (Basic * 15) / 26 = Annual Gratuity.
  const gratuityAnnual = (basic * 15) / 26;
  const gratuityMonthly = gratuityAnnual / 12;

  // 7. Special Allowance (Balancing Component)
  // CTC = Basic + HRA + Conveyance + PF + Gratuity + Special
  const fixedComponents = basic + hra + conveyance + pf + gratuityMonthly;
  let special = ctcMonthly - fixedComponents;
  
  // Safety check to prevent negative special allowance
  if (special < 0) special = 0;

  // 8. Prepare final rounded values
  const basic_m = Math.round(basic);
  const hra_m = Math.round(hra);
  const con_m = Math.round(conveyance);
  const spc_m = Math.round(special);
  const pf_m = Math.round(pf);
  const grad_m = Math.round(gratuityMonthly);

  // Recalculate Totals based on rounded figures
  const total_A_m = basic_m + hra_m + con_m + spc_m; // Gross Salary
  const total_B_m = pf_m + grad_m; // Retirals
  const total_m = total_A_m + total_B_m; // Final CTC

  return {
    basic_month: basic_m,
    basic_year: basic_m * 12,
    hra_month: hra_m,
    hra_year: hra_m * 12,
    con_month: con_m,
    con_year: con_m * 12,
    spc_month: spc_m,
    spc_year: spc_m * 12,
    pf_month: pf_m,
    pf_year: pf_m * 12,
    grad_month: grad_m,
    grad_year: Math.round(gratuityAnnual),
    total_A_month: total_A_m,
    total_A_year: total_A_m * 12,
    total_B_month: total_B_m,
    total_B_year: total_B_m * 12,
    total_month: total_m,
    total_year: total_m * 12
  };
};

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
};