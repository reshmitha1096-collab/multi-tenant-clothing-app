// ══════════════════════════════════════════════════════
// INVOICE REGISTRY — single source of truth
// generate() is the ONLY place invoice numbers are created
// ══════════════════════════════════════════════════════
const InvoiceRegistry=(function(){
  const lastSeq={};const usedNums=new Set();
  function seed(list){
    // Sort by created date ASC so seed() registers numbers in the correct order
    const sorted=[...list].sort((a,b)=>a.created.localeCompare(b.created));
    sorted.forEach(o=>{
      if(!o.invNum)return;
      usedNums.add(o.invNum);
      const p=o.invNum.split('-');
      if(p.length!==5)return;
      const k=p[1]+'-'+p[2]+'-'+p[3];
      const s=parseInt(p[4],10);
      if(!isNaN(s)&&(!lastSeq[k]||lastSeq[k]<s))lastSeq[k]=s;
    });
  }
  function generate(locCd,isoDate){
    const d=new Date((isoDate||new Date().toISOString().split('T')[0])+'T00:00:00');
    const yr=String(d.getFullYear());
    const mo=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][d.getMonth()];
    const k=locCd+'-'+yr+'-'+mo;
    if(!lastSeq[k])lastSeq[k]=0;
    let c;
    do{lastSeq[k]++;if(lastSeq[k]>999)lastSeq[k]=1;c='ALT-'+locCd+'-'+yr+'-'+mo+'-'+String(lastSeq[k]).padStart(3,'0');}
    while(usedNums.has(c));
    usedNums.add(c);return c;
  }
  return{seed,generate};
})();

// ── CONSTANTS ─────────────────────────────────────────
const USERS=[{id:1,fn:'Sarah',ln:'Johnson',em:'admin@ams.com',role:'Admin',loc:'Head Office',status:'Active'},{id:2,fn:'Mark',ln:'Williams',em:'licensee@ams.com',role:'Licensee',loc:'Maryland Branch',status:'Active'},{id:3,fn:'Emily',ln:'Chen',em:'staff@ams.com',role:'Staff',loc:'Maryland Branch',status:'Active'},{id:4,fn:'Mel',ln:'Carter',em:'melcar@yahoo.com.au',role:'Staff',loc:'Head Office',status:'Active'}];
const LOCS_SEED=[{id:1,nm:'Head Office',cd:'HO',ty:'Head Office',ph:'03 9000 0000',ad:'1 Main St, Melbourne VIC 3000',status:'Active'},{id:2,nm:'Maryland Branch',cd:'MD',ty:'Licensee Branch',ph:'0412 345 678',ad:'45 Maryland Ave, Maryland NSW 2287',status:'Active'}];
const BIZ={name:'AltEm Stitches',abn:'ABN 12 345 678 901',email:'info@altemstitches.com.au',GST:0.10,terms:'Payment is due upon collection.\nWe accept cash, EFTPOS and bank transfer.\nAll alterations are guaranteed. Thank you!'};
const AVCOLS=['#1B4F72','#1E8449','#7D3C98','#CA6F1E','#1A5276','#117A65'];
const MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MF=['January','February','March','April','May','June','July','August','September','October','November','December'];
const SL={NEW:'New',IN_PROGRESS:'In progress',READY_FOR_COLLECTION:'Ready',COLLECTED:'Collected',CANCELLED:'Cancelled'};
const SC={NEW:'b-new',IN_PROGRESS:'b-progress',READY_FOR_COLLECTION:'b-ready',COLLECTED:'b-collected',CANCELLED:'b-cancelled'};
const SF=['NEW','IN_PROGRESS','READY_FOR_COLLECTION','COLLECTED'];
const CI={Email:'📧',SMS:'💬',WhatsApp:'🟢',None:'🚫'};
const AS=['NEW','IN_PROGRESS','READY_FOR_COLLECTION'];
const CC=[{bg:'#EAF0FB',ic:'#1B4F72'},{bg:'#E0F4F4',ic:'#0E7490'},{bg:'#F3E8FF',ic:'#7E22CE'},{bg:'#FFE4E6',ic:'#BE123C'},{bg:'#FEF3C7',ic:'#B45309'},{bg:'#D1FAE5',ic:'#065F46'},{bg:'#E0E7FF',ic:'#3730A3'},{bg:'#FCE7F3',ic:'#9D174D'},{bg:'#FFEDD5',ic:'#C2410C'},{bg:'#F1F5F9',ic:'#334155'}];
const PRI_ORDER={Urgent:1,Express:2,Normal:3};

let garmentTypes=[
  {id:'pants',name:'Pants',emoji:'👖',colorIdx:0,active:true,alterations:['Hem — shorten','Hem — lengthen','Waist — take in','Waist — let out','Sides — take in','Sides — let out','Leg taper','Zip replacement']},
  {id:'shirt',name:'Shirt',emoji:'👔',colorIdx:6,active:true,alterations:['Collar replacement','Sleeve — shorten','Sleeve — lengthen','Sides — take in','Sides — let out','Cuff replacement','Button replacement']},
  {id:'dress',name:'Dress',emoji:'👗',colorIdx:3,active:true,alterations:['Hem — shorten','Hem — lengthen','Waist — take in','Waist — let out','Bust — take in','Shoulder — take in','Strap adjustment','Zip replacement']},
  {id:'skirt',name:'Skirt',emoji:'🩱',colorIdx:7,active:true,alterations:['Hem — shorten','Hem — lengthen','Waist — take in','Waist — let out','Zip replacement']},
  {id:'jacket',name:'Jacket',emoji:'🧥',colorIdx:9,active:true,alterations:['Sleeve — shorten','Sleeve — lengthen','Sides — take in','Lining replacement','Button replacement']},
  {id:'uniform',name:'Uniform',emoji:'🦺',colorIdx:4,active:true,alterations:['Hem — shorten','Waist — take in','Sleeve — shorten','Badge/patch attachment']},
  {id:'blouse',name:'Blouse',emoji:'👚',colorIdx:1,active:true,alterations:['Sides — take in','Sleeve — shorten','Collar adjustment','Hem — shorten']},
  {id:'formal',name:'Formal wear',emoji:'🤵',colorIdx:9,active:true,alterations:['Hem — shorten','Waist — take in','Bust — take in','Sleeve — shorten','Full alteration']},
  {id:'bridal',name:'Bridal',emoji:'👰',colorIdx:7,active:true,alterations:['Hem — shorten','Waist — take in','Bust — take in','Strap adjustment','Bustle addition','Full alteration']},
  {id:'curtains',name:'Curtains',emoji:'🪟',colorIdx:2,active:true,alterations:['Hem — shorten','Hem — lengthen','Width adjustment','Eyelet fitting']},
  {id:'special',name:'Special order',emoji:'⭐',colorIdx:4,active:true,alterations:['Custom alteration','Full remake','Repair','Resize']},
];

let customers=[
  {id:1,fn:'Maria',ln:'Santos',mob:'0412345678',land:'',email:'maria@email.com',loc:'Maryland Branch',type:'Regular',commPref:'WhatsApp',status:'Active'},
  {id:2,fn:'James',ln:'Wong',mob:'0423456789',land:'0391234567',email:'james.wong@gmail.com',loc:'Maryland Branch',type:'VIP',commPref:'Email',status:'Active'},
  {id:3,fn:'Priya',ln:'Nair',mob:'0434567890',land:'',email:'',loc:'Maryland Branch',type:'Regular',commPref:'SMS',status:'Active'},
  {id:4,fn:'Tom',ln:'Baker',mob:'0445678901',land:'0287654321',email:'tom.baker@work.com',loc:'Head Office',type:'Business',commPref:'Email',status:'Active'},
  {id:5,fn:'Lisa',ln:'Chen',mob:'0456789012',land:'',email:'lisa.c@hotmail.com',loc:'Head Office',type:'Regular',commPref:'SMS',status:'Active'},
];

// ════════════════════════════════════════════════════════════════════
// CORRECTED SEED ORDERS — invoice numbers follow CREATION DATE order
// per location per month. Numbers assigned here must match chronology.
//
// MD-2026-JAN: 1 order → -001 (Tom's HO is separate)
// HO-2026-JAN: 1 order → -001
// MD-2026-FEB: 1 order → -001
// HO-2026-JAN: already assigned → HO-2026-JAN-001 is Tom's
// MD-2026-JUN (sorted by created):
//   08/Jun → Maria Santos (bridal)     → ALT-MD-2026-JUN-001 ✅ (earliest)
//   10/Jun → James Wong  (pants+jacket)→ ALT-MD-2026-JUN-002 ✅
//   12/Jun → Maria Santos (dress)      → ALT-MD-2026-JUN-003 ✅
//   13/Jun → Priya Nair  (jacket)      → ALT-MD-2026-JUN-004 ✅
//   14/Jun → Priya Nair  (shirt)       → ALT-MD-2026-JUN-005 ✅
// HO-2026-JUN:
//   11/Jun → Tom Baker   (formal)      → ALT-HO-2026-JUN-001 ✅
//   12/Jun → Lisa Chen   (dress)       → ALT-HO-2026-JUN-002 ✅
//   15/Jun → Tom Baker   (shirt)       → ALT-HO-2026-JUN-003 ✅
// ════════════════════════════════════════════════════════════════════
let orders=[
  // ── MD-2026-JAN ──────────────────────────────────────
  {id:1,invNum:'ALT-MD-2026-JAN-001',custId:1,loc:'Maryland Branch',status:'READY_FOR_COLLECTION',workStatus:'Completed',due:'2026-06-14',priority:'Normal',notes:'',deliveryMethod:'WhatsApp',
   garments:[{type:'Pants',gid:'pants',desc:'Blue trousers',alterations:[{name:'Hem — shorten',extraCost:20,notes:''},{name:'Waist — take in',extraCost:15,notes:''}],material:0,addnotes:''},{type:'Pants',gid:'pants',desc:'Black chinos',alterations:[{name:'Hem — shorten',extraCost:20,notes:''}],material:0,addnotes:''}],
   created:'2026-01-10',createdBy:'Emily Chen',collected:null,commLog:[],cancelInfo:null,discount:null,payments:[],paymentStatus:'Unpaid',amountPaid:0},

  // ── MD-2026-FEB ──────────────────────────────────────
  {id:2,invNum:'ALT-MD-2026-FEB-001',custId:2,loc:'Maryland Branch',status:'IN_PROGRESS',workStatus:'In Progress',due:'2026-06-16',priority:'Urgent',notes:'',deliveryMethod:'Email',
   garments:[{type:'Dress',gid:'dress',desc:'Evening gown',alterations:[{name:'Waist — take in',extraCost:45,notes:''},{name:'Bust — take in',extraCost:35,notes:'Allow extra for lining'}],material:15,addnotes:'Intricate stitching'}],
   created:'2026-02-10',createdBy:'Emily Chen',collected:null,commLog:[],cancelInfo:null,discount:{type:'pct',value:10,reason:'VIP customer',notes:'',appliedBy:'Mark Williams',appliedAt:'10/Feb/2026 11:00'},payments:[{id:'p1',method:'EFTPOS',amount:50,date:'2026-02-10',staff:'Emily Chen',cardType:'Visa',last4:'4242',notes:'',voided:false,voidReason:null,voidNotes:null,voidedBy:null,voidedAt:null}],paymentStatus:'Partial',amountPaid:50},

  // ── HO-2026-JAN ──────────────────────────────────────
  {id:3,invNum:'ALT-HO-2026-JAN-001',custId:4,loc:'Head Office',status:'COLLECTED',workStatus:'Collected',due:'2026-01-20',priority:'Normal',notes:'',deliveryMethod:'Email',
   garments:[{type:'Shirt',gid:'shirt',desc:'Dress shirt',alterations:[{name:'Sides — take in',extraCost:25,notes:''}],material:0,addnotes:''}],
   created:'2026-01-05',createdBy:'Sarah Johnson',collected:{date:'20/Jan/2026',time:'14:32',by:'Sarah Johnson'},commLog:[],cancelInfo:null,discount:{type:'fixed',value:5,reason:'Loyalty discount',notes:'',appliedBy:'Sarah Johnson',appliedAt:'05/Jan/2026 09:05'},payments:[{id:'p2',method:'Cash',amount:22,date:'2026-01-20',staff:'Sarah Johnson',notes:'Full payment on collection',voided:false,voidReason:null,voidNotes:null,voidedBy:null,voidedAt:null}],paymentStatus:'Paid',amountPaid:22},

  // ── MD-2026-JUN: ordered strictly by created date ────
  // 08 Jun — Maria Santos — BRIDAL (earliest MD-JUN order → -001)
  {id:4,invNum:'ALT-MD-2026-JUN-001',custId:1,loc:'Maryland Branch',status:'IN_PROGRESS',workStatus:'In Progress',due:'2026-06-11',priority:'Urgent',notes:'Customer waiting — wedding is 20 Jun',deliveryMethod:'WhatsApp',
   garments:[{type:'Bridal',gid:'bridal',desc:'Wedding dress — ivory lace',alterations:[{name:'Waist — take in',extraCost:80,notes:'Significant take-in needed'},{name:'Hem — shorten',extraCost:60,notes:'Floor length to ankle'}],material:30,addnotes:'Fragile lace — handle with care'}],
   created:'2026-06-08',createdBy:'Emily Chen',collected:null,commLog:[],cancelInfo:null,discount:null,payments:[],paymentStatus:'Unpaid',amountPaid:0},

  // 10 Jun — James Wong — PANTS + JACKET → -002
  {id:5,invNum:'ALT-MD-2026-JUN-002',custId:2,loc:'Maryland Branch',status:'IN_PROGRESS',workStatus:'In Progress',due:'2026-06-15',priority:'Normal',notes:'',deliveryMethod:'Email',
   garments:[{type:'Pants',gid:'pants',desc:'Grey trousers',alterations:[{name:'Leg taper',extraCost:30,notes:''}],material:0,addnotes:''},{type:'Jacket',gid:'jacket',desc:'Grey blazer',alterations:[{name:'Sleeve — shorten',extraCost:25,notes:''}],material:0,addnotes:''}],
   created:'2026-06-10',createdBy:'Mark Williams',collected:null,commLog:[],cancelInfo:null,discount:null,payments:[],paymentStatus:'Unpaid',amountPaid:0},

  // 12 Jun — Maria Santos — DRESS (wedding rehearsal) → -003
  {id:6,invNum:'ALT-MD-2026-JUN-003',custId:1,loc:'Maryland Branch',status:'NEW',workStatus:'New',due:'2026-06-15',priority:'Express',notes:'Rush job',deliveryMethod:'WhatsApp',
   garments:[{type:'Dress',gid:'dress',desc:'Wedding rehearsal dress',alterations:[{name:'Hem — shorten',extraCost:40,notes:'Very urgent'}],material:10,addnotes:''}],
   created:'2026-06-12',createdBy:'Emily Chen',collected:null,commLog:[],cancelInfo:null,discount:null,payments:[],paymentStatus:'Unpaid',amountPaid:0},

  // 13 Jun — Priya Nair — JACKET → -004
  {id:7,invNum:'ALT-MD-2026-JUN-004',custId:3,loc:'Maryland Branch',status:'NEW',workStatus:'New',due:'2026-06-20',priority:'Normal',notes:'',deliveryMethod:'SMS',
   garments:[{type:'Jacket',gid:'jacket',desc:'Wool blazer',alterations:[{name:'Sleeve — shorten',extraCost:30,notes:''}],material:5,addnotes:''}],
   created:'2026-06-13',createdBy:'Mark Williams',collected:null,commLog:[],cancelInfo:null,discount:null,payments:[],paymentStatus:'Unpaid',amountPaid:0},

  // 14 Jun — Priya Nair — SHIRT → -005
  {id:8,invNum:'ALT-MD-2026-JUN-005',custId:3,loc:'Maryland Branch',status:'NEW',workStatus:'New',due:'2026-06-18',priority:'Urgent',notes:'',deliveryMethod:'SMS',
   garments:[{type:'Shirt',gid:'shirt',desc:'Formal shirt',alterations:[{name:'Sleeve — shorten',extraCost:25,notes:''},{name:'Sides — take in',extraCost:20,notes:'Extra tight fit'}],material:0,addnotes:''}],
   created:'2026-06-14',createdBy:'Emily Chen',collected:null,commLog:[],cancelInfo:null,discount:null,payments:[],paymentStatus:'Unpaid',amountPaid:0},

  // ── HO-2026-JUN: ordered strictly by created date ────
  // 11 Jun — Tom Baker — FORMAL WEAR → HO-JUN-001
  {id:9,invNum:'ALT-HO-2026-JUN-001',custId:4,loc:'Head Office',status:'NEW',workStatus:'New',due:'2026-06-17',priority:'Normal',notes:'',deliveryMethod:'Email',
   garments:[{type:'Formal wear',gid:'formal',desc:'Full suit',alterations:[{name:'Hem — shorten',extraCost:35,notes:''},{name:'Waist — take in',extraCost:45,notes:''}],material:20,addnotes:''}],
   created:'2026-06-11',createdBy:'Sarah Johnson',collected:null,commLog:[],cancelInfo:null,discount:null,payments:[],paymentStatus:'Unpaid',amountPaid:0},

  // 12 Jun — Lisa Chen — DRESS → HO-JUN-002
  {id:10,invNum:'ALT-HO-2026-JUN-002',custId:5,loc:'Head Office',status:'NEW',workStatus:'New',due:'2026-06-17',priority:'Urgent',notes:'',deliveryMethod:'SMS',
   garments:[{type:'Dress',gid:'dress',desc:'Evening dress',alterations:[{name:'Strap adjustment',extraCost:20,notes:''}],material:0,addnotes:''}],
   created:'2026-06-12',createdBy:'Sarah Johnson',collected:null,commLog:[],cancelInfo:null,discount:null,payments:[],paymentStatus:'Unpaid',amountPaid:0},

  // 15 Jun — Tom Baker — SHIRT (due today HO) → HO-JUN-003
  {id:11,invNum:'ALT-HO-2026-JUN-003',custId:4,loc:'Head Office',status:'IN_PROGRESS',workStatus:'In Progress',due:'2026-06-15',priority:'Normal',notes:'',deliveryMethod:'Email',
   garments:[{type:'Shirt',gid:'shirt',desc:'Office shirt',alterations:[{name:'Sides — take in',extraCost:22,notes:''}],material:0,addnotes:''}],
   created:'2026-06-15',createdBy:'Sarah Johnson',collected:null,commLog:[],cancelInfo:null,discount:null,payments:[],paymentStatus:'Unpaid',amountPaid:0},

  // Test order 12 — Cancelled order (Maria Santos, MD)
  {id:12,invNum:'ALT-MD-2026-JUN-006',custId:1,loc:'Maryland Branch',status:'CANCELLED',due:'2026-06-19',priority:'Normal',notes:'Customer changed mind',deliveryMethod:'WhatsApp',workStatus:'Cancelled',
   garments:[{type:'Skirt',gid:'skirt',desc:'Blue skirt',alterations:[{name:'Hem — shorten',extraCost:25,notes:''}],material:0,addnotes:''}],
   created:'2026-06-16',createdBy:'Emily Chen',collected:null,commLog:[],
   cancelInfo:{reason:'Customer changed mind',notes:'Called to cancel same day',cancelledBy:'Emily Chen',cancelledAt:'16/Jun/2026 10:30'},
   discount:null,payments:[],paymentStatus:'Unpaid',amountPaid:0},

  // Test order 13 — Fully paid and collected (Tom Baker, HO)
  {id:13,invNum:'ALT-HO-2026-JUN-004',custId:4,loc:'Head Office',status:'COLLECTED',due:'2026-06-14',priority:'Normal',notes:'',deliveryMethod:'Email',workStatus:'Collected',
   garments:[{type:'Pants',gid:'pants',desc:'Navy trousers',alterations:[{name:'Hem — shorten',extraCost:30,notes:''}],material:0,addnotes:''}],
   created:'2026-06-13',createdBy:'Sarah Johnson',
   collected:{date:'14/Jun/2026',time:'11:20',by:'Sarah Johnson'},
   commLog:[],cancelInfo:null,discount:null,
   payments:[{id:'p3a',method:'Cash',amount:33,date:'2026-06-14',staff:'Sarah Johnson',notes:'Full payment on collection',voided:false,voidReason:null,voidNotes:null,voidedBy:null,voidedAt:null}],
   paymentStatus:'Paid',amountPaid:33},

  // Test order 14 — Partly paid, In Progress (Lisa Chen, HO)
  {id:14,invNum:'ALT-HO-2026-JUN-005',custId:5,loc:'Head Office',status:'IN_PROGRESS',due:'2026-06-20',priority:'Express',notes:'Rush alteration',deliveryMethod:'SMS',workStatus:'In Progress',
   garments:[{type:'Dress',gid:'dress',desc:'Red dress',alterations:[{name:'Waist — take in',extraCost:40,notes:''},{name:'Hem — shorten',extraCost:30,notes:''}],material:8,addnotes:'Careful with lining'}],
   created:'2026-06-16',createdBy:'Sarah Johnson',collected:null,commLog:[],cancelInfo:null,discount:null,
   payments:[{id:'p4',method:'EFTPOS',amount:40,date:'2026-06-16',staff:'Sarah Johnson',cardType:'Mastercard',last4:'9876',notes:'Deposit paid',voided:false,voidReason:null,voidNotes:null,voidedBy:null,voidedAt:null}],
   paymentStatus:'Partial',amountPaid:40}
];
InvoiceRegistry.seed(orders);

let users=[...USERS],locs=[...LOCS_SEED],cu=null;
let nuid=5,nlid=3,ncid=6,noid=15,ngid=100,npid=20;
let selCustId=null,selGarments=[],gDets={};
let ordDM=null,selComm=[],editCustId=null;
let calY=new Date().getFullYear(),calM=new Date().getMonth();
let mcY=new Date().getFullYear(),mcM=new Date().getMonth();
let selCalDay=null,cancelOrdId=null,selCancelReason=null,discOrdId=null;
let selGAdminId=null,newGColorIdx=0;
let draft={active:false};
let orderBranchName='';
let editingOrderId=null;

const NAV={
  Admin:[{S:'Operations'},{id:'dashboard',icon:'📊',lb:'Dashboard'},{id:'orders',icon:'📋',lb:'Orders'},{id:'invoices',icon:'🧾',lb:'Invoices'},{id:'workload',icon:'📅',lb:'Workload calendar'},{S:'People'},{id:'customers',icon:'👥',lb:'Customers'},{id:'users',icon:'👤',lb:'Users'},{id:'locations',icon:'📍',lb:'Locations'},{S:'Settings'},{id:'garments',icon:'🎽',lb:'Garments & alterations'}],
  Licensee:[{S:'Operations'},{id:'dashboard',icon:'📊',lb:'Dashboard'},{id:'orders',icon:'📋',lb:'Orders'},{id:'invoices',icon:'🧾',lb:'Invoices'},{id:'workload',icon:'📅',lb:'Workload calendar'},{S:'People'},{id:'customers',icon:'👥',lb:'Customers'},{S:'Settings'},{id:'garments',icon:'🎽',lb:'Garments (view only)'}],
  Staff:[{S:'Operations'},{id:'orders',icon:'📋',lb:'Orders'},{id:'invoices',icon:'🧾',lb:'Invoices'},{id:'workload',icon:'📅',lb:'Workload calendar'},{S:'People'},{id:'customers',icon:'👥',lb:'Customers'}],
};

// ── HELPERS ───────────────────────────────────────────
const normP=p=>(p||'').replace(/[\s\-().+]/g,'');
const fmtP=p=>{if(!p)return'';p=p.replace(/\D/g,'');return p.length===10?p.replace(/(\d{4})(\d{3})(\d{3})/,'$1 $2 $3'):p;};
const avCol=n=>{let h=0;for(let i=0;i<n.length;i++)h=n.charCodeAt(i)+((h<<5)-h);return AVCOLS[Math.abs(h)%AVCOLS.length];};
const nowStr=()=>{const n=new Date();return fd(n.toISOString().split('T')[0])+' '+n.toTimeString().slice(0,5);};
const fd=iso=>{if(!iso)return'—';const p=iso.split('-');if(p.length!==3)return iso;return`${p[2]}/${MS[parseInt(p[1])-1]}/${p[0]}`;};
const today=()=>new Date().toISOString().split('T')[0];
const gSub=g=>(g.alterations||[]).reduce((s,a)=>s+(a.extraCost||0),0)+(g.material||0);
const oPreGST=o=>o.garments.reduce((s,g)=>s+gSub(g),0);
const calcDisc=o=>{if(!o.discount)return 0;const g=oPreGST(o);return o.discount.type==='pct'?Math.round(g*(o.discount.value/100)*100)/100:Math.min(o.discount.value,g);};
const oExGST=o=>Math.max(0,oPreGST(o)-calcDisc(o));
const calcGST=o=>Math.round(oExGST(o)*BIZ.GST*100)/100;
const oNet=o=>oExGST(o)+calcGST(o);
// ── PHASE 5A: Payment helpers ──────────────────────────────
const activePmts=o=>(o.payments||[]).filter(p=>!p.voided);
const oAmtPaid=o=>activePmts(o).reduce((s,p)=>s+p.amount,0);
const oBal=o=>Math.max(0,Math.round((oNet(o)-oAmtPaid(o))*100)/100);
const calcPayStatus=o=>{const paid=oAmtPaid(o),net=oNet(o);if(paid<=0)return'Unpaid';if(Math.round(paid*100)>=Math.round(net*100))return'Paid';return'Partial';};
const syncPayStatus=o=>{o.paymentStatus=calcPayStatus(o);o.amountPaid=oAmtPaid(o);};
const dueClass=(due,status)=>{if(['COLLECTED','CANCELLED'].includes(status))return'';const d=new Date(due),n=new Date();d.setHours(0,0,0,0);n.setHours(0,0,0,0);const diff=(d-n)/86400000;if(diff<0)return'due-warning';if(diff<=2)return'due-soon';return'';};
const pBadge=s=>s==='Paid'?'b-paid':s==='Partial'?'b-partial':'b-unpaid';
const getGT=gid=>garmentTypes.find(g=>g.id===gid)||{name:gid,emoji:'📦',colorIdx:9,alterations:[]};
const cBg=gt=>CC[gt.colorIdx%CC.length];
const locCode=nm=>{const l=locs.find(l=>l.nm===nm);return l?l.cd:'XX';};

// ── AUTH ──────────────────────────────────────────────
async function doLogin() {
  if (!apiInitialized) {
    const initResult = await initializeApiIntegration();
    if (!initResult) return;
  }
  await APIIntegration.doLoginAPI();
}
// Set up event listener when DOM is ready
if (document.getElementById('lpw')) {
  document.getElementById('lpw').addEventListener('keydown',e=>{if(e.key==='Enter')doLogin();});
}
function doLogout() {
  APIIntegration.doLogoutAPI();
}
function startApp(){document.getElementById('login-screen').style.display='none';document.getElementById('app').style.display='flex';document.getElementById('uav').textContent=cu.fn[0]+cu.ln[0];document.getElementById('unm').textContent=cu.fn+' '+cu.ln;document.getElementById('url').textContent=cu.role+' · '+cu.loc;buildNav();populateFilterDrops();populateInvFilterDrops();setupWlLoc();setupStripeAfterLogin();showPage(cu.role==='Staff'?'orders':'dashboard');}

function buildNav(){const c=document.getElementById('sb-nav');while(c.firstChild)c.removeChild(c.firstChild);(NAV[cu.role]||[]).forEach(function(item){if(item.S){const el=document.createElement('div');el.className='nav-sec';el.textContent=item.S;el.style.pointerEvents='none';el.style.cursor='default';c.appendChild(el);}else{const el=document.createElement('div');el.className='nav-item';el.id='nav-'+item.id;el.textContent=item.icon+' '+item.lb;(function(pid){el.addEventListener('click',function(e){e.stopPropagation();showPage(pid);});})(item.id);c.appendChild(el);}});}

function showPage(id){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  const pg=document.getElementById('page-'+id);if(pg)pg.classList.add('active');
  const nv=document.getElementById('nav-'+id);if(nv)nv.classList.add('active');
  const titles={dashboard:'Dashboard',orders:'Orders',invoices:'Invoices',workload:'Workload calendar',customers:'Customers',users:cu&&cu.role==='Licensee'?'Staff':'Users',locations:'Locations',garments:'Garments & alterations'};
  document.getElementById('pg-title').textContent=titles[id]||id;
  document.getElementById('pg-sub').textContent=cu?cu.fn+' · '+cu.loc+' · '+cu.role:'';
  document.getElementById('topbar-act').innerHTML=id==='orders'?`<button class="btn btn-brand btn-sm" onclick="openNewOrder()">+ New order</button>`:'';
  if(id==='dashboard')renderDash();
  if(id==='orders'){populateFilterDrops();applyFilters();renderResumeBanner();}
  if(id==='invoices')applyInvFilters();
  if(id==='workload'){selCalDay=null;renderWorkloadCal();document.getElementById('day-detail-wrap').innerHTML='';}
  if(id==='customers')renderCustomers();
  if(id==='users'){document.getElementById('users-title').textContent=cu.role==='Licensee'?'Staff':'Users';renderUsers();}
  if(id==='locations')renderLocs();
  if(id==='garments'){const isAdm=cu&&cu.role==='Admin';const sub=document.getElementById('garment-page-sub');const btn=document.getElementById('garment-page-btn');if(sub)sub.textContent=isAdm?'Manage garment types, colours, emojis and alteration lists.':'View garment types and alteration lists.';if(btn)btn.innerHTML=isAdm?'<button class="btn btn-brand" onclick="openAddGarmentModal()">+ Add garment type</button>':'<span class="badge" style="background:#FEF9E7;color:#7D6608;padding:6px 12px;font-size:11px">👁 View only</span>';renderGarmentAdmin();}
}

// ── WORKLOAD ──────────────────────────────────────────
function wlOrders(){const locSel=document.getElementById('wl-loc');const filterLoc=locSel?locSel.value:'';let pool=cu.role==='Admin'?(filterLoc?orders.filter(o=>o.loc===filterLoc):orders):orders.filter(o=>o.loc===cu.loc);return pool.filter(o=>AS.includes(o.status));}
function wlGarmentsOnDate(iso){return wlOrders().filter(o=>o.due===iso).reduce((s,o)=>s+o.garments.length,0);}
function setupWlLoc(){const wrap=document.getElementById('wl-loc-wrap');const sel=document.getElementById('wl-loc');if(cu.role==='Admin'){wrap.style.display='flex';sel.innerHTML='<option value="">All branches</option>'+locs.filter(l=>l.status==='Active').map(l=>`<option value="${l.nm}">${l.nm}</option>`).join('');}else wrap.style.display='none';}
function goToToday(){calY=new Date().getFullYear();calM=new Date().getMonth();selCalDay=null;renderWorkloadCal();document.getElementById('day-detail-wrap').innerHTML='';}

function renderWorkloadCal(){
  const t=today();
  document.getElementById('cal-month-label').textContent=MF[calM]+' '+calY;
  const locSel=document.getElementById('wl-loc');const filterLoc=cu.role==='Admin'?(locSel?locSel.value:''):'';
  const branchLabel=filterLoc||(cu.role!=='Admin'?cu.loc:'All branches');
  document.getElementById('wl-branch-label').textContent=branchLabel?'Showing: '+branchLabel:'';
  const fd1=new Date(calY,calM,1).getDay();const dim=new Date(calY,calM+1,0).getDate();
  let html=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<div class="cal-day-hd">${d}</div>`).join('');
  for(let i=0;i<fd1;i++)html+=`<div class="cal-day other-month"></div>`;
  for(let d=1;d<=dim;d++){
    const iso=`${calY}-${String(calM+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const cnt=wlGarmentsOnDate(iso);
    const isToday=iso===t;const isSel=iso===selCalDay;const isPast=iso<t;
    const hasCarryOver=isPast&&cnt>0;
    let cls='cal-day';
    if(isToday)cls+=' today';if(isSel)cls+=' selected-day';
    if(hasCarryOver)cls+=' has-overdue';else if(cnt>=5)cls+=' busy';else if(cnt>0)cls+=' has-work';
    let pills='';
    if(cnt>0){if(hasCarryOver)pills=`<div class="cal-pill pill-overdue">⚠️ ${cnt} overdue</div>`;else{pills=`<div class="cal-pill pill-work">${cnt} gmt</div>`;const urgCnt=wlOrders().filter(o=>o.due===iso&&o.priority==='Urgent').length;if(urgCnt>0)pills+=`<div class="cal-pill pill-carryover">🔴 ${urgCnt} urgent</div>`;}}
    html+=`<div class="${cls}" onclick="selectCalDay('${iso}')"><div class="cal-day-num">${d}</div><div class="cal-day-pills">${pills}</div></div>`;
  }
  document.getElementById('cal-grid').innerHTML=html;
  if(selCalDay)renderDayDetail(selCalDay);
}
function selectCalDay(iso){selCalDay=iso;renderWorkloadCal();renderDayDetail(iso);}
function calPrev(){if(calM===0){calM=11;calY--;}else calM--;selCalDay=null;renderWorkloadCal();document.getElementById('day-detail-wrap').innerHTML='';}
function calNext(){if(calM===11){calM=0;calY++;}else calM++;selCalDay=null;renderWorkloadCal();document.getElementById('day-detail-wrap').innerHTML='';}
function fifoSort(a,b){const pa=PRI_ORDER[a.priority]||3;const pb=PRI_ORDER[b.priority]||3;if(pa!==pb)return pa-pb;return a.created.localeCompare(b.created);}
function renderDayDetail(iso){
  const t=today();const isPast=iso<t;const isToday=iso===t;const pool=wlOrders();
  const overdueOrds=pool.filter(o=>o.due<t).sort(fifoSort);const onDateOrds=pool.filter(o=>o.due===iso).sort(fifoSort);
  const wrap=document.getElementById('day-detail-wrap');
  if(isPast){const pastOrds=pool.filter(o=>o.due===iso).sort(fifoSort);if(pastOrds.length===0){wrap.innerHTML=buildEmptyDay(iso,'No work was scheduled for this day.');return;}wrap.innerHTML=buildDayPanel(iso,[{type:'overdue',label:`⚠️ Overdue — not yet completed`,cls:'overdue-hd',ords:pastOrds}]);return;}
  if(isToday){const secs=[];if(overdueOrds.length>0)secs.push({type:'overdue',label:`🚨 Priority carry-over from previous days (${overdueOrds.reduce((s,o)=>s+o.garments.length,0)} garments)`,cls:'overdue-hd',ords:overdueOrds});if(onDateOrds.length>0)secs.push({type:'today',label:`📋 Due today (${onDateOrds.reduce((s,o)=>s+o.garments.length,0)} garments)`,cls:'today-hd',ords:onDateOrds});if(secs.length===0){wrap.innerHTML=buildEmptyDay(iso,'No work due today.');return;}wrap.innerHTML=buildDayPanel(iso,secs);return;}
  if(onDateOrds.length===0){wrap.innerHTML=buildEmptyDay(iso,'No work scheduled.');return;}
  const secs=[];if(overdueOrds.length>0)secs.push({type:'carryover',label:`⏭ Note: ${overdueOrds.length} overdue order${overdueOrds.length!==1?'s':''} from previous days will also need attention`,cls:'carryover-hd',ords:overdueOrds});
  secs.push({type:'future',label:`📅 Scheduled for ${fd(iso)} (${onDateOrds.reduce((s,o)=>s+o.garments.length,0)} garments)`,cls:'future-hd',ords:onDateOrds});
  wrap.innerHTML=buildDayPanel(iso,secs);
}
function buildEmptyDay(iso,msg){return`<div class="day-detail"><div class="dd-hd"><div><h3>📅 ${fd(iso)}</h3><p>${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(iso+'T00:00:00').getDay()]}</p></div></div><div class="empty-day"><div style="font-size:32px;margin-bottom:8px">☑️</div><p>${msg}</p></div></div>`;}
function buildDayPanel(iso,sections){
  const dayName=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date(iso+'T00:00:00').getDay()];
  const totalOrds=new Set(sections.flatMap(s=>s.ords.map(o=>o.id))).size;
  const totalGmt=sections.reduce((s,sec)=>s+sec.ords.reduce((ss,o)=>ss+o.garments.length,0),0);
  let fifoN=0;
  let html=`<div class="day-detail"><div class="dd-hd"><div><h3>📅 ${fd(iso)} — ${dayName}</h3><p>${totalOrds} order${totalOrds!==1?'s':''} · ${totalGmt} garment${totalGmt!==1?'s':''} · FIFO order shown</p></div></div>`;
  sections.forEach(sec=>{
    html+=`<div><div class="dd-section-hd ${sec.cls}"><span>${sec.label}</span><span style="font-size:10px;opacity:.7">${sec.ords.length} order${sec.ords.length!==1?'s':''}</span></div>`;
    sec.ords.forEach(o=>{
      fifoN++;const c=customers.find(c=>c.id===o.custId);
      const numCls=sec.type==='overdue'?'num-overdue':sec.type==='carryover'?'num-carryover':'num-today';
      const itemCls=sec.type==='overdue'?'overdue-item':sec.type==='carryover'?'carryover-item':'today-item';
      const fifoCls=sec.type==='overdue'?'fl-overdue':sec.type==='carryover'?'fl-carryover':'fl-today';
      const daysOD=(sec.type==='overdue'||sec.type==='carryover')?Math.max(0,Math.floor((new Date(today()+'T00:00:00')-new Date(o.due+'T00:00:00'))/86400000)):0;
      html+=`<div class="work-item ${itemCls}"><div class="work-num ${numCls}">${fifoN}</div><div class="work-body"><div class="work-order"><strong style="font-family:monospace">${o.invNum}</strong><span class="work-priority-badge pri-${o.priority.toLowerCase()}">${o.priority}</span><span class="badge ${SC[o.status]}">${SL[o.status]}</span><span class="fifo-label ${fifoCls}">#${fifoN} FIFO</span>${daysOD>0?`<span style="color:var(--danger);font-size:11px;font-weight:700">⚠️ ${daysOD} day${daysOD!==1?'s':''} overdue</span>`:''}</div><div class="work-cust">${c?c.fn+' '+c.ln:'Unknown'}</div><div class="work-garments">${o.garments.map(g=>{const gt=getGT(g.gid);const col=cBg(gt);const altList=(g.alterations||[]).filter(a=>a.name).map(a=>`${a.name}${a.extraCost?` ($${a.extraCost})`:''}`).join(' · ');return`<div class="work-garment-row"><div style="background:${col.bg};width:28px;height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:16px">${gt.emoji}</div><div class="work-garment-info"><div class="work-garment-name">${g.type}${g.desc?' — '+g.desc:''}</div>${altList?`<div class="work-garment-alts">${altList}</div>`:''}</div></div>`;}).join('')}</div><div class="work-meta"><span>📍 ${o.loc}</span><span>📅 Due: ${fd(o.due)}</span><span>📝 Created: ${fd(o.created)}</span><span>👤 ${o.createdBy}</span></div><div style="margin-top:6px;display:flex;gap:6px"><button class="btn btn-outline btn-sm" onclick="viewOrder(${o.id})">View order</button><button class="btn btn-brand btn-sm" onclick="viewInvoice(${o.id})">Invoice</button></div></div></div>`;
    });html+='</div>';
  });
  const altTot=sections.reduce((s,sec)=>s+sec.ords.reduce((ss,o)=>ss+(o.garments||[]).reduce((sss,g)=>sss+(g.alterations||[]).filter(a=>a.name).length,0),0),0);
  const valTot=sections.reduce((s,sec)=>s+sec.ords.reduce((ss,o)=>ss+oNet(o),0),0);
  html+=`<div class="day-summary-bar"><div class="dsb-item">📋 <span class="dsb-val">${totalOrds}</span> orders</div><div class="dsb-item">👔 <span class="dsb-val">${totalGmt}</span> garments</div><div class="dsb-item">✂️ <span class="dsb-val">${altTot}</span> alterations</div><div class="dsb-item">💰 <span class="dsb-val">$${valTot.toFixed(2)}</span></div><div class="dsb-item" style="color:var(--text-muted);font-size:11px">↑ FIFO: priority → oldest created</div></div></div>`;
  return html;
}

// ── MINI CAL ──────────────────────────────────────────
function toggleMiniCal(){const pop=document.getElementById('mini-cal-popup');const open=pop.classList.contains('open');document.querySelectorAll('.mini-cal-popup').forEach(p=>p.classList.remove('open'));if(!open){const v=document.getElementById('ord-due').value;if(v){const p=v.split('-');mcY=parseInt(p[0]);mcM=parseInt(p[1])-1;}else{mcY=new Date().getFullYear();mcM=new Date().getMonth();}renderMC();pop.classList.add('open');}}
document.addEventListener('click',e=>{if(!e.target.closest('.mini-cal-wrap'))document.querySelectorAll('.mini-cal-popup').forEach(p=>p.classList.remove('open'));});
function renderMC(){document.getElementById('mini-cal-label').textContent=MS[mcM]+' '+mcY;const fd1=new Date(mcY,mcM,1).getDay();const dim=new Date(mcY,mcM+1,0).getDate();const t=today();const sel=document.getElementById('ord-due').value;let html=['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=>`<div class="mini-cal-dh">${d}</div>`).join('');for(let i=0;i<fd1;i++)html+=`<div class="mini-cal-day mc-other"></div>`;for(let d=1;d<=dim;d++){const iso=`${mcY}-${String(mcM+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;const cnt=wlOrders().filter(o=>o.due===iso).reduce((s,o)=>s+o.garments.length,0);let cls='mini-cal-day';if(iso===t)cls+=' mc-today';if(iso===sel)cls+=' mc-selected';if(cnt>=5)cls+=' mc-busy';else if(cnt>0)cls+=' mc-has-work';html+=`<div class="${cls}" onclick="selMCD('${iso}')" title="${cnt>0?cnt+' garments':'Clear'}"><div class="mini-cal-dn">${d}</div>${cnt>0?`<div class="mini-cal-dc">${cnt}g</div>`:''}</div>`;}document.getElementById('mini-cal-grid').innerHTML=html;}
function selMCD(iso){document.getElementById('ord-due').value=iso;document.getElementById('mini-cal-popup').classList.remove('open');onDueDateChange();}
function miniCalPrev(){if(mcM===0){mcM=11;mcY--;}else mcM--;renderMC();}
function miniCalNext(){if(mcM===11){mcM=0;mcY++;}else mcM++;renderMC();}
function onDueDateChange(){const val=document.getElementById('ord-due').value;const prev=document.getElementById('due-preview');if(!val){prev.style.display='none';return;}const cnt=wlOrders().filter(o=>o.due===val).reduce((s,o)=>s+o.garments.length,0);const oc=wlOrders().filter(o=>o.due===val).length;prev.style.display='block';if(cnt===0){prev.style.cssText='display:block;background:#EAFAF1;border:1px solid #A9DFBF;color:#1E6B3A;padding:7px 10px;border-radius:7px;font-size:12px;font-weight:600;margin-top:6px';prev.textContent=`✅ ${fd(val)} — clear day.`;}else if(cnt<5){prev.style.cssText='display:block;background:#FEF9E7;border:1px solid #F9CA4B;color:#7D6608;padding:7px 10px;border-radius:7px;font-size:12px;font-weight:600;margin-top:6px';prev.textContent=`⚠️ ${fd(val)} — ${cnt} garment${cnt!==1?'s':''} across ${oc} order${oc!==1?'s':''}. Moderate.`;}else{prev.style.cssText='display:block;background:#FDEDEC;border:1px solid #F1948A;color:#8B2121;padding:7px 10px;border-radius:7px;font-size:12px;font-weight:600;margin-top:6px';prev.textContent=`🔴 ${fd(val)} — ${cnt} garments. Busy day.`;}}

// ── DASHBOARD ─────────────────────────────────────────
function myOrders(){return cu.role==='Admin'?orders:orders.filter(o=>o.loc===cu.loc);}
function myCusts(){return cu.role==='Admin'?customers:customers.filter(c=>c.loc===cu.loc);}
function renderDash(){
  const h=new Date().getHours();
  document.getElementById('dg').textContent=(h<12?'Good morning':h<17?'Good afternoon':'Good evening')+', '+cu.fn+'!';
  document.getElementById('ds').textContent=cu.role==='Admin'?'Overview across all branches.':'Your branch dashboard.';
  const ords=myOrders();const out=ords.filter(o=>!['CANCELLED'].includes(o.status)).reduce((s,o)=>s+oBal(o),0);
  const stats=[['Total orders',ords.length,'All time'],['New',ords.filter(o=>o.status==='NEW').length,'Awaiting work'],['Ready',ords.filter(o=>o.status==='READY_FOR_COLLECTION').length,'For collection'],['Outstanding','$'+out.toFixed(2),'Balance to collect',true]];
  document.getElementById('d-stats').innerHTML=stats.map(([l,v,s,clickable],i)=>{
    const cls='stat'+(clickable?' stat-clickable':'');
    const extra=clickable?` style="cursor:pointer" id="stat-outstanding"`:'';
    const icon=clickable?' 🔍':'';
    return`<div class="${cls}"${extra}><div class="stat-l">${l}</div><div class="stat-v" style="font-size:${String(v).includes('$')?'17px':'22px'}">${v}</div><div class="stat-s">${s}${icon}</div></div>`;
  }).join('');
  // Wire outstanding click after render
  setTimeout(()=>{const el=document.getElementById('stat-outstanding');if(el&&typeof openOutstanding==='function')el.onclick=openOutstanding;},50);
  const ready=ords.filter(o=>o.status==='READY_FOR_COLLECTION');
  document.getElementById('dash-ready').innerHTML=ready.length===0?'<p style="font-size:12px;color:var(--text-muted)">No orders ready.</p>':ready.map(o=>{const c=customers.find(c=>c.id===o.custId);return`<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid var(--border)"><div><div style="font-size:13px;font-weight:600">${c?c.fn+' '+c.ln:'?'}</div><div style="font-size:11px;color:var(--text-muted)">${o.invNum}</div></div><span class="badge ${pBadge(calcPayStatus(o))}">${calcPayStatus(o)}</span></div>`;}).join('');
  const t=today();const due=ords.filter(o=>AS.includes(o.status)&&o.due<=t);
  document.getElementById('dash-due').innerHTML=due.length===0?'<p style="font-size:12px;color:var(--text-muted)">None overdue or due today.</p>':due.map(o=>{const c=customers.find(c=>c.id===o.custId);const dc=dueClass(o.due,o.status);return`<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid var(--border)"><div><div style="font-size:13px;font-weight:600">${c?c.fn+' '+c.ln:'?'}</div><div style="font-size:11px" class="${dc}">Due: ${fd(o.due)}${o.due<t?' ⚠️':''}</div></div><span class="badge ${SC[o.status]}">${SL[o.status]}</span></div>`;}).join('');
}

// ── GARMENT ADMIN ─────────────────────────────────────
function renderGarmentAdmin(){const isAdm=cu&&cu.role==='Admin';const active=garmentTypes.filter(g=>g.active).length;document.getElementById('garment-list-count').textContent=`${active} active / ${garmentTypes.length} total`;document.getElementById('garment-list-body').innerHTML=garmentTypes.map(g=>{const col=cBg(g);return`<div class="garment-list-item${selGAdminId===g.id?' active':''}" onclick="selGA('${g.id}')"><div class="gli-icon" style="background:${col.bg}"><span style="font-size:20px">${g.emoji}</span></div><div class="gli-info"><div class="gli-name">${g.name}</div><div class="gli-count">${g.alterations.length} alteration${g.alterations.length!==1?'s':''}</div></div><span class="badge" style="${g.active?'background:#EAFAF1;color:#1E6B3A':'background:#F0F0F0;color:#555'}">${g.active?'Active':'Hidden'}</span></div>`;}).join('');if(selGAdminId)renderGD(selGAdminId);}
function selGA(id){selGAdminId=id;renderGarmentAdmin();renderGD(id);}
function renderGD(id){const gt=garmentTypes.find(g=>g.id===id);if(!gt)return;const col=cBg(gt);document.getElementById('garment-detail-panel').innerHTML=`<div class="garment-detail-hd"><div class="gd-icon" style="background:${col.bg}"><span style="font-size:26px">${gt.emoji}</span></div><div style="flex:1"><input class="garment-edit-name" value="${gt.name}" onchange="updGN('${id}',this.value)"/><div style="font-size:11px;color:var(--text-muted);margin-top:4px">${gt.alterations.length} alterations</div></div>${isAdm?`<button class="btn btn-sm" style="${gt.active?'background:#FEF9E7;color:#7D6608;border:1px solid #F9CA4B':'background:#EAFAF1;color:#1E6B3A;border:1px solid #A9DFBF'}" onclick="togGA('${id}')">${gt.active?'Hide':'Show'}</button>`:''}</div><div class="garment-detail-body"><div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Card colour</div><div class="color-picker-row" style="margin-bottom:16px">${CC.map((c,i)=>`<div class="color-opt${gt.colorIdx===i?' selected':''}" style="background:${c.bg};border-color:${gt.colorIdx===i?c.ic:'transparent'}" onclick="updGC('${id}',${i})"></div>`).join('')}</div><div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Emoji</div><div style="display:flex;gap:8px;align-items:center;margin-bottom:16px"><input id="gde-${id}" value="${gt.emoji}" maxlength="4" style="width:80px;padding:7px 10px;border:1.5px solid var(--border);border-radius:7px;font-size:20px;outline:none;text-align:center" onchange="updGE('${id}',this.value)"/><span style="font-size:12px;color:var(--text-muted)">Paste or type an emoji</span></div><div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:10px">Alterations (${gt.alterations.length})</div><div id="aal-${id}">${gt.alterations.map((a,i)=>`<div class="alt-admin-item"><input value="${a}" onchange="updAN('${id}',${i},this.value)" style="flex:1;padding:6px 9px;border:1.5px solid var(--border);border-radius:6px;font-size:12px;outline:none;background:#fff"/>${isAdm?`<button onclick="delA('${id}',${i})" style="background:none;border:none;cursor:pointer;color:var(--text-muted);font-size:14px;padding:0;flex-shrink:0">✕</button>`:''}</div>`).join('')}</div>${isAdm?`<div class="alt-add-row"><input id="an-${id}" placeholder="New alteration..." onkeydown="if(event.key==='Enter')addA('${id}')"/><button class="btn btn-brand btn-sm" onclick="addA('${id}')">+ Add</button></div>`:''}${isAdm?`<div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border);display:flex;justify-content:flex-end"><button class="btn btn-danger btn-sm" onclick="delGT('${id}')">🗑 Delete</button></div>`:'<div style="margin-top:14px;padding:10px 12px;background:#FEF9E7;border-radius:8px;font-size:12px;color:#7D6608;text-align:center">👁 View only — contact Admin to make changes</div>'}</div>`;}
function updGN(id,v){const g=garmentTypes.find(g=>g.id===id);if(g&&v.trim()){g.name=v.trim();renderGarmentAdmin();}}
function updGC(id,i){const g=garmentTypes.find(g=>g.id===id);if(g){g.colorIdx=i;renderGarmentAdmin();renderGD(id);buildGarmentGrid();}}
function updGE(id,v){const g=garmentTypes.find(g=>g.id===id);if(g){g.emoji=v||'📦';renderGarmentAdmin();renderGD(id);buildGarmentGrid();}}
function togGA(id){const g=garmentTypes.find(g=>g.id===id);if(g){g.active=!g.active;toast(g.name+(g.active?' shown':' hidden'));renderGarmentAdmin();}}
function updAN(id,i,v){const g=garmentTypes.find(g=>g.id===id);if(g&&v.trim())g.alterations[i]=v.trim();}
function delA(id,i){const g=garmentTypes.find(g=>g.id===id);if(g){g.alterations.splice(i,1);renderGD(id);renderGarmentAdmin();toast('Removed');}}
function addA(id){const inp=document.getElementById('an-'+id);if(!inp)return;const v=inp.value.trim();if(!v){toast('Enter an alteration name','error');return;}const g=garmentTypes.find(g=>g.id===id);if(g){if(g.alterations.includes(v)){toast('Already exists','error');return;}g.alterations.push(v);inp.value='';renderGD(id);renderGarmentAdmin();toast(v+' added','success');}}
function delGT(id){const g=garmentTypes.find(g=>g.id===id);if(!g)return;if(!confirm(`Delete "${g.name}"?`))return;garmentTypes=garmentTypes.filter(g=>g.id!==id);selGAdminId=null;renderGarmentAdmin();document.getElementById('garment-detail-panel').innerHTML=`<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--text-muted);flex-direction:column;gap:8px;padding:30px"><div style="font-size:40px">👈</div><p>Select a garment type</p></div>`;buildGarmentGrid();toast(g.name+' deleted');}
function openAddGarmentModal(){newGColorIdx=0;document.getElementById('new-g-name').value='';document.getElementById('new-g-emoji').value='';document.getElementById('new-g-color-row').innerHTML=CC.map((c,i)=>`<div class="color-opt${i===0?' selected':''}" style="background:${c.bg};border-color:${i===0?c.ic:'transparent'}" onclick="pickNC(${i},'${c.ic}')"></div>`).join('');openMo('add-garment');}
function pickNC(i,ic){newGColorIdx=i;document.querySelectorAll('#new-g-color-row .color-opt').forEach((el,j)=>{el.style.borderColor=j===i?ic:'transparent';el.classList.toggle('selected',j===i);});}
function saveNewGarment(){const name=document.getElementById('new-g-name').value.trim();const emoji=document.getElementById('new-g-emoji').value.trim()||'📦';if(!name){toast('Enter a garment name','error');return;}const id='g_'+ngid++;garmentTypes.push({id,name,emoji,colorIdx:newGColorIdx,active:true,alterations:[]});closeMo('add-garment');renderGarmentAdmin();buildGarmentGrid();toast(name+' added','success');}

// ── FILTERS ───────────────────────────────────────────
function populateFilterDrops(){
  // Location filter — Admin only
  const locRow=document.getElementById('f-loc-row');
  if(locRow)locRow.style.display=cu.role==='Admin'?'grid':'none';
  const fl=document.getElementById('f-loc');
  if(fl){fl.innerHTML='<option value="">All locations</option>'+locs.filter(l=>l.status==='Active').map(l=>`<option value="${l.nm}">${l.nm}</option>`).join('');}
  // Staff filter
  const fs=document.getElementById('f-staff');
  if(fs){const mu=cu.role==='Admin'?users:users.filter(u=>u.loc===cu.loc);fs.innerHTML='<option value="">All staff</option>'+mu.map(u=>`<option>${u.fn+' '+u.ln}</option>`).join('');}
}
function populateInvFilterDrops(){
  // Location filter — Admin only
  const locRow=document.getElementById('inv-f-loc-row');
  if(locRow)locRow.style.display=cu.role==='Admin'?'grid':'none';
  const fl=document.getElementById('inv-f-loc');
  if(fl){fl.innerHTML='<option value="">All locations</option>'+locs.filter(l=>l.status==='Active').map(l=>`<option value="${l.nm}">${l.nm}</option>`).join('');}
  // Staff filter for invoice tab
  const fs=document.getElementById('inv-f-staff');
  if(fs){const mu=cu.role==='Admin'?users:users.filter(u=>u.loc===cu.loc);fs.innerHTML='<option value="">All staff</option>'+mu.map(u=>`<option>${u.fn+' '+u.ln}</option>`).join('');}
}

function applyFilters(){
  const q=(document.getElementById('f-search').value||'').toLowerCase();
  const fSt=document.getElementById('f-status').value;
  const fWs=(document.getElementById('f-ws')||{value:''}).value||'';
  const fLo=cu.role==='Admin'?((document.getElementById('f-loc')||{value:''}).value||''):'';
  const fPr=document.getElementById('f-priority').value;
  const fSf=document.getElementById('f-staff').value;
  const fPeriod=(document.getElementById('f-period')||{value:''}).value||'';
  const fSort=document.getElementById('f-sort').value||'created-desc';
  let list=myOrders();
  if(q)list=list.filter(o=>{const c=customers.find(c=>c.id===o.custId);return(c?c.fn+' '+c.ln:'').toLowerCase().includes(q)||o.invNum.toLowerCase().includes(q)||normP(c?c.mob:'').includes(normP(q));});
  if(fSt){const psMap={'Unpaid':'Unpaid','Partly Paid':'Partial','Fully Paid':'Paid'};const psVal=psMap[fSt];if(psVal)list=list.filter(o=>calcPayStatus(o)===psVal);}
  if(fWs)list=list.filter(o=>(o.workStatus||'New')===fWs);
  if(fLo)list=list.filter(o=>o.loc===fLo);
  if(fPr)list=list.filter(o=>o.priority===fPr);
  if(fSf)list=list.filter(o=>o.createdBy===fSf);
  if(fPeriod){const now=new Date(),yr=now.getFullYear(),mo=now.getMonth();list=list.filter(o=>{const d=new Date(o.created+'T00:00:00');if(fPeriod==='this-month')return d.getFullYear()===yr&&d.getMonth()===mo;if(fPeriod==='last-month'){const lm=mo===0?11:mo-1,ly=mo===0?yr-1:yr;return d.getFullYear()===ly&&d.getMonth()===lm;}if(fPeriod==='this-year')return d.getFullYear()===yr;return true;});}
  list.sort((a,b)=>{
    if(fSort==='created-desc')return b.created.localeCompare(a.created);
    if(fSort==='created-asc')return a.created.localeCompare(b.created);
    if(fSort==='inv-desc')return b.invNum.localeCompare(a.invNum);
    if(fSort==='inv-asc')return a.invNum.localeCompare(b.invNum);
    if(fSort==='bal-desc')return oBal(b)-oBal(a);
    if(fSort==='due-asc')return a.due.localeCompare(b.due);
    if(fSort==='due-desc')return b.due.localeCompare(a.due);
    return b.created.localeCompare(a.created);
  });
  const chips=[];
  if(fSt)chips.push({label:'Status: '+fSt,clear:()=>{document.getElementById('f-status').value='';applyFilters();}});
  if(fWs)chips.push({label:'Work: '+fWs,clear:()=>{document.getElementById('f-ws').value='';applyFilters();}});
  if(fLo)chips.push({label:'Branch: '+fLo,clear:()=>{document.getElementById('f-loc').value='';applyFilters();}});
  if(fPr)chips.push({label:'Priority: '+fPr,clear:()=>{document.getElementById('f-priority').value='';applyFilters();}});
  if(fSf)chips.push({label:'Staff: '+fSf,clear:()=>{document.getElementById('f-staff').value='';applyFilters();}});
  if(fPeriod)chips.push({label:{'this-month':'This month','last-month':'Last month','this-year':'This year'}[fPeriod]||fPeriod,clear:()=>{document.getElementById('f-period').value='';applyFilters();}});
  document.getElementById('active-chips').innerHTML=chips.map((c,i)=>`<div class="filter-chip">${c.label}<button onclick="clearChipO(${i})">✕</button></div>`).join('');
  window._chipsO=chips;
  document.getElementById('filter-result-count').textContent=list.length+' order'+(list.length!==1?'s':'');
  renderOrderTable(list);
}
function clearChipO(i){if(window._chipsO&&window._chipsO[i])window._chipsO[i].clear();}
function clearOrdFilters(){
  ['f-search'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  ['f-status','f-ws','f-loc','f-priority','f-staff','f-period'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  const fs=document.getElementById('f-sort');if(fs)fs.value='created-desc';
  applyFilters();
}

function renderOrderTable(list){
  document.getElementById('ord-count').textContent=`Orders (${list.length})`;document.getElementById('ord-loc').textContent=cu.role==='Admin'?'All locations':cu.loc;
  const wrap=document.getElementById('ord-table-wrap');if(list.length===0){wrap.innerHTML=`<div style="text-align:center;padding:30px;color:var(--text-muted)"><div style="font-size:36px">📋</div><h3>No orders match</h3></div>`;return;}
  const t=today();
  wrap.innerHTML=`<table><thead><tr><th>Invoice #</th><th>Date</th><th>Customer</th><th>Branch</th><th>Clothes</th><th>Due Date</th><th>Total Amt</th><th>Paid</th><th>Balance</th><th>Status</th><th>View</th></tr></thead><tbody>${list.map(o=>{const c=customers.find(c=>c.id===o.custId);const isCan=o.status==='CANCELLED';const ps=calcPayStatus(o);const psLabel=ps==='Paid'?'Fully Paid':ps==='Partial'?'Partly Paid':'Unpaid';const psCls=ps==='Paid'?'ps-full':ps==='Partial'?'ps-partly':'ps-unpaid';const net=oNet(o);const paid=oAmtPaid(o);const bal=oBal(o);const t=today();return`<tr${isCan?' style="opacity:.6"':''}><td><strong style="font-family:monospace;font-size:11px">${o.invNum}</strong></td><td style="font-size:11px;color:var(--text-muted)">${fd(o.created)}</td><td>${c?`<div style="font-weight:600">${c.fn} ${c.ln}</div><div style="font-size:11px;color:var(--text-muted)">${fmtP(c.mob)}</div>`:'—'}</td><td style="font-size:11px;color:var(--text-muted)">${o.loc}</td><td style="font-size:16px;letter-spacing:2px">${o.garments.map(g=>getGT(g.gid).emoji).join('')}</td><td style="font-size:12px">${isCan?'<span style="color:var(--danger);font-weight:700">Cancelled</span>':fd(o.due)+(o.due<t&&!isCan&&['NEW','IN_PROGRESS','READY_FOR_COLLECTION'].includes(o.status)?' ⚠️':'')}</td><td style="font-weight:700">$${net.toFixed(2)}</td><td style="color:${paid>0?'var(--success)':'var(--text-muted)'};font-weight:600">$${paid.toFixed(2)}</td><td style="font-weight:700;color:${bal>0?'var(--danger)':'var(--success)'}">$${bal.toFixed(2)}</td><td><span class="pay-status-badge ${psCls}">${psLabel}</span></td><td><button class="btn btn-brand btn-sm" onclick="viewOrder(${o.id})">View</button></td></tr>`;}).join('')}</tbody></table>`;
}

function applyInvFilters(){
  const q=(document.getElementById('inv-search').value||'').toLowerCase();
  const fSt=(document.getElementById('inv-f-status')||{value:''}).value||'';
  const fWs=(document.getElementById('inv-f-ws')||{value:''}).value||'';
  const fLo=cu.role==='Admin'?((document.getElementById('inv-f-loc')||{value:''}).value||''):'';
  const fPr=(document.getElementById('inv-f-priority')||{value:''}).value||'';
  const fSf=(document.getElementById('inv-f-staff')||{value:''}).value||'';
  const fPeriod=(document.getElementById('inv-f-period')||{value:''}).value||'';
  const fSort=(document.getElementById('inv-f-sort')||{value:'created-desc'}).value||'created-desc';
  let list=myOrders();
  if(q)list=list.filter(o=>{const c=customers.find(c=>c.id===o.custId);return o.invNum.toLowerCase().includes(q)||(c&&(c.fn+' '+c.ln).toLowerCase().includes(q));});
  if(fSt){const psMap={'Unpaid':'Unpaid','Partly Paid':'Partial','Fully Paid':'Paid'};const psVal=psMap[fSt];if(psVal)list=list.filter(o=>calcPayStatus(o)===psVal);}
  if(fWs)list=list.filter(o=>(o.workStatus||'New')===fWs);
  if(fLo)list=list.filter(o=>o.loc===fLo);
  if(fPr)list=list.filter(o=>o.priority===fPr);
  if(fSf)list=list.filter(o=>o.createdBy===fSf);
  if(fPeriod){const now=new Date(),yr=now.getFullYear(),mo=now.getMonth();list=list.filter(o=>{const d=new Date(o.created+'T00:00:00');if(fPeriod==='this-month')return d.getFullYear()===yr&&d.getMonth()===mo;if(fPeriod==='last-month'){const lm=mo===0?11:mo-1,ly=mo===0?yr-1:yr;return d.getFullYear()===ly&&d.getMonth()===lm;}if(fPeriod==='this-year')return d.getFullYear()===yr;return true;});}
  list.sort((a,b)=>{
    if(fSort==='created-desc')return b.created.localeCompare(a.created);
    if(fSort==='created-asc')return a.created.localeCompare(b.created);
    if(fSort==='inv-desc')return b.invNum.localeCompare(a.invNum);
    if(fSort==='inv-asc')return a.invNum.localeCompare(b.invNum);
    if(fSort==='bal-desc')return oBal(b)-oBal(a);
    if(fSort==='due-asc')return a.due.localeCompare(b.due);
    if(fSort==='due-desc')return b.due.localeCompare(a.due);
    return b.created.localeCompare(a.created);
  });
  const chips=[];
  if(fSt)chips.push({label:'Status: '+fSt,clear:()=>{document.getElementById('inv-f-status').value='';applyInvFilters();}});
  if(fWs)chips.push({label:'Work: '+fWs,clear:()=>{document.getElementById('inv-f-ws').value='';applyInvFilters();}});
  if(fLo)chips.push({label:'Branch: '+fLo,clear:()=>{document.getElementById('inv-f-loc').value='';applyInvFilters();}});
  if(fPr)chips.push({label:'Priority: '+fPr,clear:()=>{document.getElementById('inv-f-priority').value='';applyInvFilters();}});
  if(fSf)chips.push({label:'Staff: '+fSf,clear:()=>{document.getElementById('inv-f-staff').value='';applyInvFilters();}});
  if(fPeriod)chips.push({label:{'this-month':'This month','last-month':'Last month','this-year':'This year'}[fPeriod]||fPeriod,clear:()=>{document.getElementById('inv-f-period').value='';applyInvFilters();}});
  document.getElementById('inv-active-chips').innerHTML=chips.map((c,i)=>`<div class="filter-chip">${c.label}<button onclick="clearChipI(${i})">✕</button></div>`).join('');
  window._chipsI=chips;
  document.getElementById('inv-result-count').textContent=list.length+' invoice'+(list.length!==1?'s':'');
  document.getElementById('inv-count').textContent=`Invoices (${list.length})`;
  const wrap=document.getElementById('inv-table-wrap');
  if(!list.length){wrap.innerHTML=`<div style="text-align:center;padding:30px;color:var(--text-muted)"><div style="font-size:36px">🧾</div><h3>No invoices found</h3></div>`;return;}
  const t=today();
  wrap.innerHTML=`<table><thead><tr><th>Invoice #</th><th>Date</th><th>Customer</th><th>Branch</th><th>Clothes</th><th>Due Date</th><th>Total Amt</th><th>Paid</th><th>Balance</th><th>Status</th><th>Work Status</th><th>View</th></tr></thead><tbody>${list.map(o=>{const c=customers.find(c=>c.id===o.custId);const isCan=o.status==='CANCELLED';const ps=calcPayStatus(o);const psLabel=ps==='Paid'?'Fully Paid':ps==='Partial'?'Partly Paid':'Unpaid';const psCls=ps==='Paid'?'ps-full':ps==='Partial'?'ps-partly':'ps-unpaid';const net=oNet(o);const paid=oAmtPaid(o);const bal=oBal(o);const ws=o.workStatus||'New';const wsCls=ws==='New'?'ws-new':ws==='In Progress'?'ws-progress':ws==='Completed'?'ws-completed':ws==='Collected'?'ws-collected':'ws-cancelled';return`<tr${isCan?' style="opacity:.6"':''}><td><strong style="font-family:monospace;font-size:11px">${o.invNum}</strong></td><td style="font-size:11px;color:var(--text-muted)">${fd(o.created)}</td><td>${c?`<div style="font-weight:600">${c.fn} ${c.ln}</div><div style="font-size:11px;color:var(--text-muted)">${fmtP(c.mob)}</div>`:'—'}</td><td style="font-size:11px;color:var(--text-muted)">${o.loc}</td><td style="font-size:16px;letter-spacing:2px">${o.garments.map(g=>getGT(g.gid).emoji).join('')}</td><td style="font-size:12px">${isCan?'<span style="color:var(--danger);font-weight:700">Cancelled</span>':fd(o.due)+(o.due<t&&!isCan&&['NEW','IN_PROGRESS','READY_FOR_COLLECTION'].includes(o.status)?' ⚠️':'')}</td><td style="font-weight:700">$${net.toFixed(2)}</td><td style="color:${paid>0?'var(--success)':'var(--text-muted)'};font-weight:600">$${paid.toFixed(2)}</td><td style="font-weight:700;color:${bal>0?'var(--danger)':'var(--success)'}">$${bal.toFixed(2)}</td><td><span class="pay-status-badge ${psCls}">${psLabel}</span></td><td>${isCan?'<span style="color:var(--danger);font-size:11px;font-weight:600">Cancelled</span>':`<select class="ws-select ${wsCls}" data-oid="${o.id}"><option value="New"${ws==='New'?' selected':''}>New</option><option value="In Progress"${ws==='In Progress'?' selected':''}>In Progress</option><option value="Completed"${ws==='Completed'?' selected':''}>Completed</option><option value="Collected"${ws==='Collected'?' selected':''}>Collected</option></select>`}</td><td><button class="btn btn-brand btn-sm" onclick="viewInvoice(${o.id})">View</button></td></tr>`;}).join('')}</tbody></table>`;
  // Event delegation for ws dropdowns
  wrap.addEventListener('change', function(e){const sel=e.target;if(sel.tagName==='SELECT'&&sel.dataset.oid){updWorkStatus(sel.dataset.oid,sel.value);}});
}
function clearChipI(i){if(window._chipsI&&window._chipsI[i])window._chipsI[i].clear();}
function clearInvFilters(){
  ['inv-search'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  ['inv-f-status','inv-f-ws','inv-f-loc','inv-f-priority','inv-f-staff','inv-f-period'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  const s=document.getElementById('inv-f-sort');if(s)s.value='created-desc';
  applyInvFilters();
}

// ── ORDER DETAIL ──────────────────────────────────────
function viewOrder(id){
  const o=orders.find(o=>o.id===id);if(!o)return;const c=customers.find(c=>c.id===o.custId);const dm=o.deliveryMethod||'None';const ci=CI[dm]||'';const isCan=o.status==='CANCELLED';
  const sendBtns=!isCan&&dm!=='None'?`<div class="send-invoice-box"><h4>${ci} Communication — ${dm}</h4><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="send-btn send-${dm.toLowerCase()}" onclick="sendComm(${o.id},'${dm}','Invoice')">${ci} Resend invoice</button><button class="send-btn send-${dm.toLowerCase()}" onclick="sendComm(${o.id},'${dm}','Order ready')" style="opacity:.85">📬 Ready notification</button></div>${(o.commLog||[]).length>0?`<div class="send-log"><strong>Comm log:</strong>${o.commLog.map(l=>`<div class="send-log-item"><span>${l.method}: ${l.event}</span><span>${l.time} · ${l.by}</span></div>`).join('')}</div>`:''}</div>`:'';
  const canBanner=isCan&&o.cancelInfo?`<div class="cancelled-box"><h4>🚫 Order cancelled</h4><p>Reason: <strong>${o.cancelInfo.reason}</strong>${o.cancelInfo.notes?' — '+o.cancelInfo.notes:''}<br>By ${o.cancelInfo.cancelledBy} on ${o.cancelInfo.cancelledAt}</p></div>`:'';
  const stBtns=!isCan?SF.map(s=>`<button class="status-btn ${SC[s]}${o.status===s?' active-s':''}" onclick="chgStatus(${o.id},'${s}')">${SL[s]}</button>`).join(''):'';
  const preGST=oPreGST(o);const disc=calcDisc(o);const gst=calcGST(o);const net=oNet(o);const bal=oBal(o);
  document.getElementById('od-title').textContent=o.invNum;
  document.getElementById('od-body').innerHTML=`
    <div class="order-detail-hd"><h3>${o.invNum}</h3><p>${c?c.fn+' '+c.ln:'?'} · ${o.loc} · Created ${fd(o.created)} by ${o.createdBy}</p></div>
    ${canBanner}${sendBtns}
    ${!isCan?`<div class="sec-label" style="margin-top:0">Update status</div><div class="status-flow">${stBtns}</div>`:''}
    <div class="info-grid">
      <div class="info-box"><div class="info-lbl">Customer</div><div class="info-val">${c?c.fn+' '+c.ln:'—'}</div></div>
      <div class="info-box"><div class="info-lbl">Phone</div><div class="info-val">${c?fmtP(c.mob):'—'}</div></div>
      <div class="info-box"><div class="info-lbl">Due date</div><div class="info-val ${dueClass(o.due,o.status)}">${fd(o.due)}</div></div>
      <div class="info-box"><div class="info-lbl">Priority</div><div class="info-val">${o.priority}</div></div>
      <div class="info-box"><div class="info-lbl">Delivery</div><div class="info-val">${ci} ${dm}</div></div>
      <div class="info-box"><div class="info-lbl">Payment</div><div class="info-val"><span class="badge ${pBadge(calcPayStatus(o))}">${calcPayStatus(o)}</span></div></div>
    </div>
    <div class="sec-label">Garments</div>
    ${o.garments.map(g=>{const gt=getGT(g.gid);const col=cBg(gt);return`<div class="garment-summary"><div class="garment-summary-hd"><span style="display:flex;align-items:center;gap:8px"><span style="background:${col.bg};border-radius:7px;width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;font-size:16px">${gt.emoji}</span><strong>${g.type}${g.desc?' — '+g.desc:''}</strong></span><span>$${gSub(g).toFixed(2)}</span></div>${(g.alterations||[]).map(a=>`<div style="display:flex;justify-content:space-between;padding:3px 0;font-size:12px;border-bottom:1px solid #F0F3F7"><span class="alt-tag">${a.name}</span><strong>$${(a.extraCost||0).toFixed(2)}</strong></div>`).join('')}${(g.material||0)>0?`<div style="font-size:12px;color:var(--text-muted);margin-top:4px">Material: <strong style="color:var(--text)">$${g.material.toFixed(2)}</strong></div>`:''}</div>`;}).join('')}
    <div class="order-total-box">
      <div class="total-row"><span>Subtotal (ex. GST)</span><span>$${preGST.toFixed(2)}</span></div>
      ${o.discount?`<div class="total-row" style="color:var(--success)"><span>Discount</span><span>-$${disc.toFixed(2)}</span></div>`:''}
      <div class="total-row" style="color:var(--text-muted)"><span>GST 10%</span><span>$${gst.toFixed(2)}</span></div>
      <div class="total-row grand"><span>Total (inc. GST)</span><span>$${net.toFixed(2)}</span></div>
      ${oAmtPaid(o)>0?`<div class="total-row" style="color:var(--success)"><span>Paid</span><span>$${oAmtPaid(o).toFixed(2)}</span></div>`:''}
      <div class="total-row" style="color:${bal>0?'var(--danger)':'var(--success)'};font-weight:700"><span>Balance owing</span><span>$${bal.toFixed(2)}</span></div>
    </div>`;
  document.getElementById('od-ft').innerHTML=`<div style="display:flex;gap:8px">${!isCan?`<button class="btn btn-brand btn-sm" onclick="closeMo('ord-detail');viewInvoice(${o.id})">🧾 Invoice</button><button class="btn btn-danger btn-sm" onclick="closeMo('ord-detail');openCancelOrder(${o.id})">🚫 Cancel</button>`:''}</div><button class="btn btn-outline" onclick="closeMo('ord-detail')">Close</button>`;
  openMo('ord-detail');
}
function sendComm(oid,method,event){const o=orders.find(o=>o.id===oid);if(!o)return;if(!o.commLog)o.commLog=[];o.commLog.push({method,event,time:nowStr(),by:cu.fn+' '+cu.ln});toast(`${CI[method]||''} ${event} sent`,'success');viewOrder(oid);applyFilters();}
function chgStatus(id,status){const o=orders.find(o=>o.id===id);if(!o)return;o.status=status;if(status==='COLLECTED'){const n=new Date();o.collected={date:fd(n.toISOString().split('T')[0]),time:n.toTimeString().slice(0,5),by:cu.fn+' '+cu.ln};}if(status==='READY_FOR_COLLECTION'&&o.deliveryMethod&&o.deliveryMethod!=='None'){if(!o.commLog)o.commLog=[];o.commLog.push({method:o.deliveryMethod,event:'Ready notification',time:nowStr(),by:cu.fn+' '+cu.ln});toast('Status updated & notification sent','success');}else toast('Status updated','success');viewOrder(id);applyFilters();renderDash();}

// ── CANCEL ────────────────────────────────────────────
function openCancelOrder(id){cancelOrdId=id;selCancelReason=null;document.querySelectorAll('.reason-opt').forEach(r=>r.classList.remove('selected'));document.getElementById('cancel-notes').value='';document.getElementById('cancel-reason-display').textContent='No reason selected';['ord-detail','invoice'].forEach(m=>closeMo(m));openMo('cancel');}
function selectReason(r){selCancelReason=r;document.querySelectorAll('.reason-opt').forEach(el=>el.classList.toggle('selected',el.textContent.trim().startsWith(r.replace(' (specify below)','')||r)));document.getElementById('cancel-reason-display').textContent='Reason: '+r;}
function confirmCancel(){if(!selCancelReason){toast('Please select a reason','error');return;}const o=orders.find(o=>o.id===cancelOrdId);if(!o)return;o.status='CANCELLED';o.cancelInfo={reason:selCancelReason,notes:document.getElementById('cancel-notes').value.trim(),cancelledBy:cu.fn+' '+cu.ln,cancelledAt:nowStr()};closeMo('cancel');toast(`Order ${o.invNum} cancelled`,'success');applyFilters();renderDash();}

// ── DRAFT / RESUME ────────────────────────────────────
function saveDraft(){draft={active:true,custId:selCustId,garments:[...selGarments],gDets:JSON.parse(JSON.stringify(gDets)),due:document.getElementById('ord-due').value,priority:document.getElementById('ord-priority').value,notes:document.getElementById('ord-notes').value,dm:ordDM,branchName:orderBranchName};}
function closeOrderModal(){if(editingOrderId){editingOrderId=null;draft={active:false};}else{if(selGarments.length>0||selCustId)saveDraft();else draft.active=false;}closeMo('order');renderResumeBanner();}
function renderResumeBanner(){const area=document.getElementById('resume-area');if(!area)return;if(draft.active&&!editingOrderId&&draft.garments&&draft.garments.length>0){const c=draft.custId?customers.find(c=>c.id===draft.custId):null;area.innerHTML=`<div class="resume-banner"><div><p>📋 Unsaved order in progress</p><span>${c?c.fn+' '+c.ln:'No customer'} · ${draft.garments.length} garment${draft.garments.length!==1?'s':''}</span></div><div style="display:flex;gap:8px"><button class="btn btn-sm btn-outline" style="color:#fff;border-color:rgba(255,255,255,.4)" onclick="discardDraft()">Discard</button><button class="btn btn-sm" style="background:#fff;color:var(--brand);font-weight:700" onclick="resumeDraft()">Resume →</button></div></div>`;}else area.innerHTML='';}
function resumeDraft(){selCustId=draft.custId;selGarments=[...draft.garments];gDets=JSON.parse(JSON.stringify(draft.gDets));ordDM=draft.dm;orderBranchName=draft.branchName||cu.loc;setNewOrderMode();openMo('order');setupBranchSelector();buildGarmentGrid();selGarments.forEach(g=>{const cnt=selGarments.filter(sg=>sg.gid===g.gid).length;const card=document.getElementById('gc-'+g.gid);const cntEl=document.getElementById('gc-cnt-'+g.gid);if(card)card.classList.add('selected');if(cntEl){cntEl.textContent=cnt;cntEl.style.display='flex';}});if(draft.due)document.getElementById('ord-due').value=draft.due;document.getElementById('ord-priority').value=draft.priority||'Normal';document.getElementById('ord-notes').value=draft.notes||'';if(selCustId)selOC(selCustId);renderGI();onDueDateChange();}
function discardDraft(){draft={active:false};renderResumeBanner();}

// ── ORDER MODE HELPERS ────────────────────────────────
function setNewOrderMode(){editingOrderId=null;document.getElementById('ord-mo-title').textContent='New order';document.getElementById('edit-mode-banner').style.display='none';document.getElementById('ord-save-btn').textContent='✅ Create order';document.getElementById('ord-cancel-btn').textContent='Save draft & close';document.getElementById('ord-branch').disabled=false;}
function setEditOrderMode(o){editingOrderId=o.id;document.getElementById('ord-mo-title').textContent='Edit order';document.getElementById('edit-mode-banner').style.display='flex';document.getElementById('edit-mode-inv-num').textContent=o.invNum;document.getElementById('ord-save-btn').textContent='✅ Save changes';document.getElementById('ord-cancel-btn').textContent='Cancel edit';document.getElementById('ord-branch').disabled=true;}

function openNewOrder(){
  if(draft.active&&!editingOrderId&&draft.garments&&draft.garments.length>0){resumeDraft();return;}
  selCustId=null;selGarments=[];gDets={};ordDM=null;orderBranchName=cu.loc;
  ['ord-cust-q','ord-notes'].forEach(i=>document.getElementById(i).value='');
  document.getElementById('ord-cust-results').innerHTML='';
  document.getElementById('cust-sel-display').style.display='none';
  document.getElementById('cust-sel-search').style.display='block';
  document.getElementById('garment-items-section').style.display='none';
  document.getElementById('garment-items').innerHTML='';
  document.getElementById('ord-priority').value='Normal';
  document.getElementById('due-preview').style.display='none';
  const d=new Date();d.setDate(d.getDate()+7);
  document.getElementById('ord-due').value=d.toISOString().split('T')[0];
  onDueDateChange();setNewOrderMode();setupBranchSelector();buildGarmentGrid();updTotals();openMo('order');
}

// ── EDIT ORDER ────────────────────────────────────────
function editOrder(id){
  const o=orders.find(o=>o.id===id);if(!o)return;
  if(['CANCELLED','COLLECTED'].includes(o.status)){toast('Cannot edit a '+SL[o.status]+' order','error');return;}
  closeMo('invoice');
  selCustId=null;selGarments=[];gDets={};ordDM=null;draft={active:false};
  ['ord-cust-q','ord-notes'].forEach(i=>document.getElementById(i).value='');
  document.getElementById('ord-cust-results').innerHTML='';
  document.getElementById('cust-sel-display').style.display='none';
  document.getElementById('cust-sel-search').style.display='block';
  document.getElementById('garment-items-section').style.display='none';
  document.getElementById('garment-items').innerHTML='';
  document.getElementById('due-preview').style.display='none';
  orderBranchName=o.loc;
  setupBranchSelector();
  document.getElementById('ord-branch').value=o.loc;
  document.getElementById('ord-branch').disabled=true;
  document.getElementById('ord-branch-code').textContent='Code: '+locCode(o.loc);
  selCustId=o.custId;ordDM=o.deliveryMethod||'None';
  selOC(o.custId);
  ordDM=o.deliveryMethod||'None';
  buildGarmentGrid();
  o.garments.forEach((g,gi)=>{const key=`${g.gid}_edit_${gi}_${Date.now()+gi}`;selGarments.push({key,gid:g.gid,gname:g.type,gemoji:getGT(g.gid).emoji});gDets[key]={type:g.type,gid:g.gid,emoji:getGT(g.gid).emoji,desc:g.desc||'',alterations:g.alterations.map((a,ai)=>({id:ai,name:a.name,extraCost:a.extraCost||0,notes:a.notes||'',customName:a.customName||''})),material:g.material||0,addnotes:g.addnotes||''};});
  const gidCounts={};selGarments.forEach(g=>{gidCounts[g.gid]=(gidCounts[g.gid]||0)+1;});
  Object.entries(gidCounts).forEach(([gid,cnt])=>{const card=document.getElementById('gc-'+gid);const cntEl=document.getElementById('gc-cnt-'+gid);if(card)card.classList.add('selected');if(cntEl){cntEl.textContent=cnt;cntEl.style.display='flex';}});
  document.getElementById('ord-due').value=o.due;
  document.getElementById('ord-priority').value=o.priority||'Normal';
  document.getElementById('ord-notes').value=o.notes||'';
  onDueDateChange();setEditOrderMode(o);renderGI();openMo('order');
}

function setupBranchSelector(){
  const sel=document.getElementById('ord-branch');const codeEl=document.getElementById('ord-branch-code');
  const activeLocs=locs.filter(l=>l.status==='Active');
  sel.innerHTML=activeLocs.map(l=>`<option value="${l.nm}">${l.nm} (${l.cd})</option>`).join('');
  if(cu.role==='Admin'){sel.value=orderBranchName||cu.loc;if(!sel.value)sel.value=activeLocs[0]?.nm||'';sel.disabled=false;}
  else{sel.value=cu.loc;sel.disabled=true;}
  orderBranchName=sel.value;
  codeEl.textContent='Code: '+locCode(orderBranchName);
}
function onBranchChange(){
  orderBranchName=document.getElementById('ord-branch').value;
  document.getElementById('ord-branch-code').textContent='Code: '+locCode(orderBranchName);
  // Clear customer selection when branch changes — customers are branch-specific
  clrOC();
}
function buildGarmentGrid(){const active=garmentTypes.filter(g=>g.active);document.getElementById('garment-grid').innerHTML=active.map(gt=>{const col=cBg(gt);return`<div class="g-card" id="gc-${gt.id}" onclick="addGarment('${gt.id}','${gt.name}','${gt.emoji}')"><div class="g-cnt" id="gc-cnt-${gt.id}">0</div><div class="g-icon-wrap" style="background:${col.bg}"><span style="font-size:26px">${gt.emoji}</span></div><div class="g-name">${gt.name}</div></div>`;}).join('');}
function addGarment(gid,gname,gemoji){const key=`${gid}_${Date.now()}`;selGarments.push({key,gid,gname,gemoji});gDets[key]={type:gname,gid,emoji:gemoji,desc:'',alterations:[{id:0,name:'',extraCost:0,notes:''}],material:0,addnotes:''};const cnt=selGarments.filter(g=>g.gid===gid).length;const card=document.getElementById('gc-'+gid);const cntEl=document.getElementById('gc-cnt-'+gid);if(card)card.classList.add('selected');if(cntEl){cntEl.textContent=cnt;cntEl.style.display='flex';}renderGI();}
function remGarment(key){const g=selGarments.find(g=>g.key===key);if(g){selGarments=selGarments.filter(g=>g.key!==key);delete gDets[key];const cnt=selGarments.filter(sg=>sg.gid===g.gid).length;const card=document.getElementById('gc-'+g.gid);const cntEl=document.getElementById('gc-cnt-'+g.gid);if(card&&cnt===0)card.classList.remove('selected');if(cntEl){cntEl.textContent=cnt;if(cnt===0)cntEl.style.display='none';}}renderGI();}
function addAltG(key){if(gDets[key])gDets[key].alterations.push({id:Date.now(),name:'',extraCost:0,notes:''});renderGI();}
function remAltG(key,idx){if(gDets[key]&&gDets[key].alterations.length>1)gDets[key].alterations.splice(idx,1);renderGI();}
function updAlt(key,idx,field,val){if(gDets[key]&&gDets[key].alterations[idx]!==undefined){gDets[key].alterations[idx][field]=field==='extraCost'?parseFloat(val)||0:val;}if(field==='extraCost')updTotals();}

function renderGI(){
  document.getElementById('ord-garment-count').textContent=selGarments.length+' garment'+(selGarments.length!==1?'s':'')+' added';
  const sec=document.getElementById('garment-items-section');
  if(selGarments.length===0){sec.style.display='none';updTotals();return;}
  sec.style.display='block';
  document.getElementById('garment-items').innerHTML=selGarments.map((g,gi)=>{
    const det=gDets[g.key];const alts=det.alterations||[];const gt=getGT(g.gid);const col=cBg(gt);
    return`<div class="garment-item">
      <div class="garment-item-hd"><div class="gi-title"><div class="gi-icon-sm" style="background:${col.bg}"><span style="font-size:16px">${g.gemoji}</span></div>${g.gname} <span style="color:var(--text-muted);font-weight:400;font-size:11px">#${gi+1}</span></div><button class="remove-g" onclick="remGarment('${g.key}')">✕</button></div>
      <div style="margin-bottom:10px"><div class="gi-label">Description</div><input class="gi-input" placeholder="e.g. Blue trousers" value="${det.desc||''}" oninput="gDets['${g.key}'].desc=this.value"/></div>
      <div style="margin-bottom:6px"><div class="gi-label" style="margin-bottom:6px">Alterations required</div>
        ${alts.map((a,i)=>`<div class="alt-item"><div class="alt-item-hd"><div class="alt-item-num">${i+1}</div>
            <select class="alt-sel" onchange="updAlt('${g.key}',${i},'name',this.value)"><option value="">— Select alteration —</option>${(gt.alterations||[]).map(opt=>`<option value="${opt}"${a.name===opt?' selected':''}>${opt}</option>`).join('')}<option value="Other"${a.name==='Other'?' selected':''}>Other (specify below)</option></select>
            ${alts.length>1?`<button class="remove-alt-item" onclick="remAltG('${g.key}',${i})">✕</button>`:'<span style="width:18px"></span>'}
          </div>
          ${a.name==='Other'?`<div style="margin-bottom:8px"><div class="gi-label">Describe</div><input class="gi-input" placeholder="Describe..." oninput="updAlt('${g.key}',${i},'customName',this.value)" value="${a.customName||''}"/></div>`:''}
          <div style="display:grid;grid-template-columns:160px 1fr;gap:10px;align-items:end">
            <div><div class="gi-label">Price ($)</div><input class="gi-input" type="number" min="0" step="0.5" placeholder="0.00" value="${a.extraCost||''}" oninput="updAlt('${g.key}',${i},'extraCost',this.value)"/></div>
            <div><div class="gi-label">Notes</div><input class="gi-input" placeholder="Notes..." value="${a.notes||''}" oninput="updAlt('${g.key}',${i},'notes',this.value)"/></div>
          </div></div>`).join('')}
        <button class="add-alt-btn" onclick="addAltG('${g.key}')">+ Add another alteration</button>
      </div>
      <div style="margin-top:10px"><div class="gi-label" style="margin-bottom:6px">Additional costs</div>
        <div style="display:grid;grid-template-columns:160px 1fr;gap:10px;align-items:end">
          <div><div class="gi-label">Material ($)</div><input class="gi-input" type="number" min="0" step="0.5" placeholder="0.00" value="${det.material||''}" oninput="gDets['${g.key}'].material=parseFloat(this.value)||0;updTotals()"/></div>
          <div><div class="gi-label">Notes</div><input class="gi-input" placeholder="e.g. lining fabric..." value="${det.addnotes||''}" oninput="gDets['${g.key}'].addnotes=this.value"/></div>
        </div>
      </div>
      <div class="garment-subtotal"><span>Garment total (ex. GST):</span><strong>$${gSub(det).toFixed(2)}</strong></div>
    </div>`;}).join('');
  updTotals();
}
function updTotals(){let labour=0,mat=0;Object.values(gDets).forEach(g=>{labour+=(g.alterations||[]).reduce((s,a)=>s+(a.extraCost||0),0);mat+=g.material||0;});const exGST=labour+mat;const gst=Math.round(exGST*BIZ.GST*100)/100;const total=exGST+gst;document.getElementById('tot-labour').textContent='$'+labour.toFixed(2);document.getElementById('tot-material').textContent='$'+mat.toFixed(2);document.getElementById('tot-gst').textContent='$'+gst.toFixed(2);document.getElementById('tot-grand').textContent='$'+total.toFixed(2);}

// ════════════════════════════════════════════════════════════════════
// FIX 2: Customer search filtered by the ORDER'S BRANCH (orderBranchName)
// not by cu.loc (the logged-in user's home branch).
// So HO admin creating an order for HO only sees HO customers.
// MD admin creating an order for MD only sees MD customers.
// ════════════════════════════════════════════════════════════════════
function searchOrderCust(){
  const q=document.getElementById('ord-cust-q').value.trim().toLowerCase();
  const res=document.getElementById('ord-cust-results');
  if(q.length<1){res.innerHTML='';return;}
  // Filter customers by the SELECTED BRANCH for this order
  const branchForOrder=orderBranchName||cu.loc;
  const pool=customers.filter(c=>c.status==='Active'&&c.loc===branchForOrder);
  const list=pool.filter(c=>(c.fn+' '+c.ln).toLowerCase().includes(q)||normP(c.mob).includes(normP(q)));
  if(list.length===0){res.innerHTML=`<div style="padding:8px 12px;font-size:12px;color:var(--text-muted)">No ${branchForOrder} customers found — <a href="#" onclick="openAddCustInline();return false;" style="color:var(--brand);font-weight:600">+ add new</a></div>`;return;}
  res.innerHTML=list.slice(0,6).map(c=>`<div class="cust-result" onclick="selOC(${c.id})"><div class="c-av" style="background:${avCol(c.fn+c.ln)}">${c.fn[0]}${c.ln[0]}</div><div><div style="font-size:13px;font-weight:600">${c.fn} ${c.ln}</div><div style="font-size:11px;color:var(--text-muted)">${fmtP(c.mob)} · ${CI[c.commPref]||''} ${c.commPref}</div></div></div>`).join('');
}

function selOC(id){selCustId=id;ordDM=null;const c=customers.find(c=>c.id===id);if(!c)return;document.getElementById('cust-sel-search').style.display='none';document.getElementById('cust-sel-display').style.display='block';document.getElementById('cust-sel-display').innerHTML=`<div class="cust-selected"><div class="c-av" style="background:${avCol(c.fn+c.ln)}">${c.fn[0]}${c.ln[0]}</div><div style="flex:1"><div style="font-size:13px;font-weight:700">${c.fn} ${c.ln}</div><div style="font-size:11px;color:var(--text-muted)">${fmtP(c.mob)} · Default: ${CI[c.commPref]||''} ${c.commPref}</div><div class="delivery-override"><p>📤 Invoice delivery for this order:</p><div class="comm-pills">${['Email','SMS','WhatsApp','None'].map(m=>`<div class="comm-pill${(ordDM||c.commPref)===m?' selected':''}" onclick="setOD('${m}','${c.commPref}')">${CI[m]} ${m}</div>`).join('')}</div><div id="odn" style="font-size:11px;color:#7D6608;margin-top:4px"></div></div></div><button class="btn btn-outline btn-sm" style="align-self:flex-start" onclick="clrOC()">Change</button></div>`;ordDM=ordDM||c.commPref;updODN(ordDM,c.commPref);}
function setOD(m,def){ordDM=m;document.querySelectorAll('#cust-sel-display .comm-pill').forEach(p=>p.classList.toggle('selected',p.textContent.includes(m)));updODN(m,def);}
function updODN(m,def){const n=document.getElementById('odn');if(!n)return;n.textContent=m===def?`Using customer default (${m}).`:`⚠️ Override — invoice will be sent via ${m} for this order only.`;}
function clrOC(){selCustId=null;ordDM=null;document.getElementById('cust-sel-display').style.display='none';document.getElementById('cust-sel-search').style.display='block';document.getElementById('ord-cust-q').value='';document.getElementById('ord-cust-results').innerHTML='';}

function saveOrder(){
  if(!selCustId){toast('Please select a customer','error');return;}
  if(selGarments.length===0){toast('Please add at least one garment','error');return;}
  const due=document.getElementById('ord-due').value;if(!due){toast('Please set a due date','error');return;}
  for(const g of selGarments){const det=gDets[g.key];if(!det.alterations.some(a=>a.name&&a.name!=='')){toast(`Please select an alteration for ${det.type}`,'error');return;}}
  const garmentList=selGarments.map(g=>{const det=gDets[g.key];return{type:det.type,gid:det.gid,desc:det.desc||'',alterations:det.alterations.map(a=>({name:a.name==='Other'?a.customName||'Other':a.name,extraCost:a.extraCost||0,notes:a.notes||''})),material:det.material||0,addnotes:det.addnotes||''};});
  if(editingOrderId){
    const o=orders.find(o=>o.id===editingOrderId);if(!o){toast('Order not found','error');return;}
    o.custId=selCustId;o.due=due;o.priority=document.getElementById('ord-priority').value;o.notes=document.getElementById('ord-notes').value;o.deliveryMethod=ordDM||'None';o.garments=garmentList;
    if(!o.commLog)o.commLog=[];o.commLog.push({method:'System',event:'Order edited',time:nowStr(),by:cu.fn+' '+cu.ln});
    const savedId=editingOrderId;editingOrderId=null;draft={active:false};
    closeMo('order');toast(`${o.invNum} updated`,'success');applyFilters();applyInvFilters();renderDash();
    setTimeout(()=>viewInvoice(savedId),300);
  } else {
    // ── NEW ORDER: generate invoice number from branch + today ──
    const branchName=orderBranchName||cu.loc;
    const branchLocCode=locCode(branchName);
    const t=today();
    // Invoice number generated ONCE here, never recalculated
    const invNum=InvoiceRegistry.generate(branchLocCode,t);
    const dm=ordDM||'None';
    const commLog=[];if(dm!=='None')commLog.push({method:dm,event:'Invoice created & sent',time:nowStr(),by:cu.fn+' '+cu.ln});
    const newOrder={id:noid++,invNum,custId:selCustId,loc:branchName,status:'NEW',due,priority:document.getElementById('ord-priority').value,notes:document.getElementById('ord-notes').value,deliveryMethod:dm,garments:garmentList,created:t,createdBy:cu.fn+' '+cu.ln,collected:null,commLog,cancelInfo:null,discount:null,payments:[],paymentStatus:'Unpaid',amountPaid:0};
    orders.push(newOrder);draft={active:false};
    closeMo('order');toast(`Order created: ${invNum}`,'success');showPage('orders');
    setTimeout(()=>viewInvoice(newOrder.id),300);
  }
}

// ── INVOICE ───────────────────────────────────────────
function buildInvHTML(o){
  const c=customers.find(c=>c.id===o.custId);const locObj=locs.find(l=>l.nm===o.loc);
  const preGST=oPreGST(o);const disc=calcDisc(o);const exGST=oExGST(o);const gst=calcGST(o);const net=oNet(o);const bal=oBal(o);
  const ps5a=calcPayStatus(o);const sc=o.status==='CANCELLED'?'cancelled':ps5a==='Paid'?'paid':ps5a==='Partial'?'partial':'unpaid';
  const st=o.status==='CANCELLED'?'CANCELLED':ps5a==='Paid'?'PAID IN FULL':ps5a==='Partial'?'PARTIAL PAYMENT':'UNPAID';
  const rows=o.garments.map(g=>{const gt=getGT(g.gid);const altNames=(g.alterations||[]).map(a=>a.name).filter(Boolean);return`<tr><td><div class="inv-g-name">${gt.emoji} ${g.type}${g.desc?' — '+g.desc:''}</div><div class="inv-g-alts">${altNames.map(n=>`<span class="alt-tag">${n}</span>`).join('')}${g.addnotes?`<div style="margin-top:3px;color:var(--text-muted)">Note: ${g.addnotes}</div>`:''}</div></td><td class="right">$${gSub(g).toFixed(2)}</td></tr>`;}).join('');
  return`<div class="invoice-preview" id="printable-invoice"><div class="inv-hd"><div><div class="inv-biz-name">${BIZ.name}</div><div class="inv-biz-sub">${locObj?locObj.ad+'<br>':''}<strong>${locObj?locObj.ph:''}</strong>${locObj?' · ':''}<a style="color:rgba(255,255,255,.85)">${BIZ.email}</a><br>${BIZ.abn}</div></div><div class="inv-title-blk"><div class="inv-title">INVOICE</div><div class="inv-num">${o.invNum}</div><div class="inv-stamp ${sc}">${st}</div></div></div>
    <div class="inv-body"><div class="inv-meta"><div class="inv-meta-box"><h4>Bill to</h4><p><strong>${c?c.fn+' '+c.ln:'Unknown'}</strong><br>${c&&c.mob?fmtP(c.mob)+'<br>':''}${c&&c.email?c.email+'<br>':''}${c&&c.type&&c.type!=='Regular'?c.type:''}</p></div><div class="inv-meta-box inv-meta-right"><h4>Invoice details</h4><p><strong>Invoice number:</strong> ${o.invNum}<br><strong>Date issued:</strong> ${fd(o.created)}<br><strong>Due date:</strong> ${fd(o.due)}<br><strong>Branch:</strong> ${o.loc}<br><strong>Prepared by:</strong> ${o.createdBy}</p></div></div>
    <table class="inv-tbl"><thead><tr><th>Garment & alterations</th><th class="right">Amount (ex. GST)</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="inv-totals"><div class="inv-totals-box"><div class="inv-tot-row"><span>Subtotal (ex. GST)</span><span>$${preGST.toFixed(2)}</span></div>${o.discount?`<div class="inv-tot-row disc-row"><span>Discount — ${o.discount.reason}${o.discount.type==='pct'?' ('+o.discount.value+'%)':''}${o.discount.idType?' · '+o.discount.idType:''}</span><span>-$${disc.toFixed(2)}</span></div>`:''}<div class="inv-tot-row tax-row"><span>GST 10%</span><span>$${gst.toFixed(2)}</span></div><div class="inv-tot-row grand"><span>Total (inc. GST)</span><span>$${net.toFixed(2)}</span></div>${oAmtPaid(o)>0?`<div class="inv-tot-row paid-row"><span>Amount paid</span><span>-$${oAmtPaid(o).toFixed(2)}</span></div>`:''}${bal>0?`<div class="inv-tot-row bal-row"><span>Balance owing</span><span>$${bal.toFixed(2)}</span></div>`:`<div class="inv-tot-row" style="color:var(--success);font-weight:700"><span>✅ Paid in full</span><span></span></div>`}</div></div></div>
    <div class="inv-footer"><div class="inv-footer-terms"><strong>Payment terms</strong>${BIZ.terms.split('\n').map(t=>`${t}<br>`).join('')}</div><div class="inv-footer-sig"><div style="font-size:11px;color:var(--text-muted)">Authorised by</div><div style="font-size:13px;font-weight:700;margin:4px 0">${o.createdBy}</div><div style="font-size:11px;color:var(--text-muted)">${o.loc}</div></div></div></div>`;
}
function viewInvoice(id){
  const o=orders.find(o=>o.id===id);if(!o)return;
  const dm=o.deliveryMethod||'None';const isCan=o.status==='CANCELLED';const isCollected=o.status==='COLLECTED';
  document.getElementById('inv-mo-title').textContent=`Invoice — ${o.invNum}`;
  let html=buildInvHTML(o);
  if((o.commLog||[]).length>0){html+=`<div class="send-invoice-box" style="margin-top:14px"><h4>${CI[dm]||''} Communication log</h4>${o.commLog.map(l=>`<div class="send-log-item"><span>${l.method}: ${l.event}</span><span>${l.time} · ${l.by}</span></div>`).join('')}</div>`;}
  document.getElementById('inv-mo-body').innerHTML=html;
  const canDisc=!isCan&&cu.role!=='Staff';const canEdit=!isCan&&!isCollected;
  document.getElementById('inv-mo-ft').innerHTML=`
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      ${canEdit?`<button class="btn btn-edit btn-sm" onclick="editOrder(${o.id})">✏️ Edit order</button>`:''}
      ${!isCan?`<button class="btn btn-danger btn-sm" onclick="closeMo('invoice');openCancelOrder(${o.id})">🚫 Cancel order</button>`:''}
      ${canDisc&&!o.discount?`<button class="btn btn-outline btn-sm" onclick="openDiscount(${o.id})">🏷️ Discount</button>`:''}
      ${canDisc&&o.discount?`<button class="btn btn-outline btn-sm" style="color:var(--danger);border-color:var(--danger)" onclick="removeDiscount(${o.id})">✕ Discount</button>`:''}
      ${!isCan&&dm!=='None'?`<button class="send-btn send-${dm.toLowerCase()}" onclick="resendInv(${o.id})">${CI[dm]||''} Resend</button>`:''}
    </div>
    <div style="display:flex;gap:8px"><button class="btn btn-outline btn-sm" onclick="printInvoice()">🖨️ Print</button><button class="btn btn-outline" onclick="closeMo('invoice')">Close</button></div>`;
  openMo('invoice');
}
function resendInv(id){const o=orders.find(o=>o.id===id);if(!o)return;const dm=o.deliveryMethod||'None';if(!o.commLog)o.commLog=[];o.commLog.push({method:dm,event:'Invoice resent',time:nowStr(),by:cu.fn+' '+cu.ln});toast(`${CI[dm]||''} Invoice resent`,'success');viewInvoice(id);applyInvFilters();}
function openDiscount(id){discOrdId=id;document.getElementById('disc-val').value='';document.getElementById('disc-type').value='pct';document.getElementById('disc-reason').value='Senior discount';document.getElementById('disc-id-type').value='';document.getElementById('disc-id-note').value='';document.getElementById('disc-preview').textContent='Enter a value above to preview.';openMo('discount');}
function previewDiscount(){const o=orders.find(o=>o.id===discOrdId);if(!o)return;const type=document.getElementById('disc-type').value;const val=parseFloat(document.getElementById('disc-val').value)||0;const pre=oPreGST(o);const disc=type==='pct'?Math.round(pre*(val/100)*100)/100:Math.min(val,pre);const exGST=pre-disc;const gst=Math.round(exGST*BIZ.GST*100)/100;document.getElementById('disc-preview').innerHTML=`Subtotal: <strong>$${pre.toFixed(2)}</strong> → Discount: <strong style="color:var(--success)">-$${disc.toFixed(2)}</strong> + GST: <strong>$${gst.toFixed(2)}</strong> → Total: <strong style="color:var(--brand)">$${(exGST+gst).toFixed(2)}</strong>`;}
function applyDiscount(){
  const o=orders.find(o=>o.id===discOrdId);if(!o)return;
  const type=document.getElementById('disc-type').value;
  const val=parseFloat(document.getElementById('disc-val').value);
  const idType=document.getElementById('disc-id-type').value;
  const idNote=document.getElementById('disc-id-note').value.trim();
  if(!val||val<=0){toast('Enter a valid discount value','error');return;}
  if(!idType){toast('Please select the ID type shown','error');document.getElementById('disc-id-type').focus();return;}
  if(!idNote){toast('Please enter the ID details — this is mandatory','error');document.getElementById('disc-id-note').focus();return;}
  o.discount={type,value:val,reason:document.getElementById('disc-reason').value,idType,idNote,appliedBy:cu.fn+' '+cu.ln,appliedAt:nowStr()};
  syncPayStatus(o);
  closeMo('discount');viewInvoice(discOrdId);applyInvFilters();
  toast('Discount applied — ID verified ✅','success');
}
function removeDiscount(id){const o=orders.find(o=>o.id===id);if(!o)return;o.discount=null;viewInvoice(id);applyInvFilters();toast('Discount removed','success');}
function printInvoice(){const el=document.getElementById('printable-invoice');if(!el)return;const w=window.open('','_blank');w.document.write(`<!DOCTYPE html><html><head><title>Invoice</title><style>*{box-sizing:border-box;margin:0;padding:0;font-family:system-ui,sans-serif}body{background:#fff;padding:20px}.invoice-preview{border:1px solid #ddd;border-radius:8px;overflow:hidden}.inv-hd{background:#1B4F72;color:#fff;padding:22px 26px;display:flex;align-items:flex-start;justify-content:space-between;gap:16px}.inv-biz-name{font-size:18px;font-weight:800}.inv-biz-sub{font-size:11px;opacity:.85;line-height:1.7}.inv-title-blk{text-align:right}.inv-title{font-size:20px;font-weight:800}.inv-num{font-size:12px;font-family:monospace;background:rgba(255,255,255,.15);padding:3px 10px;border-radius:4px;display:inline-block;margin-top:4px}.inv-stamp{display:inline-block;padding:3px 10px;border-radius:4px;font-size:10px;font-weight:700;border:2px solid;margin-top:6px}.inv-stamp.unpaid{border-color:rgba(255,200,0,.7);color:rgba(255,230,100,1)}.inv-stamp.paid{border-color:rgba(100,255,150,.7);color:rgba(150,255,180,1)}.inv-stamp.partial{border-color:rgba(255,200,100,.7);color:rgba(255,220,120,1)}.inv-stamp.cancelled{border-color:rgba(255,120,120,.7);color:rgba(255,150,150,1)}.inv-body{padding:20px 26px}.inv-meta{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;padding-bottom:16px;border-bottom:1px solid #ddd}.inv-meta-box h4{font-size:10px;font-weight:700;color:#6B7A8D;text-transform:uppercase;margin-bottom:5px}.inv-meta-box p{font-size:12px;line-height:1.7}.inv-meta-right{text-align:right}.inv-tbl{width:100%;border-collapse:collapse;margin-bottom:14px}.inv-tbl th{font-size:10px;font-weight:700;color:#6B7A8D;text-transform:uppercase;padding:7px 10px;border-bottom:2px solid #ddd;background:#FAFBFC}.inv-tbl th.right{text-align:right}.inv-tbl td{padding:9px 10px;border-bottom:1px solid #F0F3F7;font-size:12px;vertical-align:top}.inv-tbl td.right{text-align:right;font-weight:700}.inv-g-name{font-weight:700;font-size:13px;margin-bottom:3px}.inv-g-alts{font-size:11px;color:#6B7A8D}.alt-tag{display:inline-block;background:#EAF0FB;color:#1B4F72;padding:2px 8px;border-radius:4px;font-size:10px;margin:1px}.inv-totals{display:flex;justify-content:flex-end;border-top:2px solid #ddd;padding-top:12px}.inv-totals-box{min-width:240px}.inv-tot-row{display:flex;justify-content:space-between;padding:3px 0;font-size:12px}.inv-tot-row.grand{font-size:15px;font-weight:800;border-top:2px solid #ddd;margin-top:5px;padding-top:7px;color:#1B4F72}.inv-tot-row.disc-row{color:#1E8449;font-weight:600}.inv-tot-row.tax-row{color:#6B7A8D}.inv-tot-row.bal-row{color:#C0392B;font-weight:800}.inv-tot-row.paid-row{color:#1E8449;font-weight:700}.inv-footer{padding:14px 26px;background:#F8FAFC;border-top:1px solid #ddd;display:flex;justify-content:space-between;gap:16px}.inv-footer-terms{font-size:11px;color:#6B7A8D;line-height:1.7}.inv-footer-terms strong{color:#1A2533;display:block;margin-bottom:2px}.inv-footer-sig{text-align:right;font-size:11px;color:#6B7A8D}@media print{body{padding:0}}</style></head><body>${el.outerHTML}
<!-- OUTSTANDING MODAL -->
<div class="mo" id="mo-outstanding">
  <div class="outstanding-modal modal">
    <div class="mo-hd">
      <span class="mo-t">💰 Outstanding balances</span>
      <button class="mo-x" onclick="closeMo('outstanding')">×</button>
    </div>
    <div class="out-filter-bar">
      <div>
        <label style="font-size:10px;font-weight:700;color:var(--text-muted);text-transform:uppercase;display:block;margin-bottom:3px">Branch</label>
        <select id="out-f-branch" onchange="renderOutstanding()">
          <option value="">All branches</option>
        </select>
      </div>
      <div>
        <label style="font-size:10px;font-weight:700;color:var(--text-muted);text-transform:uppercase;display:block;margin-bottom:3px">Month</label>
        <select id="out-f-month" onchange="renderOutstanding()">
          <option value="">All time</option>
          <option value="this-month">This month</option>
          <option value="last-month">Last month</option>
          <option value="this-year">This year</option>
        </select>
      </div>
      <div>
        <label style="font-size:10px;font-weight:700;color:var(--text-muted);text-transform:uppercase;display:block;margin-bottom:3px">Payment</label>
        <select id="out-f-pay" onchange="renderOutstanding()">
          <option value="">All outstanding</option>
          <option value="Unpaid">Unpaid only</option>
          <option value="Partly Paid">Partly paid only</option>
        </select>
      </div>
      <div style="margin-left:auto;font-size:12px;color:var(--text-muted)" id="out-count"></div>
    </div>
    <div style="overflow-y:auto;flex:1">
      <div id="out-table-wrap" class="tw"></div>
    </div>
    <div class="out-total-bar">
      <span>Total outstanding</span>
      <span id="out-total">$0.00</span>
    </div>
  </div>
</div>

<!-- COLLECT WARNING MODAL -->
<div class="mo" id="mo-collect-warn">
  <div class="modal" style="width:440px">
    <div class="mo-hd" style="background:linear-gradient(90deg,var(--danger),#E74C3C);border-radius:14px 14px 0 0">
      <span class="mo-t" style="color:#fff">⚠️ Cannot collect — balance outstanding</span>
      <button class="mo-x" style="color:#fff" onclick="collectWarnClose()">×</button>
    </div>
    <div class="mo-bd">
      <div style="background:#FDEDEC;border:1.5px solid #F1948A;border-radius:10px;padding:16px 18px;margin-bottom:16px">
        <div style="font-size:14px;font-weight:700;color:var(--danger);margin-bottom:8px">🚫 Collection blocked</div>
        <p style="font-size:13px;color:#7B241C;line-height:1.7">
          <strong id="collect-warn-name"></strong> (<span id="collect-warn-inv" style="font-family:monospace"></span>) 
          has an outstanding balance of <strong id="collect-warn-bal" style="font-size:15px"></strong>.
        </p>
        <p style="font-size:12px;color:#7B241C;margin-top:8px">
          The order <strong>cannot be collected</strong> until the balance is fully paid.
        </p>
      </div>
      <div style="background:#EAFAF1;border:1.5px solid #A9DFBF;border-radius:10px;padding:14px 16px">
        <div style="font-size:12px;font-weight:700;color:var(--success);margin-bottom:6px">✅ What to do next</div>
        <p style="font-size:12px;color:#1E6B3A;line-height:1.7">
          Click <strong>Record Payment</strong> below to take the remaining payment from the customer. 
          Once the balance reaches $0 and status shows <strong>Fully Paid</strong>, 
          you can then mark the order as Collected.
        </p>
      </div>
    </div>
    <div class="mo-ft">
      <button class="btn btn-outline" onclick="collectWarnClose()">Close</button>
      <button class="rec-pay-btn" onclick="collectWarnPay()">💳 Record payment now</button>
    </div>
  </div>
</div>
</body></html>`);w.document.close();setTimeout(()=>w.print(),400);}

// ── CUSTOMERS ─────────────────────────────────────────
function openAddCustInline(){editCustId=null;selComm=[];['c-fn','c-ln','c-mob','c-land','c-email','c-notes'].forEach(i=>document.getElementById(i).value='');document.getElementById('c-type').value='Regular';updCommPills();document.getElementById('cust-save-btn').onclick=saveCustInline;document.getElementById('cust-mo-t').textContent='New customer';openMo('customer');}
function saveCustInline(){const fn=document.getElementById('c-fn').value.trim(),ln=document.getElementById('c-ln').value.trim();const mob=normP(document.getElementById('c-mob').value),land=normP(document.getElementById('c-land').value);if(!fn||!ln){toast('Name required','error');return;}if(!mob&&!land){toast('Phone required','error');return;}const cp=selComm.length>0?selComm[0]:'None';
  // New customer is assigned to the BRANCH of the current order
  const nc={id:ncid++,fn,ln,mob,land,email:document.getElementById('c-email').value.trim(),loc:orderBranchName||cu.loc,type:document.getElementById('c-type').value,commPref:cp,status:'Active'};customers.push(nc);closeMo('customer');selOC(nc.id);toast(fn+' '+ln+' added','success');}
function openAddCustomer(){editCustId=null;selComm=[];['c-fn','c-ln','c-mob','c-land','c-email','c-notes'].forEach(i=>document.getElementById(i).value='');document.getElementById('c-type').value='Regular';updCommPills();document.getElementById('cust-save-btn').onclick=saveCustomer;document.getElementById('cust-mo-t').textContent='New customer';openMo('customer');}
function editCustomer(id){const c=customers.find(c=>c.id===id);if(!c)return;editCustId=id;selComm=c.commPref&&c.commPref!=='None'?[c.commPref]:[];document.getElementById('c-fn').value=c.fn;document.getElementById('c-ln').value=c.ln;document.getElementById('c-mob').value=fmtP(c.mob);document.getElementById('c-land').value=fmtP(c.land||'');document.getElementById('c-email').value=c.email||'';document.getElementById('c-notes').value=c.notes||'';document.getElementById('c-type').value=c.type||'Regular';updCommPills();document.getElementById('cust-save-btn').onclick=saveCustomer;document.getElementById('cust-mo-t').textContent='Edit customer';openMo('customer');}
function toggleComm(val){if(val==='None'){selComm=selComm.includes('None')?[]:['None'];}else{selComm=selComm.filter(v=>v!=='None');const i=selComm.indexOf(val);if(i>=0)selComm.splice(i,1);else selComm.push(val);}updCommPills();}
function updCommPills(){document.querySelectorAll('#comm-pills .comm-pill').forEach(p=>{p.classList.toggle('selected',selComm.includes(p.dataset.v));});const note=document.getElementById('comm-note');if(selComm.includes('Email'))note.textContent='📧 Invoices via email.';else if(selComm.includes('WhatsApp'))note.textContent='🟢 Via WhatsApp.';else if(selComm.includes('SMS'))note.textContent='💬 Via SMS.';else if(selComm.includes('None'))note.textContent='🚫 No automated messages.';else note.textContent='';}
function saveCustomer(){const fn=document.getElementById('c-fn').value.trim(),ln=document.getElementById('c-ln').value.trim();const mob=normP(document.getElementById('c-mob').value),land=normP(document.getElementById('c-land').value);if(!fn||!ln){toast('Name required','error');return;}if(!mob&&!land){toast('Phone required','error');return;}const cp=selComm.length>0?selComm[0]:'None';if(editCustId){const c=customers.find(c=>c.id===editCustId);if(c)Object.assign(c,{fn,ln,mob,land,email:document.getElementById('c-email').value.trim(),type:document.getElementById('c-type').value,commPref:cp,notes:document.getElementById('c-notes').value.trim()});closeMo('customer');renderCustomers();toast(fn+' updated','success');}else{customers.push({id:ncid++,fn,ln,mob,land,email:document.getElementById('c-email').value.trim(),loc:cu.loc,type:document.getElementById('c-type').value,commPref:cp,notes:document.getElementById('c-notes').value.trim(),status:'Active'});closeMo('customer');renderCustomers();toast(fn+' '+ln+' added','success');}}
function renderCustomers(){const q=(document.getElementById('cust-search').value||'').toLowerCase();let list=myCusts();if(q)list=list.filter(c=>(c.fn+' '+c.ln).toLowerCase().includes(q)||normP(c.mob).includes(normP(q)));document.getElementById('cust-count').textContent=`Customers (${list.length})`;const wrap=document.getElementById('cust-table-wrap');if(list.length===0){wrap.innerHTML=`<div style="text-align:center;padding:30px;color:var(--text-muted)">No customers found.</div>`;return;}wrap.innerHTML=`<table><thead><tr><th>Customer</th><th>Mobile</th><th>Email</th><th>Delivery</th><th>Type</th><th>Branch</th><th>Orders</th><th></th></tr></thead><tbody>${list.map(c=>{const oc=orders.filter(o=>o.custId===c.id).length;return`<tr><td><div style="display:flex;align-items:center;gap:8px"><div class="c-av" style="background:${avCol(c.fn+c.ln)}">${c.fn[0]}${c.ln[0]}</div><strong>${c.fn} ${c.ln}</strong></div></td><td>${fmtP(c.mob)||'—'}</td><td style="color:var(--text-muted)">${c.email||'—'}</td><td>${CI[c.commPref]||''} <span style="font-size:12px">${c.commPref||'Not set'}</span></td><td style="font-size:12px">${c.type}</td><td style="font-size:11px;color:var(--text-muted)">${c.loc}</td><td><span class="badge b-new">${oc} order${oc!==1?'s':''}</span></td><td><button class="btn btn-outline btn-sm" onclick="editCustomer(${c.id})">Edit</button></td></tr>`;}).join('')}</tbody></table>`;}
function renderUsers(){const list=cu.role==='Admin'?users:users.filter(u=>u.loc===cu.loc);document.getElementById('u-body').innerHTML=list.map(u=>`<tr><td><strong>${u.fn} ${u.ln}</strong></td><td style="color:var(--text-muted)">${u.em}</td><td><span class="badge b-${u.role.toLowerCase()}">${u.role}</span></td><td>${u.loc}</td><td><span class="badge b-active">${u.status}</span></td><td><button class="btn btn-outline btn-sm" onclick="togUser(${u.id})">${u.status==='Active'?'Deactivate':'Activate'}</button></td></tr>`).join('');}
function togUser(id){const u=users.find(u=>u.id===id);if(!u||u.em===cu.em)return;u.status=u.status==='Active'?'Inactive':'Active';renderUsers();toast(u.fn+' is now '+u.status);}
function saveUser(){const fn=document.getElementById('ufn').value.trim(),ln=document.getElementById('uln').value.trim(),em=document.getElementById('uem').value.trim(),ro=document.getElementById('uro').value,lo=document.getElementById('ulo').value,pa=document.getElementById('upa').value;if(!fn||!em||!pa){toast('Fill in all fields','error');return;}users.push({id:nuid++,fn,ln,em,role:ro,loc:lo,status:'Active'});closeMo('user');renderUsers();toast(fn+' added','success');}
function renderLocs(){document.getElementById('l-body').innerHTML=locs.map(l=>`<tr><td><strong>${l.nm}</strong><br><span style="font-size:11px;color:var(--text-muted)">${l.ad||''}</span></td><td><code style="background:var(--bg);padding:2px 6px;border-radius:4px;font-size:11px">${l.cd}</code></td><td style="font-size:12px">${l.ty}</td><td><span class="badge b-active">${l.status}</span></td><td><button class="btn btn-outline btn-sm" onclick="togLoc(${l.id})">${l.status==='Active'?'Disable':'Enable'}</button></td></tr>`).join('');}
function togLoc(id){const l=locs.find(l=>l.id===id);if(!l)return;l.status=l.status==='Active'?'Inactive':'Active';renderLocs();toast(l.nm+' is now '+l.status);}
function saveLoc(){const nm=document.getElementById('lnm').value.trim(),cd=document.getElementById('lcd').value.trim().toUpperCase();if(!nm||!cd){toast('Name and code required','error');return;}locs.push({id:nlid++,nm,cd,ty:document.getElementById('lty').value,ph:'',ad:'',status:'Active'});closeMo('loc');renderLocs();toast(nm+' added','success');}

// ── PHASE 5A: Work Status update ────────────────────────────────
function updWorkStatus(ordId, newWs) {
  const id=parseInt(ordId,10);
  const o = orders.find(o => o.id === id);
  if (!o) return;
  // Block Collected unless Fully Paid
  if (newWs === 'Collected' && calcPayStatus(o) !== 'Paid') {
    // Show blocking warning modal
    pendingCollectedId = parseInt(ordId, 10);
    const bal = oBal(o);
    const c = customers.find(c => c.id === o.custId);
    // Open modal FIRST before any re-render
    document.getElementById('collect-warn-name').textContent = c ? c.fn + ' ' + c.ln : 'Customer';
    document.getElementById('collect-warn-inv').textContent = o.invNum;
    document.getElementById('collect-warn-bal').textContent = '$' + bal.toFixed(2);
    openMo('collect-warn');
    // Re-render table after modal is open to reset dropdown visually
    setTimeout(() => applyInvFilters(), 50);
    return;
  }
  o.workStatus = newWs;
  if (newWs === 'Collected' && o.status !== 'COLLECTED') {
    o.status = 'COLLECTED';
    const n = new Date();
    o.collected = {date: fd(n.toISOString().split('T')[0]), time: n.toTimeString().slice(0,5), by: cu.fn + ' ' + cu.ln};
  }
  toast(o.invNum + ' — ' + newWs, 'success');
  applyInvFilters();
  applyFilters();
  renderDash();
}

let pendingCollectedId = null;

function collectWarnPay() {
  closeMo('collect-warn');
  if (pendingCollectedId) openPayment(pendingCollectedId);
}
function collectWarnClose() {
  pendingCollectedId = null;
  closeMo('collect-warn');
}

// ── PHASE 5A: Outstanding modal ──────────────────────────────────
function openOutstanding() {
  // Populate branch filter
  const brSel = document.getElementById('out-f-branch');
  if (brSel) {
    const myLocs = cu.role === 'Admin' ? locs : locs.filter(l => l.nm === cu.loc);
    brSel.innerHTML = '<option value="">All branches</option>' + myLocs.map(l => `<option value="${l.nm}">${l.nm}</option>`).join('');
  }
  renderOutstanding();
  openMo('outstanding');
}

function renderOutstanding() {
  const fBranch = (document.getElementById('out-f-branch') || {}).value || '';
  const fMonth = (document.getElementById('out-f-month') || {}).value || '';
  const fPay = (document.getElementById('out-f-pay') || {}).value || '';

  let list = myOrders().filter(o => o.status !== 'CANCELLED' && oBal(o) > 0);

  if (fBranch) list = list.filter(o => o.loc === fBranch);

  if (fMonth) {
    const now = new Date();
    const yr = now.getFullYear(), mo = now.getMonth();
    list = list.filter(o => {
      const d = new Date(o.created + 'T00:00:00');
      if (fMonth === 'this-month') return d.getFullYear() === yr && d.getMonth() === mo;
      if (fMonth === 'last-month') {
        const lm = mo === 0 ? 11 : mo - 1, ly = mo === 0 ? yr - 1 : yr;
        return d.getFullYear() === ly && d.getMonth() === lm;
      }
      if (fMonth === 'this-year') return d.getFullYear() === yr;
      return true;
    });
  }

  if (fPay === 'Unpaid') list = list.filter(o => calcPayStatus(o) === 'Unpaid');
  if (fPay === 'Partly Paid') list = list.filter(o => calcPayStatus(o) === 'Partial');

  // Sort by balance descending
  list.sort((a, b) => oBal(b) - oBal(a));

  const total = list.reduce((s, o) => s + oBal(o), 0);
  document.getElementById('out-count').textContent = list.length + ' invoice' + (list.length !== 1 ? 's' : '');
  document.getElementById('out-total').textContent = '$' + total.toFixed(2);

  const wrap = document.getElementById('out-table-wrap');
  if (!list.length) {
    wrap.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted)"><div style="font-size:36px;margin-bottom:10px">✅</div><h3>No outstanding balances</h3></div>';
    return;
  }

  wrap.innerHTML = `<table>
    <thead><tr>
      <th>Invoice #</th><th>Date</th><th>Customer</th><th>Branch</th>
      <th>Total Amt</th><th>Paid</th><th>Balance</th><th>Status</th><th>Work Status</th><th>View</th>
    </tr></thead>
    <tbody>
    ${list.map(o => {
      const c = customers.find(c => c.id === o.custId);
      const ps = calcPayStatus(o);
      const psLabel = ps === 'Paid' ? 'Fully Paid' : ps === 'Partial' ? 'Partly Paid' : 'Unpaid';
      const psCls = ps === 'Paid' ? 'ps-full' : ps === 'Partial' ? 'ps-partly' : 'ps-unpaid';
      const net = oNet(o), paid = oAmtPaid(o), bal = oBal(o);
      const ws = o.workStatus || 'New';
      return `<tr style="background:${bal > 0 ? '#FFFBF9' : '#fff'}">
        <td><strong style="font-family:monospace;font-size:11px">${o.invNum}</strong></td>
        <td style="font-size:11px;color:var(--text-muted)">${fd(o.created)}</td>
        <td style="font-weight:600">${c ? c.fn + ' ' + c.ln : '—'}<div style="font-size:11px;color:var(--text-muted)">${c ? fmtP(c.mob) : ''}</div></td>
        <td style="font-size:11px;color:var(--text-muted)">${o.loc}</td>
        <td style="font-weight:700">$${net.toFixed(2)}</td>
        <td style="color:${paid > 0 ? 'var(--success)' : 'var(--text-muted)'};font-weight:600">$${paid.toFixed(2)}</td>
        <td style="font-weight:800;color:var(--danger);font-size:14px">$${bal.toFixed(2)}</td>
        <td><span class="pay-status-badge ${psCls}">${psLabel}</span></td>
        <td><span style="font-size:11px;font-weight:600;color:var(--text-muted)">${ws}</span></td>
        <td><button class="btn btn-brand btn-sm" onclick="closeMo('outstanding');viewInvoice(${o.id})">View</button></td>
      </tr>`;
    }).join('')}
    </tbody>
  </table>`;
}


// ── STRIPE PAYMENT INTEGRATION ────────────────────────────
let stripe = null;
let cardElement = null;

// Initialize Stripe (called after login)
function initializeStripe() {
  const pubKey = window.STRIPE_PUBLISHABLE_KEY;
  if (window.Stripe && pubKey && !stripe) {
    stripe = Stripe(pubKey);
    console.log('✅ Stripe initialized');
  }
}

// Open payment modal for an order
function openPayment(ordId) {
  const o = orders.find(o => o.id === ordId);
  if (!o) return;

  // Set payment info
  const c = customers.find(c => c.id === o.custId);
  const amountDue = oBal(o);
  
  document.getElementById('payment-order-info').textContent = o.invNum + ' — ' + (c ? c.fn + ' ' + c.ln : '?');
  document.getElementById('payment-amount-due').textContent = '$' + amountDue.toFixed(2);
  
  // Store order ID for later submission
  document.getElementById('payment-submit-btn').dataset.orderId = ordId;
  document.getElementById('payment-submit-btn').dataset.amount = amountDue;
  
  // Reset form
  document.getElementById('manual-amount').value = amountDue.toFixed(2);
  document.getElementById('manual-date').value = today();
  document.getElementById('manual-reference').value = '';
  document.getElementById('card-errors').textContent = '';
  document.getElementById('payment-processing').style.display = 'none';
  
  // Default to card method
  selectPaymentMethod('card');
  
  openMo('payment');
}

// Select payment method
function selectPaymentMethod(method) {
  const stripeSection = document.getElementById('stripe-payment-section');
  const manualSection = document.getElementById('manual-payment-section');
  const submitBtn = document.getElementById('payment-submit-btn');
  
  // Reset card element if switching
  if (method === 'card' && !stripe) {
    document.getElementById('card-errors').textContent = 'Card payments are unavailable right now.';
  }

  if (method === 'card' && !cardElement && stripe) {
    const elements = stripe.elements();
    cardElement = elements.create('card');
    cardElement.mount('#card-element');
  }
  
  // Update button text and styling
  submitBtn.textContent = 'Record Payment';
  submitBtn.style.background = '';
  submitBtn.style.color = '';
  
  if (method === 'card') {
    stripeSection.style.display = 'block';
    manualSection.style.display = 'none';
    submitBtn.textContent = '💳 Process payment';
  } else if (method === 'cash') {
    stripeSection.style.display = 'none';
    manualSection.style.display = 'block';
    submitBtn.textContent = '💵 Record cash payment';
  } else if (method === 'bank') {
    stripeSection.style.display = 'none';
    manualSection.style.display = 'block';
    submitBtn.textContent = '🏦 Record bank transfer';
  }
  
  // Update button styling
  document.querySelectorAll('.payment-method-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.method === method);
  });
}

// Submit payment
async function submitPayment() {
  const orderId = parseInt(document.getElementById('payment-submit-btn').dataset.orderId, 10);
  const o = orders.find(o => o.id === orderId);
  if (!o) return;

  const selectedMethod = document.querySelector('.payment-method-btn.active')?.dataset.method || 'card';
  const amountDue = parseFloat(document.getElementById('payment-submit-btn').dataset.amount);
  
  if (selectedMethod === 'card') {
    await processStripePayment(orderId, amountDue);
  } else if (selectedMethod === 'cash') {
    processManualPayment(orderId, 'Cash', 'Cash');
  } else if (selectedMethod === 'bank') {
    processManualPayment(orderId, 'Bank Transfer', 'Bank Transfer');
  }
}

// Process Stripe card payment
async function processStripePayment(orderId, amount) {
  if (!stripe || !cardElement) {
    toast('Stripe not initialized', 'error');
    return;
  }

  const processingDiv = document.getElementById('payment-processing');
  processingDiv.style.display = 'block';
  document.getElementById('payment-submit-btn').disabled = true;
  document.getElementById('payment-cancel-btn').disabled = true;

  try {
    // Create payment intent on backend
    const piResponse = await fetch(`${API_CONFIG.url}/api/stripe/create-payment-intent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + (localStorage.getItem('auth_token') || ''),
      },
      body: JSON.stringify({
        orderId: orderId,
        amount: amount
      })
    });

    if (!piResponse.ok) {
      throw new Error('Failed to create payment intent');
    }

    const piData = await piResponse.json();
    
    // Confirm payment with Stripe Elements
    const { paymentIntent, error } = await stripe.confirmCardPayment(piData.clientSecret, {
      payment_method: {
        card: cardElement,
        billing_details: {}
      }
    });

    if (error) {
      document.getElementById('card-errors').textContent = error.message || 'Payment failed';
      toast('Payment failed: ' + (error.message || 'Unknown error'), 'error');
    } else if (paymentIntent && paymentIntent.status === 'succeeded') {
      toast('✅ Payment processed successfully!', 'success');
      closeMo('payment');
      setTimeout(() => {
        applyInvFilters();
        applyFilters();
        renderDash();
      }, 500);
    } else if (paymentIntent && paymentIntent.status === 'requires_action') {
      // 3D Secure or other authentication required
      toast('Payment requires additional verification', 'error');
      document.getElementById('card-errors').textContent = 'Additional authentication required. Please complete the verification.';
    }
  } catch (err) {
    console.error('Payment error:', err);
    document.getElementById('card-errors').textContent = err.message || 'Payment processing failed';
    toast('Payment error: ' + err.message, 'error');
  } finally {
    processingDiv.style.display = 'none';
    document.getElementById('payment-submit-btn').disabled = false;
    document.getElementById('payment-cancel-btn').disabled = false;
  }
}

// Process manual payment (cash or bank transfer)
function processManualPayment(orderId, method, cardType) {
  const amount = parseFloat(document.getElementById('manual-amount').value);
  const paymentDate = document.getElementById('manual-date').value;
  const reference = document.getElementById('manual-reference').value.trim();

  if (!amount || amount <= 0) {
    toast('Enter a valid amount', 'error');
    return;
  }

  if (!paymentDate) {
    toast('Enter a payment date', 'error');
    return;
  }

  const o = orders.find(o => o.id === orderId);
  if (!o) return;

  // Record payment in local data
  const paymentId = 'PAY-' + Date.now();
  o.payments = o.payments || [];
  o.payments.push({
    id: paymentId,
    method: method,
    amount: amount,
    date: paymentDate,
    staff: cu.fn + ' ' + cu.ln,
    cardType: cardType,
    last4: reference,
    notes: reference ? 'Reference: ' + reference : '',
    voided: false
  });

  // Update payment status
  syncPayStatus(o);

  toast(`✅ ${method} payment of $${amount.toFixed(2)} recorded`, 'success');
  closeMo('payment');
  
  // Refresh displays
  setTimeout(() => {
    applyInvFilters();
    applyFilters();
    renderDash();
  }, 500);
}

// Call this after successful login
function setupStripeAfterLogin() {
  if (typeof Stripe !== 'undefined') {
    initializeStripe();
  } else {
    console.warn('Stripe.js not loaded');
  }
}