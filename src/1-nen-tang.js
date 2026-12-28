(function(){
'use strict';
/* ====== Tiện ích ====== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const nf=new Intl.NumberFormat('vi-VN');
const vnd=n=>nf.format(Math.round(n))+' đ';
const fmtTime=t=>{const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())};
const fmtDay=t=>{const d=new Date(t);return pad(d.getDate())+'/'+pad(d.getMonth()+1)};
const fmtDT=t=>fmtTime(t)+' · '+fmtDay(t);
const dayKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const fmtDur=m=>{m=Math.max(0,Math.round(m));const d=Math.floor(m/1440),h=Math.floor(m%1440/60),mm=m%60;return d?d+' ngày '+h+' giờ':h?h+' giờ '+mm+' phút':mm+' phút'};
const num=v=>{const s=String(v).replace(/[\s.,đ]/g,'');return /^\d+$/.test(s)?parseInt(s,10):NaN};
const mins=(a,b)=>Math.max(0,Math.ceil((b-a)/60000));
const clone=o=>JSON.parse(JSON.stringify(o));

/* ====== Cấu hình mẫu (giá trị mẫu, cần xác nhận) ====== */
const DEF_RATES={car:{hour:15000,cap:120000,lost:100000},moto:{hour:3000,cap:20000,lost:50000},grace:10,night:{on:false,car:20000,moto:5000},pass:{car:1200000,moto:120000}};
const DEF_ZONES=[{id:'A',name:'Khu A · Ô tô',type:'car',cap:24,cols:8,open:true,broken:[]},{id:'B',name:'Khu B · Xe máy',type:'moto',cap:40,cols:10,open:true,broken:[]}];
const CFG={
  zones:clone(DEF_ZONES),
  rates:clone(DEF_RATES),warnFree:3,longMin:1440
};
const TYPE={car:'Ô tô',moto:'Xe máy'};
const zoneOf=t=>CFG.zones.find(z=>z.type===t&&z.open)||CFG.zones.find(z=>z.type===t);
const zonesOf=t=>CFG.zones.filter(z=>z.type===t&&z.open);
const zcap=z=>z.open?z.cap-z.broken.length:0;
const ROLES={gate:{name:'Nhân viên cổng',user:'NV Cổng 01'},sup:{name:'Giám sát ca',user:'GS Ca sáng'},mgr:{name:'Quản lý bãi',user:'QL Bãi'}};
const PERMS=[
 ['dash.view','Xem tổng quan','Xem','FR-08'],
 ['list.view','Xem danh sách xe trong bãi','Xem','FR-08'],
 ['in.create','Ghi nhận xe vào','Cổng','FR-01…03'],
 ['out.collect','Thu phí, cho xe ra, xử lý mất vé','Cổng','FR-04, FR-05, FR-07'],
 ['out.waive','Miễn phí','Cổng','FR-06'],
 ['session.edit','Sửa biển số','Cổng','FR-09'],
 ['session.cancel','Hủy lượt vào','Cổng','FR-09'],
 ['out.void','Hủy biên lai đã thu và hoàn tiền','Cổng','FR-26'],
 ['pass.view','Xem vé tháng và cư dân','Vé tháng','FR-21'],
 ['pass.manage','Bán, gia hạn, hủy vé tháng','Vé tháng','FR-22, FR-23'],
 ['shift.view','Xem ca trực và lịch sử ca','Ca và báo cáo','FR-10'],
 ['shift.manage','Mở, đóng ca, đối soát','Ca và báo cáo','FR-10, FR-11'],
 ['report.view','Xem báo cáo','Ca và báo cáo','FR-12'],
 ['rates.view','Xem bảng giá','Quản trị','FR-13'],
 ['rates.edit','Sửa bảng giá','Quản trị','FR-13'],
 ['audit.view','Xem nhật ký thao tác','Quản trị','FR-15'],
 ['zones.view','Xem khu bãi và chỗ đỗ','Quản trị','FR-24'],
 ['zones.manage','Quản lý khu bãi và chỗ đỗ','Quản trị','FR-24, FR-25'],
 ['ai.use','Dùng Trợ lý AI (mô phỏng)','Quản trị','FR-16…18'],
 ['users.view','Xem người dùng và phân quyền','Quản trị','FR-14'],
 ['users.manage','Quản lý người dùng và phân quyền','Quản trị','FR-14, FR-19']
];
const DEF_MATRIX={
 gate:['dash.view','list.view','in.create','out.collect','shift.view'],
 sup:['dash.view','list.view','in.create','out.collect','out.waive','session.edit','session.cancel','shift.view','shift.manage','rates.view','audit.view','ai.use','users.view','out.void','pass.view','pass.manage','zones.view'],
 mgr:PERMS.map(p=>p[0])
};
const DEP={'rates.edit':'rates.view','shift.manage':'shift.view','users.manage':'users.view','out.waive':'out.collect','session.edit':'list.view','session.cancel':'list.view','out.void':'list.view','pass.manage':'pass.view','zones.manage':'zones.view'};
const ROLE_KEYS=['gate','sup','mgr'];
const ACC={
 dash:c=>c('dash.view')?'view':'none',
 in:c=>c('in.create')?'full':'none',
 out:c=>c('out.collect')?'full':'none',
 list:c=>c('list.view')?(c('session.edit')||c('session.cancel')?'full':'view'):'none',
 shift:c=>c('shift.view')?(c('shift.manage')?'full':'view'):'none',
 report:c=>c('report.view')?'full':'none',
 rates:c=>c('rates.view')?(c('rates.edit')?'full':'view'):'none',
 audit:c=>c('audit.view')?'view':'none',
 pass:c=>c('pass.view')?(c('pass.manage')?'full':'view'):'none',
 zones:c=>c('zones.view')?(c('zones.manage')?'full':'view'):'none',
 ai:c=>c('ai.use')?'full':'none',
 users:c=>c('users.view')?(c('users.manage')?'full':'view'):'none',
 };
const SCREENS=[
 {id:'dash',ui:'UI-01',label:'Tổng quan',step:'PKG.04',uc:'UC-03',fr:'FR-08'},
 {id:'in',ui:'UI-02',label:'Xe vào',step:'PKG.01',uc:'UC-01',fr:'FR-01…03'},
 {id:'out',ui:'UI-03',label:'Xe ra và thu phí',step:'PKG.02',uc:'UC-02',fr:'FR-04…07'},
 {id:'list',ui:'UI-04',label:'Xe trong bãi',step:'PKG.03',uc:'UC-03, UC-04',fr:'FR-08, FR-09'},
 {id:'pass',ui:'UI-13',label:'Vé tháng và cư dân',step:'PKG.08',uc:'UC-12',fr:'FR-21…23'},
 {id:'shift',ui:'UI-05',label:'Ca trực và đối soát',step:'PKG.04',uc:'UC-05',fr:'FR-10, FR-11'},
 {id:'report',ui:'UI-06',label:'Báo cáo',step:'PKG.05',uc:'UC-06',fr:'FR-12'},
 {id:'rates',ui:'UI-07',label:'Bảng giá',step:'PKG.06',uc:'UC-07',fr:'FR-13'},
 {id:'zones',ui:'UI-14',label:'Khu bãi và chỗ đỗ',step:'PKG.06',uc:'UC-13',fr:'FR-24…25'},
 {id:'audit',ui:'UI-08',label:'Nhật ký thao tác',step:'PKG.06',uc:'UC-08',fr:'FR-15'},
 {id:'ai',ui:'UI-10',label:'Trợ lý AI',step:'PKG.07',uc:'UC-09',fr:'FR-16…18'},
 {id:'users',ui:'UI-11',label:'Người dùng và phân quyền',step:'PKG.06',uc:'UC-10',fr:'FR-14, FR-19'}
];
const ACT={CHECK_IN:'Ghi nhận xe vào',CHECK_OUT:'Thu phí, cho xe ra',WAIVE:'Miễn phí',CANCEL:'Hủy lượt vào',EDIT_PLATE:'Sửa biển số',SHIFT_OPEN:'Mở ca',SHIFT_CLOSE:'Đóng ca',RATE_UPDATE:'Cập nhật bảng giá',USER_ADD:'Thêm người dùng',USER_ROLE:'Đổi vai trò',USER_LOCK:'Khóa tài khoản',USER_UNLOCK:'Mở khóa tài khoản',PERM_UPDATE:'Cập nhật ma trận quyền',LOGIN:'Đăng nhập',EXPORT:'Xuất dữ liệu',PASS_ADD:'Bán vé tháng',PASS_RENEW:'Gia hạn vé tháng',PASS_CANCEL:'Hủy vé tháng',VOID:'Hủy biên lai, hoàn tiền',VOUCHER_ADD:'Thêm mã giảm giá',VOUCHER_TOGGLE:'Bật/tắt mã giảm giá',ZONE_ADD:'Thêm khu',ZONE_UPDATE:'Sửa khu',SLOT_UPDATE:'Đánh dấu chỗ hỏng',SETTINGS_UPDATE:'Đổi ngưỡng cảnh báo',ROLE_ADD:'Thêm vai trò',ROLE_DEL:'Xóa vai trò',PW_REQ:'Yêu cầu đặt lại mật khẩu',LOGOUT:'Đăng xuất',PW_CHANGE:'Đổi mật khẩu',USER_PW:'Đặt lại mật khẩu'};
const METHOD={cash:'Tiền mặt',transfer:'Chuyển khoản',waived:'Miễn phí',none:'Không thu (trong thời gian miễn phí)',pass:'Vé tháng (không thu phí đỗ)'};

function syncRoles(){Object.keys(ROLES).forEach(k=>{if(ROLES[k].custom)delete ROLES[k]});ROLE_KEYS.splice(3);(S.customRoles||[]).forEach(r=>{ROLES[r.key]={name:r.name,user:r.name,custom:true};ROLE_KEYS.push(r.key)})}

async function H(un,pw){const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('bdx|'+un+'|'+pw));return Array.from(new Uint8Array(d)).map(x=>x.toString(16).padStart(2,'0')).join('')}

/* ====== Biển số, tính phí ====== */
const normPlate=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const PLATE_RE=/^\d{2}[A-Z]{1,2}\d?\d{4,5}$/;
function fmtPlate(p){let m=p.match(/^(\d{2}[A-Z]{1,2}\d?)(\d{3})(\d{2})$/);if(m)return m[1]+'-'+m[2]+'.'+m[3];m=p.match(/^(\d{2}[A-Z]{1,2}\d?)(\d{4})$/);return m?m[1]+'-'+m[2]:p}
const plateH=(p,big)=>'<span class="plate'+(big?' big':'')+'">'+esc(fmtPlate(p))+'</span>';
const sod=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()},eod=t=>{const d=new Date(t);d.setHours(23,59,59,999);return d.getTime()};
function nightCount(a,b){let n=0;const d=new Date(a);d.setHours(0,0,0,0);d.setDate(d.getDate()-1);
  for(let i=0;i<400&&d.getTime()<b;i++){const st=new Date(d);st.setHours(22,0,0,0);const en=new Date(d);en.setDate(en.getDate()+1);en.setHours(6,0,0,0);if(a<en.getTime()&&b>st.getTime())n++;d.setDate(d.getDate()+1)}return n}
function calcFee(type,inAt,outAt){
  const r=CFG.rates[type],mins=Math.max(0,Math.ceil((outAt-inAt)/60000));
  if(mins<=CFG.rates.grace)return{fee:0,mins,detail:'Trong '+CFG.rates.grace+' phút miễn phí',night:0};
  const days=Math.floor(mins/1440),rem=mins-days*1440,hrs=Math.ceil(rem/60),part=Math.min(hrs*r.hour,r.cap),p=[];
  if(days)p.push(days+' ngày × '+vnd(r.cap));
  if(hrs)p.push(hrs+' giờ × '+vnd(r.hour)+(hrs*r.hour>r.cap?' (chạm trần '+vnd(r.cap)+'/ngày)':''));
  const nt=CFG.rates.night,N=nt&&nt.on?nightCount(inAt,outAt):0,nfee=N*(nt?nt[type]||0:0);
  if(N&&nfee)p.push(N+' đêm × '+vnd(nt[type])+' (phụ thu 22:00–06:00)');
  return{fee:days*r.cap+part+nfee,mins,detail:p.join(' + '),night:nfee};
}

/* ====== Trạng thái và dữ liệu mẫu ====== */
let S,usedPlates;
const now=()=>Date.now()+S.offset;
const curUser=()=>S.users.find(u=>u.id===S.userId);
const canIn=(m,role,p)=>(m[role]||[]).includes(p);
const can=p=>{const u=curUser();return !!u&&u.active&&canIn(S.matrix,u.role,p)};
const permFor=(role,sc,m)=>ACC[sc.id](p=>canIn(m||S.matrix,role,p));
const permOf=sc=>{const u=curUser();if(!u||!u.active)return 'none';return ACC[sc.id](can)};
const activeAdmins=ex=>S.users.filter(u=>u.active&&u.id!==ex&&canIn(S.matrix,u.role,'users.manage')).length;
function togglePerm(arr,p,on){const set=new Set(arr);if(on){set.add(p);let d=DEP[p];while(d){set.add(d);d=DEP[d]}}else{set.delete(p);let ch=true;while(ch){ch=false;for(const k in DEP){if(set.has(k)&&!set.has(DEP[k])){set.delete(k);ch=true}}}}return PERMS.map(x=>x[0]).filter(k=>set.has(k))}
const curShift=()=>S.shifts.find(s=>s.status==='open')||null;
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function genPlate(rnd,type){
  const prov=['29','30','51','59','43','92','15','88','36','50'],L='ABCDEFGHKLMNPSTUVXYZ';let p;
  do{p=prov[Math.floor(rnd()*prov.length)]+L[Math.floor(rnd()*L.length)]+(type==='moto'?String(1+Math.floor(rnd()*9)):'')+String(Math.floor(rnd()*100000)).padStart(5,'0')}while(usedPlates.has(p));
  usedPlates.add(p);return p;
}
function shiftTotals(sh){
  const out=S.sessions.filter(s=>s.status==='out'&&s.shiftOut===sh.id),sum=(arr,f)=>arr.reduce((a,s)=>a+f(s),0);
  const refs=S.sessions.filter(s=>s.voided&&s.voided.shift===sh.id),pays=[].concat(...S.passes.map(p=>p.pays.filter(y=>y.shift===sh.id)));
  const pc=sum(pays.filter(y=>y.method==='cash'),y=>y.price),pt=sum(pays.filter(y=>y.method==='transfer'),y=>y.price);
  const rc=sum(refs.filter(s=>s.method==='cash'),s=>s.paid),rt=sum(refs.filter(s=>s.method==='transfer'),s=>s.paid);
  const pk=sum(out.filter(s=>s.method==='cash'),s=>s.paid),pkt=sum(out.filter(s=>s.method==='transfer'),s=>s.paid);
  const cash=pk-rc+pc,tr=pkt-rt+pt;
  return{ins:S.sessions.filter(s=>s.shiftIn===sh.id&&s.status!=='cancelled').length,outs:out.length,cash,transfer:tr,waived:sum(out,s=>s.waived),lost:out.filter(s=>s.lost).length,expected:sh.float+cash,
    passCash:pc,passTr:pt,refundCash:rc,refundTr:rt,passN:pays.length,refN:refs.length};
}
function seed(){
  CFG.rates=clone(DEF_RATES);CFG.zones=clone(DEF_ZONES);CFG.warnFree=3;
  const keep=S||{};
  S={role:null,customRoles:[],roleSeq:1,fails:{},pwReqs:[],reqSeq:1,idleShort:false,idleMsg:false,view:keep.view||'dash',offset:0,netFail:false,sessions:[],shifts:[],audit:[],feedback:[],seq:1,fbSeq:1};
  usedPlates=new Set();
  const rnd=mulberry32(20261218),t0=Date.now();
  S.matrix=clone(DEF_MATRIX);S.uSeq=8;
  const PH={"nvcong01": "3b03882e982035450b4c017d0fdaefe9c3658e7cd1c0e167c35321a8231c438b", "nvcong02": "b923830b3e4d1c46717d155bdd368378e20af1121f5dd4bc8fe2b85ef05b4a25", "nvcong03": "b0110c65a2fafc1c93506151f00a8e353e819fc47bbde637293b668287051fff", "gscasang": "5b9c85da74b522cf5020e8501dd3562fde2e68720be1f4472aeb385e0d75e706", "gscatoi": "7bf6cdef564347d8c8cf429bf887f48be096f0de519439f3dcf642cf798230b7", "qlbai": "675ce5febce19d5eecb43af98fdf47c397c5f675cbf126283f73ed335c59f981", "admin": "850b3c3d3e7caca0d1f7c06a2f79bf483fba31092bd79e7bf11e45018d289087"};
  const U=(id,name,un,role,active,d)=>({id,name,username:un,ph:PH[un],role,active,t:t0-d*864e5});
  S.users=[U('U1','NV Cổng 01','nvcong01','gate',true,30),U('U2','NV Cổng 02','nvcong02','gate',true,30),U('U3','NV Cổng 03','nvcong03','gate',false,9),U('U4','GS Ca sáng','gscasang','sup',true,30),U('U5','GS Ca tối','gscatoi','sup',true,30),U('U6','QL Bãi','qlbai','mgr',true,30),U('U7','Quản trị hệ thống','admin','mgr',true,30)];
  S.userId=null;syncRoles();
  const mk=o=>{const n=S.seq++;return Object.assign({id:'S'+n,ticket:'V'+String(1000+n).padStart(6,'0'),status:'in',outAt:null,fee:0,lostFee:0,paid:0,method:null,waived:0,waiveReason:'',lost:false,note:'',cancelReason:'',received:0,inBy:'',outBy:'',pass:null,voucher:'',discount:0,voided:null,invoice:null,night:0},o)};
  const today=new Date(t0);today.setHours(0,0,0,0);
  const sId=t=>'CA-'+dayKey(t)+'-1';
  for(let d=6;d>=0;d--){
    const ds=new Date(today);ds.setDate(ds.getDate()-d);
    const n=d===0?9:26+Math.floor(rnd()*16);
    for(let i=0;i<n;i++){
      const type=rnd()<0.38?'car':'moto',z=zoneOf(type);
      let dur=20+Math.floor(rnd()*(rnd()<0.1?1600:420)),inAt,outAt;
      if(d===0){outAt=t0-(4+Math.floor(rnd()*225))*60000;dur=Math.min(dur,480);inAt=outAt-dur*60000}
      else{inAt=ds.getTime()+(6*60+Math.floor(rnd()*13*60))*60000;outAt=inAt+dur*60000}
      if(outAt>t0-120000)continue;
      const s=mk({plate:genPlate(rnd,type),type,zone:z.id,slot:z.id+'-'+pad(1+Math.floor(rnd()*z.cap)),inAt,outAt,status:'out',shiftIn:sId(inAt),shiftOut:sId(outAt)});
      const r=rnd();
      s.fee=calcFee(type,inAt,outAt).fee;
      if(r<0.03){s.lost=true;s.lostFee=CFG.rates[type].lost;s.note='Khách mất vé (dữ liệu mẫu)'}
      const payable=s.fee+s.lostFee;
      if(r>=0.03&&r<0.06&&payable>0){s.waived=payable;s.waiveReason='Xe nội bộ được duyệt (dữ liệu mẫu)';s.method='waived'}
      else if(payable===0)s.method='none';
      else{s.paid=payable;s.method=rnd()<0.6?'cash':'transfer'}
      S.sessions.push(s);
    }
  }
  const free={};CFG.zones.forEach(z=>free[z.id]=Array.from({length:z.cap},(_,i)=>i+1).sort(()=>rnd()-.5));
  const addIn=(type,age)=>{const z=zoneOf(type),k=free[z.id].pop(),t=t0-age*60000;S.sessions.push(mk({plate:genPlate(rnd,type),type,zone:z.id,slot:z.id+'-'+pad(k),inAt:t,shiftIn:sId(t)}))};
  for(let i=0;i<14;i++)addIn('car',15+Math.floor(rnd()*600));
  addIn('car',27*60+14);addIn('car',50*60+5);
  for(let i=0;i<26;i++)addIn('moto',10+Math.floor(rnd()*700));
  addIn('moto',31*60);
  for(let d=6;d>=1;d--){
    const ds=new Date(today);ds.setDate(ds.getDate()-d);const id=sId(ds);
    const cash=S.sessions.filter(s=>s.shiftOut===id&&s.method==='cash').reduce((a,s)=>a+s.paid,0),exp=500000+cash,diff=d===3?-5000:0;
    S.shifts.push({id,user:'NV Cổng 0'+(1+d%2),openAt:ds.getTime()+6*3600e3,closeAt:ds.getTime()+22*3600e3,float:500000,expected:exp,counted:exp+diff,diff,note:diff?'Thiếu tiền lẻ, đã báo giám sát (dữ liệu mẫu)':'',status:'closed'});
  }
  S.shifts.push({id:sId(t0),user:'NV Cổng 01',openAt:t0-240*60000,closeAt:null,float:500000,status:'open'});
  const mkPass=(id,type,holder,fromD,toD)=>({id,plate:genPlate(rnd,type),type,holder,from:sod(t0+fromD*864e5),to:eod(t0+toD*864e5),status:'active',t:t0+fromD*864e5,pays:[{t:t0+fromD*864e5,price:CFG.rates.pass[type],method:'transfer',shift:null,by:'QL Bãi',months:1}]});
  S.passes=[mkPass('P1','car','Cư dân căn 1203',-20,10),mkPass('P2','moto','Cư dân căn 0804',-27,3),mkPass('P3','car','Khách thuê cố định (mẫu)',-35,-5),mkPass('P4','moto','Cư dân căn 1501',-10,20)];
  S.passSeq=5;
  const c1=S.sessions.find(x=>x.status==='in'&&x.type==='car');if(c1){c1.plate=S.passes[0].plate;c1.pass='P1'}
  S.vouchers=[{code:'GIAM10',kind:'percent',value:10,until:eod(t0+30*864e5),limit:100,used:12,active:true},{code:'HOTRO20K',kind:'fixed',value:20000,until:eod(t0+14*864e5),limit:50,used:3,active:true},{code:'MIEN1H',kind:'hours',value:1,until:eod(t0+7*864e5),limit:20,used:20,active:true},{code:'HETHAN50',kind:'percent',value:50,until:eod(t0-2*864e5),limit:10,used:1,active:true}];
  S.sessions.forEach(x=>{const a=S.shifts.find(y=>y.id===x.shiftIn),b=S.shifts.find(y=>y.id===x.shiftOut);x.inBy=a?a.user:'NV Cổng 01';if(x.status==='out')x.outBy=b?b.user:'NV Cổng 01'});
  const A=(t,role,act,obj,detail)=>S.audit.push({t,role,user:ROLES[role].user,act,obj,detail});
  A(t0-240*60000,'sup','SHIFT_OPEN',sId(t0),'Tiền đầu ca '+vnd(500000));
  S.sessions.forEach(s=>{
    if(s.status==='in'&&dayKey(s.inAt)===dayKey(t0))A(s.inAt,'gate','CHECK_IN',s.ticket,fmtPlate(s.plate)+' · '+s.slot);
    if(s.status==='out'&&s.shiftOut===sId(t0))A(s.outAt,s.waived?'sup':'gate',s.waived?'WAIVE':'CHECK_OUT',s.ticket,fmtPlate(s.plate)+' · '+(s.waived?'miễn '+vnd(s.waived)+' · '+s.waiveReason:vnd(s.paid)+' · '+METHOD[s.method]));
  });
}
function audit(act,obj,detail){S.audit.push({t:now(),role:S.role,user:(curUser()||{name:'—'}).name,act,obj,detail})}

/* ====== Thành phần dùng chung ====== */
function toast(msg,kind){const box=$('#toasts');while(box.children.length>=2)box.firstChild.remove();const el=document.createElement('div');el.className='toast '+(kind||'');el.textContent=msg;$('#toasts').append(el);setTimeout(()=>el.remove(),3200)}
let lastFocus=null;
function closeModal(){$('#modal-root').innerHTML='';if(lastFocus&&document.contains(lastFocus))lastFocus.focus();lastFocus=null}
function modal(o){
  if(!$('#modal-root').firstChild)lastFocus=document.activeElement;
  const root=$('#modal-root');
  root.innerHTML='<div class="scrim" data-scrim><div class="modal'+(o.wide?' wide':'')+'" role="dialog" aria-modal="true" aria-labelledby="mTitle"><div class="m-head"><h2 id="mTitle">'+esc(o.title)+'</h2><button class="x" type="button" data-close aria-label="Đóng">×</button></div><div class="m-body">'+o.body+'</div><div class="m-foot"></div></div></div>';
  const foot=$('.m-foot',root);
  (o.actions||[{label:'Đóng'}]).forEach(a=>{const b=document.createElement('button');b.type='button';b.className='btn '+(a.kind||'');b.textContent=a.label;if(a.id)b.id=a.id;b.onclick=()=>a.onClick?a.onClick(b):closeModal();foot.append(b)});
  root.onclick=e=>{if(e.target.matches('[data-close]')||e.target.matches('[data-scrim]'))closeModal()};
  const f=$('input,select,textarea',root);if(f)f.focus();else $('.btn',foot)?.focus();
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#modal-root').firstChild)closeModal()});
function simulate(fn,ms){return new Promise((res,rej)=>setTimeout(()=>{if(S.netFail)rej(new Error('NET'));else{try{res(fn())}catch(e){rej(e)}}},ms||650))}
const NETMSG='Không lưu được vì mất kết nối máy chủ (mô phỏng). Dữ liệu chưa được ghi. Kiểm tra kết nối rồi bấm Thử lại.';
async function busy(btn,fn){btn.disabled=true;btn.classList.add('busy');try{return await fn()}finally{if(document.contains(btn)){btn.disabled=false;btn.classList.remove('busy')}}}
function setErr(id,msg){const el=document.getElementById(id);if(!el)return;el.setAttribute('aria-invalid',msg?'true':'false');const e=document.getElementById(id+'Err');if(e)e.textContent=msg||''}
const errH=id=>'<div class="err" id="'+id+'Err" role="alert"></div>';
function banner(kind,html,id){return '<div class="banner '+kind+'"'+(id?' id="'+id+'"':'')+' role="'+(kind==='bad'?'alert':'status')+'"><div>'+html+'</div></div>'}
function empty(title,text,btn){return '<div class="empty"><b>'+esc(title)+'</b>'+text+(btn||'')+'</div>'}
const ic={lock:'<svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 1a3.5 3.5 0 0 0-3.5 3.5V6H4a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-.5V4.5A3.5 3.5 0 0 0 8 1Zm-2 5V4.5a2 2 0 1 1 4 0V6H6Z"/></svg>'};
const IP={"dash": "M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z", "in": "M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5M3 12h11M10 8l4 4-4 4", "out": "M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M10 12h11M17 8l4 4-4 4", "list": "M3 16v-4l2-5a2 2 0 0 1 2-1h10a2 2 0 0 1 2 1l2 5v4zM3 12h18M5 16v2.5M19 16v2.5", "pass": "M3 6h18v12H3zM3 10h18M7 14.5h4", "shift": "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5V12l3 2", "report": "M4 20h16M7 20v-7M12 20V5M17 20v-10", "rates": "M12.5 3H20a1 1 0 0 1 1 1v7.500L12 20.500 3.500 12zM16.500 7.500h.01", "zones": "M4 3v18M12 3v18M20 3v18M4 12h16", "audit": "M6 3h12v18H6zM9 8h6M9 12h6M9 16h3", "ai": "M4 5h16v11H10l-5 4v-4H4zM9 10.500h.01M15 10.500h.01", "users": "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20a6.500 6.500 0 0 1 13 0M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500a6.500 6.500 0 0 1 3.500 5.500", "key": "M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM11 12l9-9M17 6l3 3", "exit": "M10 4H5v16h5M10 12h11M17 8l4 4-4 4"};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+IP[k]+'"/></svg>';
/* Xe nhìn từ trên xuống, đầu xe hướng xuống dưới */
const PAINT=['#f4f6f8','#c5cbd3','#e5484d','#3e8bff','#f4f6f8','#8d97a5','#ffc53d','#dfe3e8'];
const paintOf=k=>{let h=7;for(const c of String(k))h=(h*31+c.charCodeAt(0))>>>0;return PAINT[h%PAINT.length]};
const carG=c=>'<rect x="2" y="14" width="3" height="10" rx="1.500" fill="#14161a"/><rect x="35" y="14" width="3" height="10" rx="1.500" fill="#14161a"/><rect x="2" y="50" width="3" height="10" rx="1.500" fill="#14161a"/><rect x="35" y="50" width="3" height="10" rx="1.500" fill="#14161a"/><path d="M11 2h18q6 1 7 9v52q-1 8-8 9H12q-7-1-8-9V11q1-8 7-9z" fill="'+c+'"/><path d="M28 2h1q6 1 7 9v52q-1 8-8 9h-2q5-3 5-10V12q0-7-3-10z" fill="#000" opacity=".16"/><path d="M8 47h24l-3 10q-9 3-18 0z" fill="#1d232c"/><path d="M9 12q11-3 22 0l1 7H8z" fill="#1d232c"/><path d="M7 22h2v22H7zM31 22h2v22h-2z" fill="#1d232c"/><path d="M7 67h7v3h-5zM26 67h7l-2 3h-5z" fill="#fff6c9"/><path d="M7 4h6v2H6zM27 4h6l1 2h-7z" fill="#ff5a4f"/>';
const motoG=c=>'<rect x="17" y="3" width="6" height="16" rx="3" fill="#14161a"/><rect x="17" y="54" width="6" height="17" rx="3" fill="#14161a"/><path d="M15 12h10l3 14-2 24-6 12-6-12-2-24z" fill="'+c+'"/><path d="M15 14h10l1 22q-6 3-12 0z" fill="#1d232c"/><path d="M6 50q14-5 28 0" fill="none" stroke="#c9ced6" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="60" r="3" fill="#fff6c9"/>';
const vehSvg=(type,key)=>'<svg class="veh" viewBox="0 0 40 74" aria-hidden="true">'+(type==='moto'?motoG:carG)(paintOf(key))+'</svg>';
const ARW='<svg viewBox="0 0 44 14" aria-hidden="true"><path fill="currentColor" d="M0 5.500h28V1l16 6-16 6V8.500H0z"/></svg>';
/* Xếp ô theo hàng, chèn lối xe chạy giữa hai dãy quay đầu vào nhau */
function lotHTML(z,cells,id){let h='';const rows=Math.ceil(cells.length/z.cols);for(let r=0;r<rows;r++){h+=cells.slice(r*z.cols,(r+1)*z.cols).map(c=>r%2?c.replace('class="slot','class="slot up'):c).join('');if(r%2===0)h+='<div class="aisle" aria-hidden="true">'+ARW+'</div>'}return '<div class="lot"><div class="slots"'+(id?' id="'+id+'"':'')+' style="--cols:'+z.cols+'">'+h+'</div></div>'}
function loginArt(){let g='',k=0;const row=(y,up,skip)=>{for(let i=0;i<13;i++){const x=i*62;g+='<path d="M'+x+' '+y+'v104" stroke="#fff" stroke-width="3"/>';if(i===skip){g+='<rect x="'+(x+3)+'" y="'+y+'" width="56" height="104" fill="#ff6b2c"/><text x="'+(x+31)+'" y="'+(y+70)+'" text-anchor="middle" font-family="Be Vietnam Pro,sans-serif" font-weight="800" font-size="50" fill="#fff">P</text>'}else if((i*7+y)%5!==1){g+='<g transform="translate('+(x+7)+','+(y+8)+') scale(1.2)'+(up?' rotate(180 20 37)':'')+'"><path d="M8 6h30q4 2 4 10v52q-2 8-8 8H12z" fill="#000" opacity=".22"/>'+carG(PAINT[(k++*5+i)%8])+'</g>'}else g+='<circle cx="'+(x+31)+'" cy="'+(y+52)+'" r="7" fill="#5df0a0"/>'}};
  const line=(y,b)=>{g+='<path d="M0 '+(b?y+104:y)+'h806" stroke="#fff" stroke-width="5"/>'};
  row(-60,false,-1);row(170,true,6);line(170,1);row(280,false,-1);row(510,true,-1);line(510,1);row(620,false,-1);
  [112,452].forEach(y=>{g+='<path d="M0 '+(y-2)+'h806" stroke="#fff" stroke-width="3" stroke-dasharray="22 20" opacity=".45"/>'});
  g+='<g transform="translate(270,82) rotate(-90 20 37) scale(1.2)">'+carG('#ffc53d')+'</g>';
  return '<div class="art" aria-hidden="true"><svg viewBox="60 60 640 640" preserveAspectRatio="xMidYMid slice"><rect x="-600" y="-600" width="2000" height="2000" fill="#0b50d4"/><g transform="rotate(-16 400 380)"><rect x="-6" y="-900" width="818" height="2600" fill="#33373f"/>'+g+'</g></svg></div>'}
function head(id,extra){
  const sc=SCREENS.find(s=>s.id===id),p=permOf(sc);
  return '<div class="phead"><h1>'+sc.label+'</h1><div class="phead-r">'+(p==='view'&&id!=='dash'&&S.role!=='mgr'?'<span class="tag view">Chỉ xem với vai trò này</span>':'')+(extra||'')+'</div></div>';
}
const shiftWarn=()=>{const sh=curShift(),u=curUser();return sh&&u&&can('in.create')&&!can('shift.manage')&&sh.user!==u.name?banner('info','Ca đang mở thuộc <b>'+esc(sh.user)+'</b>. Bạn (<b>'+esc(u.name)+'</b>) vẫn ghi nhận được; thao tác được ghi theo tên bạn.'):''};
const noShiftBanner=()=>curShift()?shiftWarn():banner('bad','<b>Chưa có ca trực đang mở.</b> Cổng chỉ hoạt động khi có ca. '+(can('shift.manage')?'<button class="btn sm" type="button" data-goshift>Mở ca</button>':'Nhờ người có quyền mở ca (mặc định: Giám sát ca) mở ca tại màn hình Ca trực.'));
function bindGoShift(root){$$('[data-goshift]',root).forEach(b=>b.onclick=()=>go('shift'))}

/* ====== Khung ứng dụng ====== */
const UIDEF=()=>({users:{tab:'users',draft:null,pwShow:false},in:{type:'car',slot:null,done:null},out:{q:'',sel:null,lost:false,lostNote:'',waive:false,waiveReason:'',waiveNote:'',method:'cash',recv:'',tconf:false,vc:'',vcIn:'',inv:false,invName:'',invMst:'',done:null},list:{q:'',zone:'',type:'',status:'in',lim:50},pass:{q:'',st:'',type:''},rep:{period:'7d',type:'all'},audit:{act:''},docTab:'about'});
const UI=UIDEF(),resetUI=()=>Object.assign(UI,UIDEF());
function renderChrome(){
  const cu=curUser();
  document.body.classList.toggle('loggedout',!cu||!!cu.must);
  $('#acct').innerHTML=cu?'<div class="acct"><div class="who"><span class="ava" aria-hidden="true">'+esc(cu.name.split(/\s+/).slice(-2).map(w=>w[0]).join('').toUpperCase())+'</span><div><b>'+esc(cu.name)+'</b><br><small>'+esc(ROLES[cu.role].name)+'</small></div></div><button class="btn sm" type="button" id="chPw" title="Đổi mật khẩu" aria-label="Đổi mật khẩu">'+icon('key')+'<span>Đổi mật khẩu</span></button><button class="btn sm" type="button" id="logoutBtn" title="Đăng xuất" aria-label="Đăng xuất">'+icon('exit')+'<span>Đăng xuất</span></button></div>':'';
  if(cu){$('#chPw').onclick=changePwModal;$('#logoutBtn').onclick=logout}
  const sh=curShift();
  $('#shiftChip').className='shiftchip'+(sh?'':' off');
  $('#shiftChip').innerHTML='<i></i>'+(sh?'Ca '+esc(sh.id)+' đang mở':'Chưa mở ca');
}
function timeChanged(){if(S.view==='out'&&!UI.out.done)refreshPay();else if(S.view==='in'&&!UI.in.done){const e=$('#inTime');if(e)e.value=fmtDT(now())}else renderMain()}
function renderNav(){
  if(!S.userId){$('#navin').innerHTML='';return}
  const inCnt=S.sessions.filter(s=>s.status==='in').length;
  const GRP=[['Vận hành',['dash','in','out','list','pass']],['Ca và doanh thu',['shift','report','rates']],['Quản trị',['zones','audit','ai','users']]];
  $('#navin').innerHTML=GRP.map(g=>{const it=g[1].map(id=>SCREENS.find(s=>s.id===id)).filter(sc=>permOf(sc)!=='none');return it.length?'<h2>'+g[0]+'</h2>'+it.map(sc=>'<button type="button" class="nv" data-go="'+sc.id+'"'+(S.view===sc.id?' aria-current="page"':'')+'>'+icon(sc.id)+'<span>'+sc.label+'</span>'+(sc.id==='list'?'<span class="cnt">'+inCnt+'</span>':'')+'</button>').join(''):''}).join('');
  const nb=$('#navin'),cur=$('#navin [aria-current]');if(cur&&nb.scrollWidth>nb.clientWidth)nb.scrollLeft=cur.offsetLeft-nb.clientWidth/2+cur.offsetWidth/2;
  $$('#navin .nv').forEach(b=>b.onclick=()=>go(b.dataset.go));
}
function go(id){if(id!==S.view){if(UI.in.done)UI.in={type:'car',slot:null,done:null};if(UI.out.done)UI.out={q:'',sel:null,lost:false,lostNote:'',waive:false,waiveReason:'',waiveNote:'',method:'cash',recv:'',tconf:false,vc:'',vcIn:'',inv:false,invName:'',invMst:'',done:null}}S.view=id;closeModal();renderNav();renderMain();window.scrollTo(0,0);$('#main').focus({preventScroll:true})}
function renderNoPerm(sc){
  $('#main').innerHTML=head(sc.id)+'<div class="card" style="max-width:640px"><h2>Không đủ quyền</h2><p>Vai trò <b>'+ROLES[S.role].name+'</b> chưa được cấp quyền dùng màn hình <b>'+sc.label+'</b>. Hiện dành cho: <b>'+(ROLE_KEYS.filter(k=>permFor(k,sc)!=='none').map(k=>ROLES[k].name).join(', ')||'chưa vai trò nào')+'</b>.</p><p class="muted">Đây là trạng thái “không đủ quyền” của prototype. Quản lý bãi đổi quyền ở màn hình Người dùng và phân quyền. Hệ thống thật cần đăng nhập và kiểm tra quyền phía máy chủ.</p><button class="btn primary" type="button" id="backDash">Về Tổng quan</button></div>';
  $('#backDash').onclick=()=>go('dash');
}
function renderLocked(){const u=curUser();$('#main').innerHTML='<div class="card" style="max-width:640px"><h2>Tài khoản đã bị khóa</h2><p>Tài khoản <b>'+esc(u.name)+'</b> ('+ROLES[u.role].name+') đang bị khóa nên không dùng được chức năng nào, trừ tài liệu prototype.</p><p class="muted">Quản lý bãi có thể mở khóa ở màn hình Người dùng và phân quyền. Đăng xuất và dùng tài khoản khác để tiếp tục.</p></div>'}
function renderMain(){
  if(!S.userId)return renderLogin();
  if(curUser().must)return renderForcePw();
  const sc=SCREENS.find(s=>s.id===S.view),p=permOf(sc),u=curUser();
  if(u&&!u.active)return renderLocked();
  if(p==='none')return renderNoPerm(sc);
  ({dash:rDash,in:rIn,out:rOut,list:rList,pass:rPass,shift:rShift,report:rReport,rates:rRates,zones:rZones,audit:rAudit,ai:rAI,users:rUsers})[sc.id](p);
}
