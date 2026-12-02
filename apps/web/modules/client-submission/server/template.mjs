export const escapeHtml=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export function renderClientEmail({greeting,introduction,columns,rows,senderName,headerColor}){
 const color=/^#[0-9a-fA-F]{6}$/.test(headerColor||'')?headerColor:'#C5E0B4';
 const cells=columns.map(c=>`<th style="padding:10px;border:1px solid #cbd5e1;background:${color};text-align:left">${escapeHtml(c.replaceAll('\u200b',''))}</th>`).join('');
 const body=rows.map(row=>`<tr>${columns.map(c=>`<td style="padding:9px;border:1px solid #cbd5e1;vertical-align:top">${escapeHtml(row[c]||'—')}</td>`).join('')}</tr>`).join('');
 return `<html><body style="font-family:Arial,sans-serif;color:#17243b;padding:24px"><h2 style="color:#4654c6">metaforge</h2><p>${escapeHtml(greeting)}</p><p>${escapeHtml(introduction).replaceAll('\n','<br>')}</p><table style="border-collapse:collapse;font-size:12px"><thead><tr>${cells}</tr></thead><tbody>${body}</tbody></table><p>Thank you. We look forward to your feedback.</p><p>Regards,<br>${escapeHtml(senderName)}<br>MetaForge IT Solutions</p></body></html>`;
}
