import type {ReactNode} from "react";
import {LockKeyhole} from "lucide-react";
import {UploadDocument} from "./record-forms";

export function RecordColumns({petId,count,documents,children}:{petId:string;count:number;documents:ReactNode;children:ReactNode}){
 return <div className="health-layout">
  <section className="health-vaccinations" aria-label="Vaccination records">
   <h2 className="ep-section-title">Vaccinations <span className="count-pill">{count}</span></h2>
   {children}
  </section>
  <aside className="health-documents" aria-label="Private documents">
   <h2 className="ep-section-title">Documents <LockKeyhole size={18} aria-hidden="true"/></h2>
   <div className="document-library account-card">
    <p className="muted">Keep veterinary documents close. Shared Health ID links never include these files.</p>
    <UploadDocument petId={petId}/>
    {documents}
   </div>
  </aside>
 </div>;
}
