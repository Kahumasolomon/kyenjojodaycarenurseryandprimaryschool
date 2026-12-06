"use client";

import { useState } from "react";

// Helper to render the form layout using tables (html2canvas hates grid)
const renderFormHTML = (learner: any) => {
  const val = (v: any) => v ? String(v) : "";
  const dob = learner?.dateOfBirth ? new Date(learner.dateOfBirth).toLocaleDateString() : "";

  return `
    <div style="font-family: Arial, sans-serif; font-size: 12px; color: #000; background: #fff; padding: 20px; width: 100%;">
      <!-- HEADER -->
      <table style="width: 100%; border-bottom: 3px solid #1E40AF; margin-bottom: 20px; padding-bottom: 10px;">
        <tr>
          <td style="width: 20%; text-align: center;"><img src="${window.location.origin}/logo.png" style="height: 80px;" /></td>
          <td style="width: 60%; text-align: center;">
            <h1 style="margin: 0; font-size: 20px; color: #1E40AF; text-transform: uppercase;">Kyenjojo Daycare Nursery and Primary School</h1>
            <p style="margin: 2px 0; font-size: 10px;">P.O. Box XXX, Kyenjojo, Uganda | Tel: 0783763036 / 0780448005</p>
            <p style="margin: 2px 0; font-size: 11px; font-style: italic; color: #A21CAF; font-weight: bold;">"Education is an investment"</p>
            <h2 style="margin: 10px 0 0 0; font-size: 14px; border: 1px solid #000; display: inline-block; padding: 4px 10px;">LEARNER ADMISSION FORM</h2>
          </td>
          <td style="width: 20%; text-align: center;">
            ${learner?.photoUrl 
              ? `<img src="${learner.photoUrl}" style="width: 80px; height: 95px; object-fit: cover; border: 1px dashed #ccc;" />` 
              : `<div style="width: 80px; height: 95px; border: 1px dashed #ccc; display: flex; align-items: center; justify-content: center; font-size: 8px; color: #999; text-align: center; margin: 0 auto;">Affix Photo</div>`}
          </td>
        </tr>
      </table>

      <!-- 1. BIO -->
      <div style="background: #f3f4f6; padding: 4px; font-weight: bold; border: 1px solid #d1d5db; margin-bottom: 10px;">1. LEARNER BIO DATA</div>
      <table style="width: 100%; margin-bottom: 15px;">
        <tr>
          <td style="width: 15%; font-weight: bold; padding: 4px 0;">Admission No:</td><td style="width: 35%; border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.admissionNo)}</td>
          <td style="width: 15%; font-weight: bold; padding: 4px 0;">Class:</td><td style="width: 35%; border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.classLevel)} ${val(learner?.stream)}</td>
        </tr>
        <tr>
          <td style="font-weight: bold; padding: 4px 0;">First Name:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.firstName)}</td>
          <td style="font-weight: bold; padding: 4px 0;">Middle Name:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.middleName)}</td>
        </tr>
        <tr>
          <td style="font-weight: bold; padding: 4px 0;">Last Name:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.lastName)}</td>
          <td style="font-weight: bold; padding: 4px 0;">Date of Birth:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${dob}</td>
        </tr>
        <tr>
          <td style="font-weight: bold; padding: 4px 0;">Sex:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.sex)}</td>
          <td style="font-weight: bold; padding: 4px 0;">Nationality:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.nationality)}</td>
        </tr>
        <tr>
          <td style="font-weight: bold; padding: 4px 0;">Religion:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.religion)}</td>
          <td style="font-weight: bold; padding: 4px 0;">Bus Route:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.busRoute)}</td>
        </tr>
      </table>

      <!-- 2. LOCATION -->
      <div style="background: #f3f4f6; padding: 4px; font-weight: bold; border: 1px solid #d1d5db; margin-bottom: 10px;">2. LOCATION & ORIGIN</div>
      <table style="width: 100%; margin-bottom: 15px;">
        <tr>
          <td style="width: 15%; font-weight: bold; padding: 4px 0;">District:</td><td style="width: 35%; border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.district)}</td>
          <td style="width: 15%; font-weight: bold; padding: 4px 0;">Subcounty:</td><td style="width: 35%; border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.subcounty)}</td>
        </tr>
        <tr>
          <td style="font-weight: bold; padding: 4px 0;">Parish:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.parish)}</td>
          <td style="font-weight: bold; padding: 4px 0;">Village:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.village)}</td>
        </tr>
        <tr>
          <td style="font-weight: bold; padding: 4px 0;">LC1 Chairperson:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.lc1Name)}</td>
          <td style="font-weight: bold; padding: 4px 0;">LC1 Contact:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.lc1Contact)}</td>
        </tr>
      </table>

      <!-- 3. HEALTH -->
      <div style="background: #f3f4f6; padding: 4px; font-weight: bold; border: 1px solid #d1d5db; margin-bottom: 10px;">3. HEALTH & SPECIAL NEEDS</div>
      <table style="width: 100%; margin-bottom: 15px;">
        <tr>
          <td style="width: 15%; font-weight: bold; padding: 4px 0;">Known Sickness:</td><td style="width: 35%; border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.sickness)}</td>
          <td style="width: 15%; font-weight: bold; padding: 4px 0;">Allergies:</td><td style="width: 35%; border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.allergies)}</td>
        </tr>
        <tr>
          <td style="font-weight: bold; padding: 4px 0;">Special Needs:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.specialNeeds)}</td>
          <td style="font-weight: bold; padding: 4px 0;">Blood Group:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.bloodGroup)}</td>
        </tr>
        <tr>
          <td style="font-weight: bold; padding: 4px 0;">Emergency Name:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.emergencyName)}</td>
          <td style="font-weight: bold; padding: 4px 0;">Emergency Phone:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.emergencyPhone)}</td>
        </tr>
      </table>

      <!-- 4. PARENTS -->
      <div style="background: #f3f4f6; padding: 4px; font-weight: bold; border: 1px solid #d1d5db; margin-bottom: 10px;">4. PARENT / GUARDIAN DETAILS</div>
      <table style="width: 100%; margin-bottom: 30px;">
        <tr>
          <td style="width: 15%; font-weight: bold; padding: 4px 0;">Father's Name:</td><td style="width: 35%; border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.fatherName)}</td>
          <td style="width: 15%; font-weight: bold; padding: 4px 0;">Father's Phone:</td><td style="width: 35%; border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.fatherPhone)}</td>
        </tr>
        <tr>
          <td style="font-weight: bold; padding: 4px 0;">Mother's Name:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.motherName)}</td>
          <td style="font-weight: bold; padding: 4px 0;">Mother's Phone:</td><td style="border-bottom: 1px solid #000; padding: 4px 0;">${val(learner?.motherPhone)}</td>
        </tr>
      </table>

      <!-- SIGNATURES -->
      <table style="width: 100%; margin-top: 40px;">
        <tr>
          <td style="width: 50%; text-align: center;">
            <div style="width: 200px; border-top: 1px solid #000; margin: 0 auto; padding-top: 5px; font-size: 10px;">Parent / Guardian Signature</div>
          </td>
          <td style="width: 50%; text-align: center;">
            <div style="width: 200px; border-top: 1px solid #000; margin: 0 auto; padding-top: 5px; font-size: 10px;">Head Teacher's Signature & Stamp</div>
          </td>
        </tr>
      </table>
    </div>
  `;
};

export default function DirectPDF({ 
  type, 
  learner, 
  learners 
}: { 
  type: "blank" | "filled" | "list"; 
  learner?: any; 
  learners?: any[]; 
}) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async () => {
    setIsGenerating(true);
    try {
      const html2pdf = (await import("html2pdf.js")).default;
      
      let htmlContent = "";
      let filename = "Document.pdf";

      if (type === "blank") {
        htmlContent = renderFormHTML(null);
        filename = "Blank_Admission_Form.pdf";
      } else if (type === "filled" && learner) {
        htmlContent = renderFormHTML(learner);
        filename = `Admission_${learner.firstName}_${learner.lastName}.pdf`;
      } else if (type === "list" && learners) {
        filename = "Filtered_Learners_List.pdf";
        const rows = learners.map(l => {
          const billed = l.invoices.reduce((s: number, i: any) => s + i.amount, 0);
          const paid = l.invoices.reduce((s: number, i: any) => s + i.payments.reduce((ps: number, p: any) => ps + p.amount, 0), 0);
          const bal = billed - paid;
          return `
            <tr>
              <td style="border: 1px solid #000; padding: 6px;">${l.admissionNo}</td>
              <td style="border: 1px solid #000; padding: 6px;">${l.firstName} ${l.lastName}</td>
              <td style="border: 1px solid #000; padding: 6px;">${l.classLevel} ${l.stream || ""}</td>
              <td style="border: 1px solid #000; padding: 6px;">${l.sex || "-"}</td>
              <td style="border: 1px solid #000; padding: 6px;">${bal > 0 ? bal.toLocaleString() + " UGX" : "Cleared"}</td>
            </tr>
          `;
        }).join("");

        htmlContent = `
          <div style="font-family: Arial, sans-serif; padding: 20px;">
            <div style="text-align: center; margin-bottom: 20px;">
              <h1 style="font-size: 20px; color: #1E40AF; margin: 0;">Kyenjojo Daycare Nursery and Primary School</h1>
              <h2 style="font-size: 16px; margin: 10px 0;">Filtered Learner List</h2>
            </div>
            <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
              <thead>
                <tr style="background: #e5e7eb;">
                  <th style="border: 1px solid #000; padding: 6px; text-align: left;">Adm No</th>
                  <th style="border: 1px solid #000; padding: 6px; text-align: left;">Name</th>
                  <th style="border: 1px solid #000; padding: 6px; text-align: left;">Class</th>
                  <th style="border: 1px solid #000; padding: 6px; text-align: left;">Sex</th>
                  <th style="border: 1px solid #000; padding: 6px; text-align: left;">Fee Balance</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        `;
      }

      // Create a temporary DOM element to render the HTML
      const element = document.createElement("div");
      element.innerHTML = htmlContent;
      element.style.position = "absolute";
      element.style.left = "-9999px";
      element.style.top = "0";
      element.style.width = "210mm"; // A4 width
      document.body.appendChild(element);

      const opt = {
        margin:       10,
        filename:     filename,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, letterRendering: true },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak:    { mode: 'avoid-all' }
      };

      // @ts-ignore
      await html2pdf().set(opt).from(element).save();
      
      // Cleanup
      document.body.removeChild(element);

    } catch (error) {
      console.error("PDF generation failed", error);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <button
      onClick={handleDownload}
      disabled={isGenerating}
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-accent-dark transition disabled:opacity-50"
    >
      {isGenerating ? "Generating..." : "Download PDF"}
    </button>
  );
}