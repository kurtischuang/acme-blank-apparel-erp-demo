import {stock,unitPrice,warehouses} from './data.js';
import {validateCart} from './domain.js';

export const shortageItems = order => (order?.items||[]).filter(line=>line.shortage>0);
export const findFollowUp = (orders,number) => orders.find(order=>order.sourceOrderNumber===number&&order.status==='Placed');

export function buildShortageCart(source,warehouseId){
  if(!source||source.recordType!=='historical')throw new Error('The original order could not be found.');
  const items=shortageItems(source);
  if(!items.length)throw new Error('This order has no unfulfilled shortage items.');
  if(!warehouses.some(w=>w.id===warehouseId))throw new Error('Select a fulfillment warehouse.');
  if(items.some(l=>l.warehouseId===warehouseId))throw new Error('Choose a different warehouse from the original shipment.');
  const lines=items.map(l=>({productId:l.productId,color:l.color,size:l.size,warehouseId,quantity:l.shortage,price:unitPrice(l.productId,l.size),overridden:false}));
  const error=validateCart(lines);if(error)throw new Error(error);
  return lines;
}

export function validateFollowUp(source,accountId,lines,orders){
  if(!source||source.account.number!==accountId)return 'The follow-up order must use the original customer account.';
  if(findFollowUp(orders,source.orderNumber))return 'A new order has already been placed for this shortage. Open the linked order instead.';
  const needed=shortageItems(source);
  if(!needed.length)return 'The original order has no shortage items.';
  const key=l=>[l.productId,l.color,l.size].join('|');
  const requested=new Map();
  for(const line of lines){
    const original=needed.find(l=>key(l)===key(line));
    if(!original)return 'The shortage follow-up must contain only the originally unshipped items.';
    if(line.warehouseId===original.warehouseId)return 'Source the shortage items from a different warehouse.';
    requested.set(key(line),(requested.get(key(line))||0)+line.quantity);
  }
  if(needed.some(l=>requested.get(key(l))!==l.shortage))return 'The new order must match the unshipped shortage quantities exactly.';
  return validateCart(lines);
}

export function availableSources(source){
  const items=shortageItems(source);
  return warehouses.map(w=>({...w,available:Math.min(...items.map(l=>stock(l.productId,l.color,w.id,l.size))),eligible:items.length>0&&items.every(l=>l.warehouseId!==w.id&&stock(l.productId,l.color,w.id,l.size)>=l.shortage)}));
}
