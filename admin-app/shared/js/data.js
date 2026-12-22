/* بيانات الإدارة من خادم PHP */
(function () {
  const TYPES={train:'قطار',bus:'حافلة',taxi:'سيارة أجرة جماعية'};
  let state={users:[],agencies:[],trips:[],bookings:[],routes:[],complaints:[],settings:{},log:[],admins:[]};
  let raw={}, queue=Promise.resolve();
  const cities=()=>typeof Data!=="undefined"?Data.CITIES:[];
  const city=id=>(cities().find(c=>c.id===id)||{}).name||id;
  const hh=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  function today(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Algiers',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).reduce((a,p)=>(a[p.type]=p.value,a),{});}
  function dateAt(n){const d=today(),x=new Date(d.year+'-'+d.month+'-'+d.day+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);}
  async function request(body){
    const r=await fetch('../../progiweb/api/management.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const d=await r.json();if(!r.ok){const e=new Error(d.message||'تعذر الاتصال بالخادم.');e.status=r.status;throw e;}return d;
  }
  function send(body){queue=queue.then(()=>request(body)).catch(e=>{console.error(e);if(window.UI)UI.toast(e.message,'warn');});return queue;}
  function apply(d){
    raw=d;const rec=d.records||{};
    state.users=(d.users||[]).map(u=>({id:String(u.customer_id),name:(u.first_name+' '+u.last_name).trim(),email:u.email,phone:u.phone||'',wilaya:'—',status:u.status==='suspended'?'banned':u.status,createdAt:u.created_at}));
    state.agencies=(d.agencies||[]).map(a=>({id:a.agency_id,name:a.name,email:a.email,type:a.transport_type,status:a.status,phone:a.phone||'',wilayas:[],registry:'—',createdAt:a.created_at,rejectReason:'',accountExists:Boolean(Number(a.account_exists)),accountActive:Boolean(Number(a.account_active))}));
    state.routes=Array.isArray(rec.routes)?rec.routes:[];state.trips=[];state.bookings=[];
    function route(from,to,type,price){let r=state.routes.find(x=>x.from===city(from)&&x.to===city(to));if(!r){r={id:'route-'+from+'-'+to,from:city(from),to:city(to),km:0,active:true,prices:{train:null,bus:null,taxi:null}};state.routes.push(r);}r.prices[type]=price;return r;}
    const blocks=d.blocks||[];
    (d.rules||[]).forEach(r=>{
      if(!r||!r.active)return;
      const rt=route(r.from,r.to,r.type,r.price);
      for(let i=0;i<14;i++){const date=dateAt(i),dow=new Date(date+'T12:00:00Z').getUTCDay();
        if(!(r.days||[]).includes(dow)||(r.validFrom&&date<r.validFrom)||(r.validUntil&&date>r.validUntil))continue;
        const id='rule-'+r.id,blocked=blocks.some(b=>b.trip_date===date&&b.trip_key===id);
        state.trips.push({id:id+'@'+date,ruleId:r.id,agencyId:r.agencyId,routeId:rt.id,type:r.type,date,time:hh(r.depart),seats:r.seats,sold:0,price:r.price,status:blocked?'cancelled':'scheduled',blocked,from:r.from,to:r.to});
      }
    });
    (d.bookings||[]).forEach(b=>{
      if(!b.trip)return;const t=b.trip,rt=route(t.from,t.to,t.type,t.price),a=state.agencies.find(x=>x.name===t.operator);
      const id=String(t.id).startsWith('rule-')?t.id+'@'+t.date:'x-'+t.id+'-'+t.date+'-'+t.from+t.to;
      let trip=state.trips.find(x=>x.id===id);
      if(!trip){trip={id,routeId:rt.id,agencyId:a?a.id:'',type:t.type,date:t.date,time:hh(t.depart),seats:t.total||0,sold:0,price:t.price,status:'scheduled',from:t.from,to:t.to};state.trips.push(trip);}
      const n=(b.seats||[]).length;if(b.status!=='cancelled')trip.sold+=n;
      state.bookings.push({ref:b.ref,userId:String(b.customerId||''),tripId:id,seats:n,amount:b.total||0,status:b.status,cancelReason:b.cancelReason||'',createdAt:b.createdAt||'',fromTraveler:true});
    });
    state.settings=rec.settings||{serviceFee:3,cancelPolicy:'flexible',cancelWindowHours:24,payments:{cib:true,edahabia:true,cash:true}};
    state['transport-admin-cities']=rec.cities||[];state.complaints=rec.complaints||[];state.log=rec.log||[];state.admins=[];
  }
  async function load(){try{apply(await request({action:'load'}));}catch(e){if(e.status===401)location.replace('../../progiweb/login/index.html');else{document.body.textContent='تعذر تحميل بيانات الإدارة. تحقق من تشغيل MySQL واستيراد ملفات SQL.';}throw e;}}
  function get(k){return state[k]||[];}
  function set(k,v){
    const old=get(k);state[k]=v;
    if(k==='transport-admin-cities')send({action:'save_record',key:'cities',value:v});
    if(['routes','settings','complaints','log'].includes(k))send({action:'save_record',key:k,value:v});
    if(k==='users')v.forEach(x=>{const y=old.find(z=>z.id===x.id);if(y&&y.status!==x.status)send({action:'user_status',id:x.id,status:x.status});});
    if(k==='agencies')v.forEach(x=>{const y=(raw.agencies||[]).find(z=>String(z.agency_id)===String(x.id));if(y&&y.status!==x.status){send({action:'agency_status',id:x.id,status:x.status});y.status=x.status;}});
  }
  function log(text){const l=get('log').slice();l.unshift({at:new Date().toISOString(),admin:'المدير',text});set('log',l.slice(0,100));}
  function cancelBooking(ref,reason){const b=get('bookings').find(x=>x.ref===ref);if(!b||b.status==='cancelled')return false;
    b.status='cancelled';b.cancelReason=reason;const t=get('trips').find(x=>x.id===b.tripId);if(t)t.sold=Math.max(0,t.sold-b.seats);
    send({action:'update_booking',ref,patch:{status:'cancelled',cancelReason:reason,cancelledBy:'admin',cancelledAt:new Date().toISOString()}});return true;}
  function setUserStatus(id,status){const users=get('users').map(x=>x.id===id?Object.assign({},x,{status}):x);set('users',users);}
  function blockTrip(t,reason){if(!t.ruleId)return;send({action:'block_trip',block:{agencyId:t.agencyId,date:t.date,from:t.from,to:t.to,id:'rule-'+t.ruleId,reason}});}
  window.DB={TYPES,load,init(){},reset(){return load();},get,set,log,cancelBooking,setUserStatus,blockTrip,
    sync:load,syncComplaints(){},userBookings:id=>get('bookings').filter(b=>b.userId===String(id)),
    agencyAccount:(id,email)=>request({action:'agency_account',id,email}),removeAgencyAccount:id=>request({action:'remove_agency_account',id})};
})();
