import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FS from 'expo-file-system/legacy';
import { Platform } from 'react-native';

const html = v => String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const csv = v => {
  const s=String(v??'');
  const safe=typeof v==='string' && /^\s*[=+@-]/.test(s) ? "'"+s : s;
  return '"'+safe.replace(/"/g,'""')+'"';
}; 
export function documentData(business,p,r) {
  const title=[business,'Stock movement report',p.name,p.pack,p.sku,p.unit];
  const dates=[r.start+' to '+r.end,r.kind,'Totals include all movements in the period'];
  const summary=['Opening','Added','Deducted','Closing'];
  const values=[r.opening,r.added,r.removed,r.closing];
  const heads=['Date','Movement','Party / note','Unit price (₹)','Change','Balance'];
  const lines=r.rows.map(x=>[x.date,x.type,x.note,x.unitPrice,x.delta,x.balance]);
  const cells=(a,t='td')=>a.map(v=>'<'+t+'>'+html(v)+'</'+t+'>').join('');
  const content=`<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @page{size:A4;margin:16mm}body{font:13px sans-serif;color:#183c34}
    h1{font-size:26px;margin:8px 0}header{border-top:6px solid #0a4d3c;padding-top:16px}
    table{width:100%;border-collapse:collapse;margin:18px 0}th,td{text-align:left;padding:9px 6px;border-bottom:1px solid #dce7e3;overflow-wrap:anywhere}
    th{background:#eaf3ef}tr{break-inside:avoid}thead{display:table-header-group}
    td:last-child,th:last-child{text-align:right}
    small{color:#526967}tr:nth-child(even){background:#f7faf9}
    </style></head><body><header>AQUA CREDIT &nbsp; / &nbsp; ${html(business)}</header>
    <h1>Stock movement report</h1><b>${html(title.slice(2).filter(Boolean).join(' · '))}</b>
    <p>${html(dates.slice(0,2).join(' · '))}</p><small>${dates[2]}</small>
    <table><tr>${cells(summary,'th')}</tr><tr>${cells(values)}</tr></table>
    <table><thead><tr>${cells(heads,'th')}</tr></thead><tbody>
    ${lines.map(a=>'<tr>'+cells(a)+'</tr>').join('')||'<tr><td colspan="6">No movements in this selection</td></tr>'}
    </tbody></table><small>Phase 1 · Local demo data · Quantities in ${html(p.unit)}</small></body></html>`;
  return {html:content,csv:'\uFEFF'+[title,dates,summary,values,heads,...lines].map(a=>a.map(csv).join(',')).join('\r\n')};
}
export async function exportStock(business,p,r,format,save) {
  const doc=documentData(business,p,r);
  const pdf=format==='pdf',mime=pdf?'application/pdf':'text/csv';
  const name='Stock-'+p.sku.replace(/[^a-z0-9_-]/gi,'_')+'-'+r.end+'-'+Date.now()+'.'+format;
  if(Platform.OS==='web'){
    if(pdf) return Print.printAsync({html:doc.html});
    const link=document.createElement('a');
    link.href='data:text/csv;charset=utf-8,'+encodeURIComponent(doc.csv);
    link.download=name; link.click(); return;
  }
  const uri=FS.cacheDirectory+name;
  if(pdf) {
    const file=await Print.printToFileAsync({html:doc.html});
    await FS.moveAsync({from:file.uri,to:uri});
  } else await FS.writeAsStringAsync(uri,doc.csv);
  if(save && Platform.OS==='android'){
    const saf=FS.StorageAccessFramework;
    const dir=await saf.requestDirectoryPermissionsAsync();
    if(!dir.granted)return;
    const dest=await saf.createFileAsync(dir.directoryUri,name,mime);
    const opts={encoding:FS.EncodingType.Base64};
    await FS.writeAsStringAsync(dest,await FS.readAsStringAsync(uri,opts),opts);
    return 'Saved to your selected folder.';
  }
  if(!await Sharing.isAvailableAsync())throw new Error('Sharing is unavailable on this device.');
  await Sharing.shareAsync(uri,{mimeType:mime,UTI:pdf?'com.adobe.pdf':'public.comma-separated-values-text',dialogTitle:'Save or share stock report'});
}
