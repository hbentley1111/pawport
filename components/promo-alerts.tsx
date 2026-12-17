import Link from "next/link";
import {promotion} from "@/app/deals/actions";
import type {Deal} from "@/lib/promo-feed";
export function PromoAlerts({offers}:{offers:Deal[]}){
 if(!offers.length)return null;
 return <section className="account-card"><h2>Promotional offers</h2>
 {offers.map(d=><p key={d.campaign}><Link className="document-link" href="/deals">{d.provider} · {d.title} · {d.discount}% off</Link></p>)}
 <form action={promotion}>{offers.some(o=>o.unread)&&<button className="button secondary" name="op" value="seen">Mark offers read</button>} <button className="button secondary" name="op" value="off">Stop promotions</button></form></section>;
}
