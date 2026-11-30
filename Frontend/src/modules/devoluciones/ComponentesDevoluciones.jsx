import { useEffect,useState } from 'react';
import { leerRegistros,guardarRegistros,reiniciarPruebas,money } from './datosPrueba.js';
import './devoluciones.css';
export function useRegistrosPrueba(){const [rows,setRows]=useState(leerRegistros);useEffect(()=>{const cb=()=>setRows(leerRegistros());window.addEventListener('repay-pruebas-update',cb);return ()=>window.removeEventListener('repay-pruebas-update',cb)},[]);return [rows,items=>{guardarRegistros(typeof items==='function'?items(leerRegistros()):items);setRows(leerRegistros())}]}
export function AvisoPruebas(){return <div className="s4-demo"><strong>Vista de demostración · Sprint 4</strong><span>Datos ficticios. Ninguna acción registra devoluciones, notas fiscales, pagos o autorizaciones reales.</span><button type="button" onClick={reiniciarPruebas}>Restablecer datos</button></div>}
export function Card({title,children,footer}){return <section className="s4-card">{title&&<h2>{title}</h2>}{children}{footer&&<div className="s4-footer">{footer}</div>}</section>}
export function Pill({children,tone}){const c=tone||(String(children).match(/rechaz|error|fuera/i)?'bad':String(children).match(/confirm|acept|proces|enviado|orden|total/i)?'good':'neutral');return <span className={'s4-pill '+c}>{children}</span>}
export function Button({children,onClick,disabled,kind='primary',type='button',title}){return <button type={type} onClick={onClick} disabled={disabled} title={title} className={'s4-btn '+kind}>{children}</button>}
export function Field({label,children}){return <label className="s4-field"><span>{label}</span>{children}</label>}
export function Empty({children='Sin resultados'}){return <div className="s4-empty">{children}</div>}
export function Sheet({title,children,onClose}){return <div className="s4-overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="s4-dialog" role="dialog" aria-modal="true" aria-label={title}><header><h2>{title}</h2><button className="s4-iconbtn" onClick={onClose} aria-label="Cerrar">✕</button></header>{children}</section></div>}
export const subtotal = (qty,price)=>money(qty*price)
