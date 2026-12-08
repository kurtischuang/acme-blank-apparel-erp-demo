// Fictional demo fixtures. No customer, product, or order data copied from the PDF.
export const accounts = [
  { id:'730184', name:'Juniper Print Co.', contact:'Morgan Ellis', email:'orders@juniper-print.example', phone:'503-555-0142', terms:'Credit Card', note:'Confirm the receiving contact before submitting. Deliveries accepted Monday–Friday, 9 AM–4 PM.', status:'Active', taxRate:0, cards:[{id:'visa-4242',label:'Visa ending in 4242',last4:'4242'},{id:'mc-8210',label:'Mastercard ending in 8210',last4:'8210'}], addresses:[{id:'juniper-main',name:'Juniper Print Co.',street:'1840 Sample Avenue',suite:'Suite 210',city:'Portland',state:'OR',zip:'97205'},{id:'juniper-studio',name:'Juniper Production Studio',street:'72 Fictional Way',suite:'Dock B',city:'Salem',state:'OR',zip:'97301'}] },
  { id:'730296', name:'Harbor & Thread Studio', contact:'Avery Chen', email:'purchasing@harbor-thread.example', phone:'206-555-0176', terms:'Net 30', note:'PO number required. Ship to the production studio; no residential deliveries.', status:'Active', taxRate:0, cards:[{id:'visa-6308',label:'Visa ending in 6308',last4:'6308'}], addresses:[{id:'harbor-main',name:'Harbor & Thread Studio',street:'625 Example Street',suite:'Unit 8',city:'Seattle',state:'WA',zip:'98104'}] },
  { id:'730417', name:'Copperline Teamwear', contact:'Jordan Reed', email:'hello@copperline.example', phone:'303-555-0193', terms:'Credit Card', note:'Account inactive. Do not accept new orders.', status:'Inactive', taxRate:0, cards:[], addresses:[{id:'copper-main',name:'Copperline Teamwear',street:'90 Demo Lane',suite:'',city:'Denver',state:'CO',zip:'80202'}] }
];
export const sizes = ['S','M','L','XL','2XL','3XL'];
export const products = [
  {id:'CF280',brand:'Cedar Field',name:'Everyday Fleece Hoodie',category:'Fleece',price:1480,kind:'hoodie',description:'A soft, midweight fleece with a lined hood, ribbed cuffs, and front pouch pocket. 80/20 cotton-poly blend. Unisex fit.',colors:[{name:'Glacier Blue',hex:'#9cbacf'},{name:'Forest',hex:'#526e5f'},{name:'Black',hex:'#33383d'},{name:'Oat',hex:'#d9c9af'},{name:'Burgundy',hex:'#7e4652'}]},
  {id:'NP100',brand:'North Pine',name:'Essential Cotton Tee',category:'T-Shirts',price:425,kind:'tee',description:'A dependable everyday tee in soft ringspun cotton. Lightweight, pre-shrunk, with a classic crew neck. Unisex fit.',colors:[{name:'White',hex:'#f0f0ea'},{name:'Navy',hex:'#344a68'},{name:'Black',hex:'#33383d'},{name:'Clay',hex:'#b77b68'}]},
  {id:'AT450',brand:'Atlas Supply',name:'Performance Quarter-Zip',category:'Performance',price:2375,kind:'quarter',description:'A lightweight performance layer with moisture-wicking fabric, stand collar, and quarter-length zipper. Unisex fit.',colors:[{name:'Slate',hex:'#75828d'},{name:'Navy',hex:'#344a68'},{name:'Forest',hex:'#526e5f'}]}
];
export const warehouses = [
  {id:'west',name:'West Distribution',city:'Sacramento, CA',cutoff:'2:30 PM PT',days:2},
  {id:'central',name:'Central Distribution',city:'Kansas City, MO',cutoff:'3:00 PM CT',days:4},
  {id:'east',name:'East Distribution',city:'Columbus, OH',cutoff:'4:00 PM ET',days:5}
];
export function stock(productId, color, warehouseId, size) {
  // The historical shortage scenario: the original warehouse cannot fill the mediums.
  if(productId==='NP100'&&color==='Navy'&&size==='M'){
    return {west:0,central:96,east:48}[warehouseId]??0;
  }
  const p=products.findIndex(x=>x.id===productId), w=warehouses.findIndex(x=>x.id===warehouseId), s=sizes.indexOf(size);
  if(p<0||w<0||s<0) return 0;
  const c=products[p].colors.findIndex(x=>x.name===color);
  if(c<0) return 0;
  if((p+c+w+s)%9===5) return 0;
  return [186,324,271,142,68,34][s]+p*17+w*23+c*11;
}
export function unitPrice(productId,size){return products.find(p=>p.id===productId).price+(size==='2XL'?200:size==='3XL'?300:0);}

export const historicalOrders = [{
  recordType:'historical', orderNumber:'SO-104872', orderType:'Sales order', status:'Partially shipped',
  placedAt:'2026-12-02T15:18:00Z', account:{number:'730184',name:'Juniper Print Co.',contact:'Morgan Ellis'},
  poNumber:'JUN-3186', shippingAddress:{...accounts[0].addresses[0]}, attention:'Morgan Ellis',
  notificationEmail:accounts[0].email, payment:{method:'Credit Card',cardLast4:'4242'},
  items:[
    {productId:'NP100',color:'Navy',size:'S',warehouseId:'west',quantity:40,shipped:40,shortage:0,billedQuantity:40,price:425,lineTotal:17000,status:'Shipped'},
    {productId:'NP100',color:'Navy',size:'M',warehouseId:'west',quantity:20,shipped:0,shortage:20,billedQuantity:0,price:425,lineTotal:0,status:'Closed — shortage'}
  ],
  totals:{requestedMerchandise:25500,subtotal:17000,shipping:1295,tax:0,lostCashDiscount:0,total:18295,pieces:60,shippedPieces:40,shortagePieces:20,unbilled:8500},
  shipments:[{warehouseId:'west',warehouse:'Sacramento, CA',method:'ground',pieces:40,status:'Delivered',deliveredAt:'2026-12-04',trackingReference:'PKG-804126',contents:'NP100 · Navy · S × 40'}],
  changelog:[
    {at:'2026-12-02T15:18:00Z',actor:'Order Entry',event:'Order received',detail:'60 pieces ordered: NP100 Navy, 40 Small and 20 Medium. Allocated to Sacramento, CA.'},
    {at:'2026-12-02T18:42:00Z',actor:'Warehouse Control',event:'Shortage recorded',detail:'20 Medium NP100 Navy tees could not be picked. Available quantity at Sacramento: 0. Medium quantity shipped: 0. The shortage line was closed; no backorder or parcel was created for these items.'},
    {at:'2026-12-02T18:45:00Z',actor:'Billing',event:'Invoice adjusted',detail:'20 Medium items excluded from billing: $85.00 not charged. Customer billed only for 40 Small tees ($170.00) and ground freight ($12.95). Total charged: $182.95. No refund is due for the unshipped mediums.'},
    {at:'2026-12-02T20:10:00Z',actor:'Shipping',event:'Shipment dispatched',detail:'Package PKG-804126 dispatched with 40 Small NP100 Navy tees. No Medium items included.'},
    {at:'2026-12-04T19:25:00Z',actor:'Carrier Update',event:'Delivery confirmed',detail:'Package PKG-804126 delivered to the receiving desk. The 20 Medium items remain unfulfilled and unbilled.'}
  ]
}];
