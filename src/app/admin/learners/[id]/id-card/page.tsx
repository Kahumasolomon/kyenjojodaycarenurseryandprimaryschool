import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { generateQRCode } from "@/lib/qr";
import Link from "next/link";
import IDCardDownloader from "@/components/admin/IDCardDownloader";
import { getPublicSettings } from "@/lib/settings";

export default async function LearnerIDCardPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  const settings = await getPublicSettings();
  
  const learner = await prisma.learnerProfile.findUnique({ where: { id: params.id } });
  if (!learner) notFound();

  // The QR payload is the same Admission Number used for gate and attendance lookups.
  const qrDataUrl = await generateQRCode(learner.admissionNo);

  return (
    <main className="min-h-screen bg-gray-100 py-10 flex flex-col items-center">
      
      <div className="w-full max-w-md px-4 mb-6 flex justify-between items-center print:hidden">
        <Link href="/admin/learners" className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          Back to Learners
        </Link>
        <IDCardDownloader learnerName={`${learner.firstName}_${learner.lastName}`} />
      </div>

      {/* ID CARD DESIGN - Pure Table Layout for 100% PDF Accuracy */}
      <div 
        id="id-card-element"
        className="bg-white shadow-2xl overflow-hidden"
        style={{ width: '340px', height: '214px', borderRadius: '12px', border: '1px solid #e5e7eb' }}
      >
        <table style={{ width: '100%', height: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <tbody>
            {/* Header */}
            <tr>
              <td colSpan={3} style={{ backgroundColor: '#1E40AF', padding: '8px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <tbody>
                    <tr>
                      <td style={{ width: '40px', verticalAlign: 'middle' }}>
                        <div style={{ width: '36px', height: '36px', backgroundColor: '#ffffff', borderRadius: '50%', padding: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <img src={settings.logo_path || "/logo.png"} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: '50%' }} crossOrigin="anonymous" />
                        </div>
                      </td>
                      <td style={{ verticalAlign: 'middle', paddingLeft: '8px' }}>
                        <h1 style={{ fontSize: '9px', fontWeight: 'bold', color: '#ffffff', margin: 0, lineHeight: 1.2, overflowWrap: 'break-word', textTransform: 'uppercase' }}>{settings.school_name}</h1>
                        <p style={{ fontSize: '7px', color: '#F0ABFC', margin: 0, marginTop: '3px' }}>{settings.motto}</p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
            
            {/* Body */}
            <tr>
              {/* Photo Column */}
              <td style={{ width: '80px', padding: '8px', verticalAlign: 'top' }}>
                <div style={{ width: '70px', height: '85px', backgroundColor: '#f3f4f6', border: '1px solid #d1d5db', borderRadius: '8px', overflow: 'hidden' }}>
                  {learner.photoUrl ? (
                    <img src={learner.photoUrl} alt="Photo" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} crossOrigin="anonymous" />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '7px', color: '#9ca3af' }}>No Photo</div>
                  )}
                </div>
              </td>
              
              {/* Details Column */}
              <td style={{ padding: '8px', verticalAlign: 'middle' }}>
                <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#111827', lineHeight: '1.2', wordWrap: 'break-word', textTransform: 'uppercase' }}>
                  {learner.firstName} {learner.lastName}
                </div>
                <div style={{ fontSize: '8.5px', color: '#4b5563', marginTop: '4px', lineHeight: '1.4' }}>
                  <div><strong>Adm No:</strong> {learner.admissionNo}</div>
                  <div><strong>Class:</strong> {learner.classLevel} {learner.stream || ""}</div>
                  <div><strong>Status:</strong> {learner.boardingStatus === "BOARDER" ? "Boarder" : "Day Scholar"}</div>
                </div>
              </td>

              {/* QR Column */}
              <td style={{ width: '80px', padding: '8px', verticalAlign: 'middle', textAlign: 'center' }}>
                <img src={qrDataUrl} alt="QR" style={{ width: '65px', height: '65px', margin: '0 auto' }} crossOrigin="anonymous" />
                <p style={{ fontSize: '6px', color: '#6b7280', margin: 0, marginTop: '2px' }}>Scan Admission Number</p>
              </td>
            </tr>
            
            {/* Footer */}
            <tr>
              <td colSpan={3} style={{ backgroundColor: '#f9fafb', borderTop: '1px solid #e5e7eb', padding: '8px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <tbody>
                    <tr>
                      <td>
                        <p style={{ fontSize: '7px', fontWeight: 'bold', color: '#4b5563', margin: 0 }}>Contact Us:</p>
                        <p style={{ fontSize: '6.5px', color: '#6b7280', margin: 0, marginTop: '1px' }}>{settings.phone || "School contact"}</p>
                        <p style={{ fontSize: '6.5px', color: '#6b7280', margin: 0 }}>{settings.email || ""}</p>
                      </td>
                      <td style={{ textAlign: 'right', verticalAlign: 'bottom' }}>
                        <p style={{ fontSize: '6.5px', color: '#9ca3af', fontWeight: 'bold', margin: 0 }}>LC-2026</p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <p className="mt-6 text-sm text-gray-500 text-center max-w-xs">
        Click the Download button above to save this card as a high-quality PDF ready for printing.
      </p>
    </main>
  );
}