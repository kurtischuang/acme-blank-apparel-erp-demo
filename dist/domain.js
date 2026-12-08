import {products,warehouses,sizes,stock} from './data.js';
export const money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
export const lineKey=line=>[line.productId,line.color,line.warehouseId,line.size].join('|');
export function validateCart(lines){
  if(!lines.length) return 'Add at least one item to the cart.';
  const quantities=new Map();
  for(const l of lines){
    const p=products.find(p=>p.id===l.productId);
    if(!p||!p.colors.some(c=>c.name===l.color)||!sizes.includes(l.size)||!warehouses.some(w=>w.id===l.warehouseId)) return 'An item is no longer in the catalog.';
    if(!Number.isSafeInteger(l.quantity)||l.quantity<1) return 'Quantities must be positive whole numbers.';
    if(!Number.isSafeInteger(l.price)||l.price<1||l.price>1000000) return 'Unit prices must be between $0.01 and $10,000.00.';
    const key=lineKey(l), qty=(quantities.get(key)||0)+l.quantity;quantities.set(key,qty);
    if(qty>stock(l.productId,l.color,l.warehouseId,l.size)) return `${l.productId}, ${l.color}, ${l.size}: requested quantity exceeds available stock.`;
  }
  return null;
}
export function totals(lines,shipping={},taxRate=0){
  const subtotal=lines.reduce((sum,l)=>sum+l.price*l.quantity,0);
  const groups=[...new Set(lines.map(l=>l.warehouseId))];
  const freight=groups.map(id=>{
    const setting=shipping[id]||{};
    const base=setting.method==='express'?2495:subtotal>=20000?0:1295;
    const cost=setting.collect?0:setting.override!==''&&setting.override!=null?Math.round(Number(setting.override)*100):base;
    return {warehouseId:id,cost};
  });
  const shippingTotal=freight.reduce((sum,g)=>sum+g.cost,0);
  const tax=Math.round(subtotal*taxRate);
  return {subtotal,shipping:shippingTotal,tax,lostCashDiscount:0,total:subtotal+shippingTotal+tax,pieces:lines.reduce((n,l)=>n+l.quantity,0),freight};
}
export function deliveryDate(warehouseId,method='ground',now=new Date()){
  // Demo estimate: starts on the next business day; does not model carrier holidays/cutoffs.
  let days=method==='express'?1:warehouses.find(w=>w.id===warehouseId).days;
  const d=new Date(now);while(days>0){d.setDate(d.getDate()+1);if(d.getDay()!==0&&d.getDay()!==6)days--;}
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
export function validateCheckout(account,checkout,lines){
  const cartError=validateCart(lines);if(cartError)return cartError;
  if(!account||account.status!=='Active')return 'Select an active account.';
  const address=checkout.address;
  if(!address||!['name','street','city','state','zip'].every(k=>String(address[k]||'').trim()))return 'Complete the shipping address.';
  if(!checkout.po?.trim())return 'Enter a PO number.';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(checkout.email||''))return 'Enter a valid notification email.';
  if(!checkout.comment1?.trim())return 'Enter how the order was taken and with whom in Comment 1.';
  if(!['English','Spanish','French'].includes(checkout.language))return 'Choose a notification language.';
  if(!['Credit Card','Cash in Advance',...(account.terms==='Net 30'?['Net 30']:[])].includes(checkout.billing))return 'Choose an available billing method.';
  if(checkout.billing==='Credit Card'){
    const card=account.cards.find(c=>c.id===checkout.cardId);
    if(!card)return 'Select a saved card.';
    if(checkout.channel==='Phone'&&checkout.last4!==card.last4)return 'The last four digits do not match the selected saved card.';
  }
  for(const id of new Set(lines.map(l=>l.warehouseId))){
    const s=checkout.shipping?.[id]||{};
    if(!['ground','express'].includes(s.method))return 'Choose a shipping method for each warehouse.';
    if(s.collect&&!s.collectNumber?.trim())return 'Enter a freight collect account number.';
    if(s.override!==''&&s.override!=null&&(!Number.isFinite(Number(s.override))||Number(s.override)<0||Number(s.override)>10000))return 'Freight overrides must be between $0 and $10,000.';
    if(s.override!==''&&s.override!=null&&!checkout.comment2?.trim())return 'Document the freight override approval in Comment 2.';
  }
  if(lines.some(l=>l.overridden)&&(!checkout.quote?.trim()||!checkout.comment2?.trim()))return 'Add the quote number and approval in Comment 2 for adjusted prices.';
  return null;
}
export function createOrder(account,checkout,lines,id,now=new Date()){
  const error=validateCheckout(account,checkout,lines);if(error)throw new Error(error);
  return structuredClone({schemaVersion:1,demo:true,success:true,error:null,orderType:'Sales order',sourceOrderNumber:checkout.sourceOrderNumber||null,reason:checkout.sourceOrderNumber?'Shortage follow-up':'Standard purchase',customerAuthorizedAt:checkout.customerAuthorizedAt||null,orderNumber:id,status:'Placed',placedAt:now.toISOString(),account:{number:account.id,name:account.name,contact:account.contact},shippingAddress:checkout.address,attention:checkout.attention,poNumber:checkout.po,notificationEmail:checkout.email,language:checkout.language,channel:checkout.channel,comments:[checkout.comment1,checkout.comment2],quoteNumber:checkout.quote,payment:{method:checkout.billing,cardLast4:checkout.billing==='Credit Card'?account.cards.find(c=>c.id===checkout.cardId).last4:null},items:lines.map(l=>({...l,brand:products.find(p=>p.id===l.productId).brand,description:products.find(p=>p.id===l.productId).name,lineTotal:l.price*l.quantity})),shipments:[...new Set(lines.map(l=>l.warehouseId))].map(id=>({warehouseId:id,warehouse:warehouses.find(w=>w.id===id).city,method:checkout.shipping[id].method,estimatedDelivery:deliveryDate(id,checkout.shipping[id].method,now),...checkout.shipping[id]})),currency:'USD',amountsIn:'cents',totals:totals(lines,checkout.shipping,account.taxRate)});
}
