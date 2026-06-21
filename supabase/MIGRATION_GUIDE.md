/**
 * SUPABASE INTEGRATION GUIDE FOR AMS_Phase5A_v5.html
 * 
 * This document outlines the migration steps from in-memory arrays to Supabase.
 * Follow these steps to integrate Supabase without breaking existing functionality.
 */

// ═══════════════════════════════════════════════════════════════════════════
// STEP 1: ADD SUPABASE CDN AND INITIALIZATION (in HTML <head>)
// ═══════════════════════════════════════════════════════════════════════════
/*
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="supabase/config.js"></script>
<script src="supabase/client.js"></script>

// Then, add this initialization in a <script> tag before the main app loads:
<script>
  // Set your Supabase credentials here
  window.__SUPABASE_CONFIG__ = {
    url: 'https://your-project.supabase.co',
    anonKey: 'your-anon-key-here'
  };
  
  // Initialize Supabase when page loads
  window.addEventListener('load', async function() {
    const ready = await initializeSupabase();
    if (!ready) {
      console.error('Supabase initialization failed');
      // App will fallback to in-memory mode
    }
  });
</script>
*/

// ═══════════════════════════════════════════════════════════════════════════
// STEP 2: REPLACE LOGIN FUNCTION (doLogin)
// ═══════════════════════════════════════════════════════════════════════════
/*
OLD CODE (in-memory):
function doLogin(){
  const em=document.getElementById('lem').value.trim().toLowerCase();
  const pw=document.getElementById('lpw').value;
  const u=users.find(u=>u.em.toLowerCase()===em&&u.pw===pw&&u.status==='Active');
  if(!u){document.getElementById('lerr').style.display='block';return;}
  document.getElementById('lerr').style.display='none';
  cu=u;
  startApp();
}

NEW CODE (Supabase):
async function doLogin(){
  const em=document.getElementById('lem').value.trim().toLowerCase();
  const pw=document.getElementById('lpw').value;
  
  if (!supabase) {
    document.getElementById('lerr').textContent='Supabase not initialized';
    document.getElementById('lerr').style.display='block';
    return;
  }
  
  const result = await signInWithEmail(em, pw);
  if (result.error) {
    document.getElementById('lerr').style.display='block';
    return;
  }
  
  cu = result.data;
  document.getElementById('lerr').style.display='none';
  startApp();
}
*/

// ═══════════════════════════════════════════════════════════════════════════
// STEP 3: REPLACE LOGOUT FUNCTION (doLogout)
// ═══════════════════════════════════════════════════════════════════════════
/*
OLD CODE:
function doLogout(){
  cu=null;
  draft={active:false};
  editingOrderId=null;
  document.getElementById('app').style.display='none';
  document.getElementById('login-screen').style.display='flex';
  document.getElementById('lpw').value='';
}

NEW CODE:
async function doLogout(){
  if (supabase) {
    await signOut();
  }
  cu=null;
  draft={active:false};
  editingOrderId=null;
  document.getElementById('app').style.display='none';
  document.getElementById('login-screen').style.display='flex';
  document.getElementById('lpw').value='';
}
*/

// ═══════════════════════════════════════════════════════════════════════════
// STEP 4: REPLACE CUSTOMER FETCHING (getCustomers → renderCustomers)
// ═══════════════════════════════════════════════════════════════════════════
/*
OLD CODE:
function renderCustomers(){
  const q=(document.getElementById('cust-search').value||'').toLowerCase();
  let list=myCusts();  // Filters from in-memory array
  if(q)list=list.filter(c=>(c.fn+' '+c.ln).toLowerCase().includes(q)||normP(c.mob).includes(normP(q)));
  document.getElementById('cust-count').textContent=`Customers (${list.length})`;
  // ... render table
}

NEW CODE:
async function renderCustomers(){
  const q=(document.getElementById('cust-search').value||'').toLowerCase();
  
  let list = [];
  if (supabase) {
    const locId = cu.role === 'Admin' ? null : locs.find(l => l.nm === cu.loc)?.id;
    const result = await getCustomers(locId);
    if (!result.error) {
      list = result.data;
      // Map from DB schema to UI schema
      list = list.map(c => ({
        id: c.id,
        fn: c.first_name,
        ln: c.last_name,
        mob: c.phone_mobile,
        land: c.phone_landline,
        email: c.email,
        loc: c.locations?.name || cu.loc,
        type: c.type,
        commPref: c.comm_pref,
        status: c.status
      }));
    }
  } else {
    list = myCusts();  // Fallback to in-memory
  }
  
  if(q)list=list.filter(c=>(c.fn+' '+c.ln).toLowerCase().includes(q)||normP(c.mob).includes(normP(q)));
  document.getElementById('cust-count').textContent=`Customers (${list.length})`;
  // ... render table
}
*/

// ═══════════════════════════════════════════════════════════════════════════
// STEP 5: REPLACE ORDER FETCHING (applyFilters)
// ═══════════════════════════════════════════════════════════════════════════
/*
OLD CODE:
function applyFilters(){
  const q=(document.getElementById('f-search').value||'').toLowerCase();
  let list=myOrders();  // Filters from in-memory array
  // ... apply more filters
  renderOrderTable(list);
}

NEW CODE:
async function applyFilters(){
  const q=(document.getElementById('f-search').value||'').toLowerCase();
  
  let list = [];
  if (supabase) {
    const filters = {
      locationId: cu.role === 'Admin' ? null : locs.find(l => l.nm === cu.loc)?.id
    };
    const result = await getOrders(filters);
    if (!result.error) {
      list = result.data;
      // Map from DB schema to UI schema
      list = list.map(o => ({
        id: o.id,
        invNum: o.invoice_num,
        custId: o.customer_id,
        loc: o.locations?.name || 'Unknown',
        status: o.status,
        workStatus: o.work_status,
        due: o.due_date,
        priority: o.priority,
        notes: o.notes,
        deliveryMethod: o.delivery_method,
        garments: o.garments,
        created: o.created_date,
        createdBy: o.created_by_id,  // Will need user lookup
        collected: o.collected_date ? {date: o.collected_date, time: o.collected_time, by: o.collected_by_id} : null,
        commLog: [],
        cancelInfo: o.cancelled_reason ? {reason: o.cancelled_reason, notes: o.cancelled_notes, cancelledBy: o.cancelled_by_id, cancelledAt: o.cancelled_at} : null,
        discount: o.discount_type ? {type: o.discount_type, value: o.discount_value, reason: o.discount_reason, idType: o.discount_id_type, idNote: o.discount_id_note, appliedBy: o.applied_by_id, appliedAt: o.applied_at} : null,
        payments: o.payments || [],
        paymentStatus: o.payment_status,
        amountPaid: o.amount_paid
      }));
    }
  } else {
    list = myOrders();  // Fallback to in-memory
  }
  
  // ... apply filters as before
  renderOrderTable(list);
}
*/

// ═══════════════════════════════════════════════════════════════════════════
// STEP 6: REPLACE SAVE CUSTOMER (saveCustomer)
// ═══════════════════════════════════════════════════════════════════════════
/*
OLD CODE:
function saveCustomer(){
  // ... validation
  if(editCustId){
    const c=customers.find(c=>c.id===editCustId);
    if(c)Object.assign(c,{...updates});
  } else {
    customers.push({id:ncid++,...newCustomer});
  }
}

NEW CODE:
async function saveCustomer(){
  const fn=document.getElementById('c-fn').value.trim();
  const ln=document.getElementById('c-ln').value.trim();
  const mob=normP(document.getElementById('c-mob').value);
  const land=normP(document.getElementById('c-land').value);
  
  if(!fn||!ln){toast('Name required','error');return;}
  if(!mob&&!land){toast('Phone required','error');return;}
  
  const cp=selComm.length>0?selComm[0]:'None';
  
  if(editCustId){
    if (supabase) {
      const result = await updateCustomer(editCustId, {
        first_name: fn,
        last_name: ln,
        phone_mobile: mob,
        phone_landline: land,
        email: document.getElementById('c-email').value.trim(),
        type: document.getElementById('c-type').value,
        comm_pref: cp
      });
      if (result.error) {
        toast('Failed to update customer', 'error');
        return;
      }
    } else {
      const c=customers.find(c=>c.id===editCustId);
      if(c)Object.assign(c,{fn,ln,mob,land,email:document.getElementById('c-email').value.trim(),type:document.getElementById('c-type').value,commPref:cp});
    }
    closeMo('customer');
    renderCustomers();
    toast(fn+' updated','success');
  } else {
    if (supabase) {
      const locId = locs.find(l => l.nm === cu.loc)?.id;
      const result = await createCustomer(fn, ln, mob, document.getElementById('c-email').value.trim(), locId, document.getElementById('c-type').value, cp);
      if (result.error) {
        toast('Failed to create customer', 'error');
        return;
      }
    } else {
      customers.push({id:ncid++,fn,ln,mob,land,email:document.getElementById('c-email').value.trim(),loc:cu.loc,type:document.getElementById('c-type').value,commPref:cp,notes:document.getElementById('c-notes').value.trim(),status:'Active'});
    }
    closeMo('customer');
    renderCustomers();
    toast(fn+' '+ln+' added','success');
  }
}
*/

// ═══════════════════════════════════════════════════════════════════════════
// STEP 7: REPLACE SAVE ORDER (saveOrder)
// ═══════════════════════════════════════════════════════════════════════════
/*
OLD CODE:
function saveOrder(){
  // ... validation
  const newOrder={id:noid++,invNum,custId:selCustId,...orderData};
  orders.push(newOrder);
  // ... show success
}

NEW CODE:
async function saveOrder(){
  if(!selCustId){toast('Please select a customer','error');return;}
  if(selGarments.length===0){toast('Please add at least one garment','error');return;}
  
  const due=document.getElementById('ord-due').value;
  if(!due){toast('Please set a due date','error');return;}
  
  // Build garment array with proper schema mapping
  const garmentList = selGarments.map(g => {
    const det = gDets[g.key];
    return {
      type: det.type,
      gid: det.gid,
      desc: det.desc || '',
      alterations: det.alterations.map(a => ({
        name: a.name === 'Other' ? a.customName || 'Other' : a.name,
        extraCost: a.extraCost || 0,
        notes: a.notes || ''
      })),
      material: det.material || 0,
      addnotes: det.addnotes || ''
    };
  });
  
  if(editingOrderId){
    if (supabase) {
      // Update order in Supabase
      const result = await updateOrder(editingOrderId, {
        customer_id: selCustId,
        due_date: due,
        priority: document.getElementById('ord-priority').value,
        notes: document.getElementById('ord-notes').value,
        delivery_method: ordDM || 'None'
      });
      if (result.error) {
        toast('Failed to save order', 'error');
        return;
      }
      // TODO: Update garments
    } else {
      const o = orders.find(o => o.id === editingOrderId);
      if (!o) { toast('Order not found', 'error'); return; }
      o.custId = selCustId;
      o.due = due;
      o.priority = document.getElementById('ord-priority').value;
      o.notes = document.getElementById('ord-notes').value;
      o.deliveryMethod = ordDM || 'None';
      o.garments = garmentList;
    }
    // ... show success
  } else {
    if (supabase) {
      const branchName = orderBranchName || cu.loc;
      const branchLocCode = locCode(branchName);
      const t = today();
      const invNum = InvoiceRegistry.generate(branchLocCode, t);
      
      const locId = locs.find(l => l.nm === branchName)?.id;
      const result = await createOrder({
        invoice_num: invNum,
        customer_id: selCustId,
        location_id: locId,
        status: 'NEW',
        due_date: due,
        priority: document.getElementById('ord-priority').value,
        notes: document.getElementById('ord-notes').value,
        delivery_method: ordDM || 'None',
        created_date: t,
        created_by_id: cu.id
      });
      if (result.error) {
        toast('Failed to create order', 'error');
        return;
      }
      const orderId = result.data.id;
      // TODO: Create garments and alterations
    } else {
      // In-memory fallback
      const branchName = orderBranchName || cu.loc;
      const branchLocCode = locCode(branchName);
      const t = today();
      const invNum = InvoiceRegistry.generate(branchLocCode, t);
      const dm = ordDM || 'None';
      const commLog = [];
      if (dm !== 'None') commLog.push({method: dm, event: 'Invoice created & sent', time: nowStr(), by: cu.fn + ' ' + cu.ln});
      
      const newOrder = {id: noid++, invNum, custId: selCustId, loc: branchName, status: 'NEW', due, priority: document.getElementById('ord-priority').value, notes: document.getElementById('ord-notes').value, deliveryMethod: dm, garments: garmentList, created: t, createdBy: cu.fn + ' ' + cu.ln, collected: null, commLog, cancelInfo: null, discount: null, payments: [], paymentStatus: 'Unpaid', amountPaid: 0};
      orders.push(newOrder);
    }
    draft = {active: false};
    closeMo('order');
    toast('Order created', 'success');
    showPage('orders');
  }
}
*/

// ═══════════════════════════════════════════════════════════════════════════
// KEY MIGRATION PRINCIPLES
// ═══════════════════════════════════════════════════════════════════════════

/*
1. GRADUAL MIGRATION:
   - Keep in-memory arrays as fallback if Supabase is not available
   - Check `if (supabase)` before making DB calls
   - Wrap DB operations in try-catch blocks

2. ERROR HANDLING:
   - All database operations return {data, error} objects
   - Always check `if (result.error)` and show user-friendly error messages
   - Use the toast() function for error notifications

3. SCHEMA MAPPING:
   - Database uses snake_case (customer_id, first_name, etc.)
   - UI code uses camelCase (custId, fn, etc.)
   - Map between the two in data fetch/save functions

4. ASYNC/AWAIT:
   - Database functions are async and return Promises
   - Update function signatures: `function renderCustomers()` → `async function renderCustomers()`
   - Use `await` when calling database functions

5. RELATIONSHIPS:
   - Use Supabase joins to fetch related data (customers with locations)
   - Map nested objects when converting from DB to UI schema

6. TESTING:
   - Test with Supabase backend first
   - If any DB operation fails, the UI should gracefully fallback to in-memory data
   - Test login with Supabase Auth

7. ENVIRONMENT VARIABLES:
   - Never hardcode SUPABASE_URL and SUPABASE_ANON_KEY
   - Load from window.__SUPABASE_CONFIG__ or environment variables
   - Keep secrets out of version control

*/

// ═══════════════════════════════════════════════════════════════════════════
// ADDITIONAL RESOURCES
// ═══════════════════════════════════════════════════════════════════════════

/*
1. Set up Supabase Project:
   - Go to https://supabase.com
   - Create new project
   - Copy API URL and ANON KEY
   - Run schema.sql in the SQL editor to create tables

2. Enable Authentication:
   - Go to Authentication > Providers
   - Enable Email/Password provider
   - Configure redirect URLs

3. Set Up Row Level Security (RLS):
   - Enable RLS on all tables
   - Create policies so users can only see their branch's data
   - Admin users can see all data

4. Example RLS Policy for Customers:
   CREATE POLICY "Users can view their branch customers"
   ON customers FOR SELECT
   USING (
     location_id IN (
       SELECT location_id FROM users WHERE auth.uid() = id
     )
     OR EXISTS (SELECT 1 FROM users WHERE auth.uid() = id AND role = 'Admin')
   );

5. Database Connection:
   - Keep connection open for the session
   - Use auth token for authorization
   - All queries automatically filtered by RLS

*/
