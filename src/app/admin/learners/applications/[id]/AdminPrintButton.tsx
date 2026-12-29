"use client";

import { useState } from "react";

export default function AdminPrintButton({applicationNo}:{applicationNo:string}){
  const [busy,setBusy]=useState(false);
  async function downloadPdf(){
    const element=document.getElementById("admin-admission-print-document");
    if(!element || busy)return;
    setBusy(true);
    try{
      const html2pdf=(await import("html2pdf.js")).default;
      await html2pdf().set({
        margin:[10,10,10,10],
        filename:`Learner-Admission-${applicationNo}.pdf`,
        image:{type:"jpeg",quality:0.98},
        html2canvas:{scale:2,useCORS:true,backgroundColor:"#ffffff",scrollY:0},
        jsPDF:{unit:"mm",format:"a4",orientation:"portrait"},
        pagebreak:{mode:["css","legacy"]},
      }).from(element).save();
    }catch(error){
      console.error("A4 admission PDF generation failed",error);
      window.alert("The PDF could not be generated. Please try again or use your browser's Print / Save as PDF option.");
    }finally{
      setBusy(false);
    }
  }
  return <button type="button" onClick={downloadPdf} disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy?"Preparing A4 PDF…":"Download A4 PDF"}</button>;
}
