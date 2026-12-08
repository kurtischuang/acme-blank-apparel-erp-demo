import {accounts} from './data.js';
import {totals} from './domain.js';

// Upgrade existing browser data once when adopting the larger demo volumes.
export function migrateOrderVolumes(saved){
  if(!saved || saved.volumeVersion>=2)return saved;
  const next=structuredClone(saved);
  next.cart=(next.cart||[]).map(line=>({...line,quantity:line.quantity*10}));
  next.orders=(next.orders||[]).map(order=>{
    const items=order.items.map(line=>({...line,quantity:line.quantity*10,lineTotal:line.price*line.quantity*10}));
    const shipping=Object.fromEntries(order.shipments.map(s=>[s.warehouseId,s]));
    const taxRate=accounts.find(a=>a.id===order.account.number)?.taxRate||0;
    return {...order,items,totals:totals(items,shipping,taxRate),shipments:order.shipments.map(s=>s.pieces==null?s:{...s,pieces:s.pieces*10})};
  });
  next.volumeVersion=2;
  return next;
}
