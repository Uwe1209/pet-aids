import React from "react";

export function Icon({ icon: IconCmp, size = 18 }) {
  return <IconCmp size={size} strokeWidth={2.1} />;
}

export function Btn({ children, variant = "primary", size = "md", onClick, disabled, fullWidth, type = "button" }) {
  return <button type={type} disabled={disabled} onClick={onClick} className={`btn ${variant} ${size} ${fullWidth ? "full" : ""}`}>{children}</button>;
}

export function Badge({ type = "gray", children }) {
  return <span className={`badge ${type}`}>{children}</span>;
}

export function Card({ children, className = "", onClick }) {
  return <div className={`card ${onClick ? "hover" : ""} ${className}`} onClick={onClick}>{children}</div>;
}

export function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

export function Input(props) {
  return <input {...props} />;
}

export function Select(props) {
  return <select {...props} />;
}

export function PH({ title, sub, action }) {
  return <div className="pageHead"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{action}</div>;
}

export function HeaderLine({ title, action }) {
  return <div className="headerLine"><h2>{title}</h2>{action}</div>;
}

export function Stat({ label, value, sub }) {
  return <Card className="stat"><span>{label}</span><strong>{value}</strong><p>{sub}</p></Card>;
}

export function Table({ headers, rows }) {
  return <div className="tableWrap"><table><thead><tr>{headers.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody></table>{!rows.length && <p className="empty">No records found.</p>}</div>;
}

export function IconButton({ icon: IconCmp, title, danger, onClick = () => {} }) {
  return <button title={title} className={`iconBtn ${danger ? "danger" : ""}`} onClick={onClick}><IconCmp size={15} /></button>;
}
