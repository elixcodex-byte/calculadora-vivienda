(() => {
  "use strict";
  const STORAGE_KEY = "calculadora-vivienda-v1";
  const SCENARIOS_KEY = "calculadora-vivienda-escenarios-v1";
  const defaults = {
    price:"215000", propertyType:"used", ltv:95, bankMaxLoan:"", interest:"2,5", years:"30",
    income:"2836,18", otherDebt:"0", itp:"5,4", vat:"10", ajd:"1,5",
    notary:"1000", registry:"500", agency:"1000", valuation:"400", otherCosts:"0",
    commissionEnabled:true, commission:"3", commissionVat:"21", savings:"25000",
    familyLoanEnabled:false, familyLoanAmount:"10000", familyLoanYears:"5", familyLoanInterest:"0"
  };
  const ids = ["price","bankMaxLoan","interest","years","income","otherDebt","itp","vat","ajd","notary","registry","agency","valuation","otherCosts","commission","commissionVat","savings","familyLoanAmount","familyLoanYears","familyLoanInterest"];
  const $ = id => document.getElementById(id);
  const number = value => {
    if (value === null || value === undefined || String(value).trim() === "") return 0;
    let s = String(value).trim().replace(/\s/g,"").replace(/[€%]/g,"");
    if (s.includes(",") && s.includes(".")) s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g,"").replace(",",".") : s.replace(/,/g,"");
    else s = s.replace(",",".");
    const n = Number(s);
    return Number.isFinite(n) ? n : 0;
  };
  const safe = (id, min=0, max=1e12) => Math.min(max,Math.max(min,number($(id).value)));
  const money = n => new Intl.NumberFormat("es-ES",{style:"currency",currency:"EUR",minimumFractionDigits:2,maximumFractionDigits:2}).format(Number.isFinite(n)?n:0);
  const pct = n => new Intl.NumberFormat("es-ES",{minimumFractionDigits:1,maximumFractionDigits:2}).format(n)+"%";
  const readState = () => {
    const s = {};
    ids.forEach(id => s[id] = $(id).value);
    s.propertyType = document.querySelector('input[name="propertyType"]:checked')?.value || "used";
    s.ltv = state.ltv;
    s.commissionEnabled = $("commissionEnabled").checked;
    s.familyLoanEnabled = $("familyLoanEnabled").checked;
    return s;
  };
  let state = {...defaults};
  let lastCalc = null;
  let saveTimer;
  const setInput = (id,value) => { if ($(id)) $(id).value = value; };
  function applyState(s) {
    state = {...defaults,...s};
    ids.forEach(id => setInput(id,state[id]));
    document.querySelectorAll('input[name="propertyType"]').forEach(el => el.checked = el.value === state.propertyType);
    $("commissionEnabled").checked = Boolean(state.commissionEnabled);
    $("familyLoanEnabled").checked = Boolean(state.familyLoanEnabled);
    state.ltv = [80,85,90,95,100].includes(Number(state.ltv)) ? Number(state.ltv) : 95;
    updateTaxVisibility(); updateLtvButtons(); updateCommissionVisibility(); updateFamilyLoanVisibility(); calculate();
  }
  function updateLtvButtons() {
    document.querySelectorAll("[data-ltv]").forEach(b => {
      const active = Number(b.dataset.ltv) === Number(state.ltv);
      b.classList.toggle("selected",active); b.setAttribute("aria-pressed",String(active));
    });
  }
  function updateTaxVisibility() {
    const isNew = document.querySelector('input[name="propertyType"]:checked')?.value === "new";
    $("usedTax").hidden = isNew; $("newTax").hidden = !isNew;
    $("ajdLine").hidden = !isNew;
  }
  function updateCommissionVisibility() {
    const enabled = $("commissionEnabled").checked;
    $("commissionFields").style.opacity = enabled ? "1" : ".45";
  }
  function updateFamilyLoanVisibility() {
    const enabled = $("familyLoanEnabled").checked;
    $("familyLoanFields").hidden = !enabled;
    $("familyLoanResult").hidden = !enabled;
  }
  function calculate() {
    const price = safe("price");
    const ltv = state.ltv/100;
    const percentageLoan = price*ltv;
    const bankMax = safe("bankMaxLoan");
    const loan = bankMax>0 ? Math.min(price,percentageLoan,bankMax) : Math.min(price,percentageLoan);
    const down = price-loan;
    const isNew = document.querySelector('input[name="propertyType"]:checked')?.value === "new";
    const taxRate = safe(isNew?"vat":"itp",0,100)/100;
    const tax = price*taxRate;
    const ajd = isNew ? price*safe("ajd",0,100)/100 : 0;
    const notary=safe("notary"), registry=safe("registry"), agency=safe("agency");
    const valuation=safe("valuation"), otherCosts=safe("otherCosts");
    const commission = $("commissionEnabled").checked ? price*safe("commission",0,100)/100*(1+safe("commissionVat",0,100)/100) : 0;
    const total = down+tax+ajd+notary+registry+agency+valuation+otherCosts+commission;
    const savings=safe("savings");
    const familyEnabled=$("familyLoanEnabled").checked;
    const familyAmount=familyEnabled?safe("familyLoanAmount"):0;
    const familyYears=familyEnabled?safe("familyLoanYears",0,100):0;
    const familyMonths=Math.round(familyYears*12);
    const familyRate=familyEnabled?safe("familyLoanInterest",0,100)/100/12:0;
    const familyMonthly=familyMonths>0&&familyAmount>0?(familyRate===0?familyAmount/familyMonths:familyAmount*familyRate/(1-Math.pow(1+familyRate,-familyMonths))):0;
    const familyTotalPaid=familyMonthly*familyMonths;
    const familyTotalInterest=Math.max(0,familyTotalPaid-familyAmount);
    const availableFunds=savings+familyAmount;
    const remaining=availableFunds-total;
    const rate=safe("interest",0,100)/100/12;
    const months=Math.round(safe("years",0,100)*12);
    const monthly = months>0 ? (rate===0 ? loan/months : loan*rate/(1-Math.pow(1+rate,-months))) : 0;
    const totalPaid = monthly*months;
    const totalInterest = Math.max(0,totalPaid-loan);
    const income=safe("income");
    const otherDebt=safe("otherDebt");
    const housingMonthly=monthly+familyMonthly;
    const debtPayment=monthly+otherDebt;
    const monthlyCashOutflow=monthly+familyMonthly+otherDebt;
    const debtRatio=income>0 ? debtPayment/income*100 : null;
    lastCalc={price,loan,down,tax,ajd,notary,registry,agency,valuation,otherCosts,commission,total,savings,familyEnabled,familyAmount,familyMonthly,familyTotalInterest,familyYears,availableFunds,remaining,monthly,totalPaid,totalInterest,housingMonthly,monthlyCashOutflow,interest:safe("interest"),years:safe("years"),income,otherDebt,debtPayment,debtRatio,ltv:state.ltv,bankMaxLoan:bankMax,bankLimitApplied:bankMax>0,propertyType:isNew?"Obra nueva":"Segunda mano"};
    $("totalNeeded").textContent=money(total); $("totalNeededSide").textContent=money(total);
    $("loanResult").textContent=money(loan); $("loanPercentNote").textContent=pct(price>0?loan/price*100:0)+" del precio"+(bankMax>0&&bankMax<percentageLoan?" · limitado por el banco":"");
    $("monthlyPayment").textContent=money(monthly);
    $("totalInterest").textContent=money(totalInterest);
    $("basicCosts").textContent=money(notary+registry+agency);
    $("incomeReadout").textContent=money(income);
    $("balanceLabel").textContent=remaining>=0?(familyEnabled?"Ahorros + préstamo restantes":"Ahorros restantes"):"Dinero que falta";
    $("balanceValue").textContent=money(Math.abs(remaining));
    $("balanceIcon").textContent=remaining>=0?"✓":"!";
    $("balanceBox").classList.toggle("negative",remaining<0);
    $("rPrice").textContent=money(price); $("rDown").textContent=money(down);
    $("rBankMax").textContent=bankMax>0?money(bankMax):"No indicado";
    $("rBankEntry").textContent=money(down);
    $("bankLimitNote").textContent=bankMax>0?(bankMax<percentageLoan?"Se aplica el límite bancario indicado; la diferencia hasta el precio la aportas como entrada.":"El límite indicado no reduce el porcentaje de financiación seleccionado."):"Introduce el máximo que te presta el banco para calcular la entrada con ese límite.";
    $("rTax").textContent=money(tax); $("rAjd").textContent=money(ajd);
    $("rNotary").textContent=money(notary); $("rRegistry").textContent=money(registry);
    $("rAgency").textContent=money(agency); $("rValuation").textContent=money(valuation);
    $("rOther").textContent=money(otherCosts); $("rCommission").textContent=money(commission);
    $("rTotal").textContent=money(total); $("rLoan").textContent=money(loan);
    $("rInterest").textContent=pct(safe("interest")); $("rYears").textContent=months+" meses";
    $("rMonthly").textContent=money(monthly);
    $("rTotalPaid").textContent=money(totalPaid);
    $("rCapital").textContent=money(loan);
    $("rTotalInterest").textContent=money(totalInterest);
    $("rFamilyAmount").textContent=money(familyAmount);
    $("rFamilyTerm").textContent=familyYears+" años";
    $("rFamilyInterest").textContent=money(familyTotalInterest);
    $("rFamilyMonthly").textContent=money(familyMonthly);
    $("rDebtMortgage").textContent=money(monthly);
    $("rDebtOther").textContent=money(otherDebt);
    $("monthlyDebt").textContent=money(debtPayment);
    $("privateMonthlySection").hidden=!familyEnabled;
    $("rPrivateMortgage").textContent=money(monthly);
    $("rPrivateFamily").textContent=money(familyMonthly);
    $("privateMonthlyTotal").textContent=money(monthly+familyMonthly);
    $("debtPercent").textContent=debtRatio===null?"—":pct(debtRatio);
    const meter=Math.min(100,Math.max(0,debtRatio||0));
    $("debtMeter").style.width=meter+"%";
    $("debtMeter").style.background=debtRatio===null?"#cbd2dc":debtRatio<=30?"#25936d":debtRatio<=35?"#d39b37":"#c45b5b";
    $("debtCaption").textContent=income<=0?"Introduce ingresos mensuales para calcular el ratio bancario.":debtRatio<=30?"Ratio bancario orientativo cómodo (hasta el 30%).":debtRatio<=35?"Ratio bancario moderado-alto; revisa el presupuesto.":"Ratio bancario elevado; puede dificultar el acceso a financiación.";
    $("neededCaption").textContent= (isNew?"Obra nueva":"Segunda mano")+" · Entrada + impuestos + gastos";
    scheduleSave();
  }
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer=setTimeout(()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(readState()));}catch(e){console.warn("No se pudieron guardar los datos localmente.",e);}},120);
  }
  function getScenarios() {
    try { const parsed=JSON.parse(localStorage.getItem(SCENARIOS_KEY)||"[]"); return Array.isArray(parsed)?parsed:[]; }
    catch { return []; }
  }
  function renderScenarios() {
    const list=$("scenarioList"), scenarios=getScenarios();
    list.replaceChildren();
    if (!scenarios.length) { const p=document.createElement("p");p.className="empty-state";p.textContent="Todavía no has guardado escenarios.";list.append(p);return; }
    scenarios.forEach((s,index)=>{
      const item=document.createElement("article");item.className="scenario-item";
      const top=document.createElement("div");top.className="scenario-top";
      const title=document.createElement("b");title.textContent=s.name;
      const actions=document.createElement("div");actions.className="scenario-actions";
      const load=document.createElement("button");load.type="button";load.textContent="Cargar";load.addEventListener("click",()=>{applyState(s.state);window.scrollTo({top:0,behavior:"smooth"});});
      const del=document.createElement("button");del.type="button";del.textContent="Eliminar";del.addEventListener("click",()=>{const all=getScenarios();all.splice(index,1);localStorage.setItem(SCENARIOS_KEY,JSON.stringify(all));renderScenarios();});
      actions.append(load,del);top.append(title,actions);
      const stats=document.createElement("div");stats.className="scenario-stats";
      [["Total necesario",money(s.total)],["Cuota mensual",money(s.monthly)],["Intereses",money(s.totalInterest||0)],["Financiación",s.ltv+"%"],["Tipo",s.propertyType]].forEach(([label,value])=>{const div=document.createElement("div");div.textContent=label;const b=document.createElement("b");b.textContent=value;div.append(b);stats.append(div);});
      item.append(top,stats);list.append(item);
    });
  }
  $("saveScenario").addEventListener("click",()=>{
    if(!lastCalc)return;
    const name=$("scenarioName").value.trim()||("Escenario "+(getScenarios().length+1));
    const all=getScenarios();all.push({name,state:readState(),total:lastCalc.total,monthly:lastCalc.monthly,totalInterest:lastCalc.totalInterest,totalPaid:lastCalc.totalPaid,ltv:lastCalc.ltv,propertyType:lastCalc.propertyType,createdAt:new Date().toISOString()});
    try{localStorage.setItem(SCENARIOS_KEY,JSON.stringify(all));$("scenarioName").value="";renderScenarios();}
    catch(e){alert("No se ha podido guardar el escenario. Puede que el almacenamiento del navegador esté lleno.");}
  });
  document.querySelectorAll("[data-ltv]").forEach(b=>b.addEventListener("click",()=>{state.ltv=Number(b.dataset.ltv);updateLtvButtons();calculate();}));
  document.querySelectorAll("[data-tax]").forEach(b=>b.addEventListener("click",()=>{setInput(b.dataset.tax,b.dataset.value);calculate();}));
  document.querySelectorAll('input[name="propertyType"]').forEach(r=>r.addEventListener("change",()=>{state.propertyType=r.value;updateTaxVisibility();calculate();}));
  ids.forEach(id=>$(id).addEventListener("input",calculate));
  $("commissionEnabled").addEventListener("change",()=>{updateCommissionVisibility();calculate();});
  $("familyLoanEnabled").addEventListener("change",()=>{updateFamilyLoanVisibility();calculate();});
  $("resetBtn").addEventListener("click",()=>{
    if(!confirm("¿Quieres restablecer todos los datos a los valores iniciales? Se conservarán los escenarios guardados."))return;
    try{localStorage.removeItem(STORAGE_KEY);}catch{}
    applyState(defaults);
  });
  try {
    const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||"null");
    applyState(saved&&typeof saved==="object"?saved:defaults);
  } catch { applyState(defaults); }
  renderScenarios();
})();