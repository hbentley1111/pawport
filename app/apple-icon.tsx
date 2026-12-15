import { ImageResponse } from "next/og";
export const size = { width:180,height:180 };
export const contentType = "image/png";
export default function Icon() {
 return new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",background:"#17232f"}}><svg width="128" height="128" viewBox="0 0 512 512" fill="white"><ellipse cx="145" cy="210" rx="39" ry="51" transform="rotate(-25 145 210)"/><ellipse cx="218" cy="151" rx="40" ry="55"/><ellipse cx="294" cy="151" rx="40" ry="55"/><ellipse cx="367" cy="210" rx="39" ry="51" transform="rotate(25 367 210)"/><path d="M256 235c-47 0-66 40-103 72-43 37-15 96 33 96 28 0 46-17 70-17s42 17 70 17c48 0 76-59 33-96-37-32-56-72-103-72z"/></svg></div>,size);
}
