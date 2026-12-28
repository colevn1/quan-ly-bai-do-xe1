
/* ====== Dữ liệu dùng chung cho màn hình ====== */
function newSession(o){const n=S.seq++;return Object.assign({id:'S'+n,ticket:'V'+String(1000+n).padStart(6,'0'),status:'in',outAt:null,fee:0,lostFee:0,paid:0,method:null,waived:0,waiveReason:'',lost:false,note:'',cancelReason:'',received:0,inBy:'',outBy:'',pass:null,voucher:'',discount:0,voided:null,invoice:null,night:0},o)}
const inLot=()=>S.sessions.filter(s=>s.status==='in');
const passAt=(plate,t)=>S.passes.find(p=>p.plate===plate&&p.status==='active'&&p.from<=t&&t<=p.to);
const lastPass=plate=>S.passes.filter(p=>p.plate===plate).sort((a,b)=>b.to-a.to)[0];
const passState=p=>p.status==='cancelled'?'cancelled':p.to<now()?'expired':p.to-now()<=7*864e5?'soon':'active';
function freeSlots(z){if(!z||!z.open)return[];const occ=new Set(inLot().filter(s=>s.zone===z.id).map(s=>s.slot)),a=[];for(let n=1;n<=z.cap;n++){if(z.broken.includes(n))continue;const id=z.id+'-'+pad(n);if(!occ.has(id))a.push(id)}return a}
function curZone(type){const zs=zonesOf(type);if(!zs.length)return null;return zs.find(z=>z.id===UI.in.zone)||zs.find(z=>freeSlots(z).length)||zs[0]}
function focusErr(){const e=$('[aria-invalid="true"]');if(e)e.focus()}
const statusTag=s=>s.status==='in'?'<span class="tag view">Đang trong bãi</span>':s.status==='out'?'<span class="tag ok">Đã ra</span>':'<span class="tag mute">Đã hủy</span>';

/* ====== UI-01 Tổng quan ====== */
function rDash(){
  const t=now(),inn=inLot(),sh=curShift(),today=dayKey(t);
  const long=inn.filter(s=>t-s.inAt>=CFG.longMin*60000);
  const insToday=S.sessions.filter(s=>s.status!=='cancelled'&&dayKey(s.inAt)===today).length;
  const outsToday=S.sessions.filter(s=>s.status==='out'&&dayKey(s.outAt)===today).length;
  let al='';
  if(!sh)al+=noShiftBanner();
  CFG.zones.filter(z=>z.open).forEach(z=>{const f=zcap(z)-inn.filter(s=>s.zone===z.id).length;
    if(f===0)al+=banner('bad','<b>'+z.name+' đã đầy.</b> Không ghi nhận thêm xe vào khu này cho đến khi có xe ra.');
    else if(f<=CFG.warnFree)al+=banner('warn','<b>'+z.name+' chỉ còn '+f+' chỗ.</b> Ngưỡng cảnh báo mẫu: còn từ '+CFG.warnFree+' chỗ trở xuống.')});
  if(long.length)al+=banner('info','<b>'+long.length+' xe đỗ từ 24 giờ trở lên.</b> <button class="btn sm" type="button" id="goLong">Xem danh sách</button>');
  const soonP=S.passes.filter(x=>passState(x)==='soon').length;
  if(soonP&&can('pass.view'))al+=banner('info','<b>'+soonP+' vé tháng sắp hết hạn trong 7 ngày.</b> <button class="btn sm" type="button" id="goPass">Xem danh sách</button>');
  const tiles=CFG.zones.filter(z=>z.open).map(z=>{const o=inn.filter(s=>s.zone===z.id).length,cp=zcap(z),f=Math.max(0,cp-o);return '<div class="tile '+(f<=CFG.warnFree?'full':'free')+'"><div class="k">Chỗ trống · '+z.name+'</div><div class="v">'+f+'<small> / '+cp+'</small></div><div class="meter'+(f<=CFG.warnFree?' hot':'')+'"><i style="width:'+(cp?Math.min(100,o/cp*100):100)+'%"></i></div><div class="s">Đang đỗ '+o+' xe</div></div>'}).join('');
  const tt=sh?shiftTotals(sh):null;
  const occ={};inn.forEach(s=>occ[s.slot]=s);
  const maps=CFG.zones.map(z=>{
    const cells=[];let fr=0;for(let n=1;n<=z.cap;n++){const id=z.id+'-'+pad(n),s=occ[id];if(!s&&!z.broken.includes(n))fr++;
      cells.push(s?'<button type="button" class="slot occ'+(t-s.inAt>=CFG.longMin*60000?' long':'')+'" data-sid="'+s.id+'" title="'+esc(fmtPlate(s.plate))+' · vào '+fmtTime(s.inAt)+'">'+pad(n)+vehSvg(s.type,s.plate)+'<span>'+esc(s.plate.slice(-3))+'</span></button>':z.broken.includes(n)?'<div class="slot broken">'+pad(n)+'<span>hỏng</span></div>':'<div class="slot free">'+pad(n)+'<span>trống</span></div>')}
    return '<section class="card zone"><div class="zhead"><h2>'+z.name+(z.open?'':' <span class="tag mute">Đã đóng</span>')+'</h2>'+(z.open?'<span class="muted">Còn '+fr+' chỗ</span>':'')+'</div>'+(z.open?lotHTML(z,cells):'<p class="muted">Khu đang đóng, không nhận xe mới.</p>')+'</section>'}).join('');
  const qa=(can('in.create')?'<button type="button" class="btn primary" data-q="in">'+icon('in').replace('<svg','<svg width="18" height="18"')+'Ghi nhận xe vào</button>':'')+(can('out.collect')?'<button type="button" class="btn" data-q="out">'+icon('out').replace('<svg','<svg width="18" height="18"')+'Cho xe ra</button>':'');
  $('#main').innerHTML=head('dash',qa)+(al?'<div class="alerts">'+al+'</div>':'')+'<div class="kpi">'+tiles
   +'<div class="tile"><div class="k">Xe đang trong bãi</div><div class="v">'+inn.length+'</div><div class="s">Ô tô '+inn.filter(s=>s.type==='car').length+' · Xe máy '+inn.filter(s=>s.type==='moto').length+'</div></div>'
   +'<div class="tile"><div class="k">Lượt hôm nay</div><div class="v money">'+insToday+'<small> vào</small> '+outsToday+'<small> ra</small></div><div class="s">Từ 00:00 đến 24:00</div></div>'
   +'<div class="tile"><div class="k">Thu trong ca hiện tại</div><div class="v money">'+(tt?vnd(tt.cash+tt.transfer):'—')+'</div><div class="s">'+(tt?'Tiền mặt '+vnd(tt.cash)+' · Chuyển khoản '+vnd(tt.transfer):'Chưa mở ca')+'</div></div></div>'
   +'<div class="lots">'+maps+'</div>'
   +'<div class="legend"><span><i style="background:#1fbf73;border-radius:50%"></i>Chỗ trống</span><span><i style="background:var(--warn)"></i>Xe đỗ từ 24 giờ trở lên</span><span>Số trên xe là 3 ký tự cuối của biển số. Bấm vào xe để xem chi tiết.</span></div>';
  $$('[data-q]').forEach(b=>b.onclick=()=>go(b.dataset.q));
  bindGoShift($('#main'));
  const gp=$('#goPass');if(gp)gp.onclick=()=>{UI.pass.st='soon';go('pass')};
  const gl=$('#goLong');if(gl)gl.onclick=()=>{UI.list=Object.assign(UI.list,{q:'',zone:'',type:'',status:'in',long:true});go('list')};
  $$('.slot.occ').forEach(b=>b.onclick=()=>openVehicle(b.dataset.sid));
}

/* ====== UI-02 Xe vào ====== */
function ticketHTML(s){return '<div class="ticket"><div class="row" style="justify-content:space-between"><b class="mono">'+s.ticket+'</b><span class="tag sim">Vé mô phỏng, chưa in thật</span></div><div style="margin:14px 0">'+plateH(s.plate,true)+'</div><dl class="kv"><dt>Loại xe</dt><dd>'+TYPE[s.type]+'</dd><dt>Vị trí đỗ</dt><dd><b>'+s.slot+'</b></dd><dt>Giờ vào</dt><dd>'+fmtDT(s.inAt)+'</dd>'+(s.note?'<dt>Ghi chú</dt><dd>'+esc(s.note)+'</dd>':'')+'</dl></div>'}
function rIn(){
  const u=UI.in;
  if(u.done){
    const s=S.sessions.find(x=>x.id===u.done);
    const pp=s.pass?S.passes.find(x=>x.id===s.pass):null;
    $('#main').innerHTML=head('in')+banner('ok','<b>Đã ghi nhận xe vào.</b> Giao vé cho khách và hướng dẫn tới vị trí '+s.slot+'.')+(pp?banner('info','<b>Vé tháng:</b> '+esc(pp.holder)+', còn hạn đến '+fmtDay(pp.to)+'. Không tính phí đỗ khi ra.'):'')+ticketHTML(s)+'<div class="row" style="margin-top:14px"><button class="btn primary" type="button" id="inNext">Ghi nhận xe tiếp theo</button><button class="btn" type="button" id="inView">Xem trong danh sách</button><button class="btn" type="button" id="inPrint">In vé (giả lập)</button><button class="btn" type="button" id="inGate">Mở barie (giả lập)</button></div>';
    $('#inPrint').onclick=()=>toast('Đã gửi lệnh in vé '+s.ticket+' (giả lập, chưa nối máy in)');$('#inGate').onclick=()=>toast('Đã gửi lệnh mở barie (giả lập, chưa nối thiết bị)');
    $('#inNext').onclick=()=>{UI.in={type:'car',slot:null,done:null};rIn()};
    $('#inView').onclick=()=>{UI.list=Object.assign(UI.list,{q:s.plate,zone:'',type:'',status:'in',long:false});UI.in={type:'car',slot:null,done:null};go('list')};
    return;
  }
  const opt=(k)=>{const zs=zonesOf(k),f=zs.reduce((a,z)=>a+freeSlots(z).length,0),cp=zs.reduce((a,z)=>a+zcap(z),0);return '<label class="opt"><input type="radio" name="inType" value="'+k+'"'+(u.type===k?' checked':'')+(zs.length?'':' disabled')+'><span><b>'+TYPE[k]+'</b><small>'+(zs.length?zs.map(z=>z.name.split(' · ')[0]).join(', ')+' · còn '+f+'/'+cp+' chỗ':'Không có khu đang mở')+'</small></span></label>'};
  $('#main').innerHTML=head('in')+noShiftBanner()+'<div class="grid2"><form class="card" id="inForm" novalidate><h2>Thông tin xe</h2><div id="inBanner"></div>'
   +'<div class="field"><label for="inPlate">Biển số xe *</label><input type="text" id="inPlate" autocomplete="off" placeholder="VD: 30A-123.45 hoặc 59X1-123.45" aria-describedby="inPlateErr"><div class="hint">Nhập tay (prototype chưa có camera nhận diện). Dấu gạch, dấu chấm và khoảng trắng được bỏ qua.</div>'+errH('inPlate')+'<div id="inPassHint" aria-live="polite"></div><div class="row" style="margin-top:6px"><button type="button" class="btn sm" id="inCam">Đọc biển số từ camera</button><span class="tag sim">Giả lập, không có camera thật</span></div></div>'
   +'<div class="field"><span class="lab" id="lblType">Loại xe *</span><div class="opts" role="radiogroup" aria-labelledby="lblType">'+opt('car')+opt('moto')+'</div></div>'
   +'<div class="field"><label for="inTime">Giờ vào</label><input type="text" id="inTime" readonly value="'+fmtDT(now())+'"><div class="hint">Lấy theo đồng hồ hệ thống, không sửa được.</div></div>'
   +'<div class="field"><label for="inNote">Ghi chú (không bắt buộc, tối đa 100 ký tự)</label><input type="text" id="inNote" autocomplete="off">'+errH('inNote')+'</div>'
   +'<button class="btn primary" type="submit" id="inSubmit">Ghi nhận xe vào</button></form><aside class="card" id="slotCard"></aside></div>';
  bindGoShift($('#main'));
  drawSlots();
  $$('input[name=inType]').forEach(r=>r.onchange=()=>{UI.in.type=r.value;UI.in.slot=null;UI.in.zone=null;drawSlots()});
  $('#inCam').onclick=()=>{const L=['30A-123.45','29H-567.89','51F-246.80','59X1-135.79','43A-111.22','92A-333.44','88C-246.81'].filter(x=>!inLot().some(s=>s.plate===normPlate(x)));const pl=L[Math.floor(Math.random()*L.length)]||'30A-123.45';$('#inPlate').value=pl;setErr('inPlate','');passHint();toast('Camera giả lập đã “đọc” '+pl+'. Prototype không có camera thật, hãy kiểm tra lại biển số.')};
  $('#inPlate').oninput=()=>{setErr('inPlate','');passHint()};
  $('#inForm').onsubmit=submitIn;
}
function passHint(){
  const el=$('#inPassHint');if(!el)return;const p=normPlate($('#inPlate').value);if(!PLATE_RE.test(p)){el.innerHTML='';return}
  const a=passAt(p,now());
  if(a){const left=Math.ceil((a.to-now())/864e5);el.innerHTML=banner(left<=7?'warn':'ok','<b>Xe có vé tháng '+TYPE[a.type]+' còn hạn đến '+fmtDay(a.to)+'</b> ('+esc(a.holder)+')'+(left<=7?'. Còn '+left+' ngày, nhắc khách gia hạn.':'. Không tính phí đỗ khi ra.'));return}
  const l=lastPass(p);el.innerHTML=l?banner('info','Xe từng có vé tháng, '+(l.status==='cancelled'?'đã bị hủy':'hết hạn ngày '+fmtDay(l.to))+'. Tính phí như xe thường.'):'';
}
function drawSlots(){
  const z=curZone(UI.in.type);
  if(!z){$('#slotCard').innerHTML='<h2>Vị trí đỗ</h2>'+banner('bad','<b>Không có khu đang mở cho '+TYPE[UI.in.type]+'.</b> Nhờ Quản lý mở khu ở màn hình Khu bãi và chỗ đỗ.');return}
  const frees=freeSlots(z),eff=frees.includes(UI.in.slot)?UI.in.slot:frees[0]||null,occ=new Set(inLot().filter(s=>s.zone===z.id).map(s=>s.slot)),occP={},zs=zonesOf(UI.in.type);inLot().forEach(s=>occP[s.slot]=s.plate);
  const cells=[];for(let n=1;n<=z.cap;n++){const id=z.id+'-'+pad(n);cells.push(z.broken.includes(n)?'<div class="slot broken">'+pad(n)+'<span>hỏng</span></div>':occ.has(id)?'<div class="slot occ" title="Đang có xe">'+pad(n)+vehSvg(UI.in.type,occP[id])+'</div>':'<button type="button" class="slot free'+(id===eff?' sel':'')+'" data-slot="'+id+'" aria-pressed="'+(id===eff)+'">'+pad(n)+'<span>'+(id===eff?'chọn':'trống')+'</span></button>')}
  $('#slotCard').innerHTML='<h2>Vị trí đỗ · '+z.name+'</h2>'+(zs.length>1?'<div class="field"><label for="inZone">Khu</label><select id="inZone">'+zs.map(x=>'<option value="'+x.id+'"'+(x.id===z.id?' selected':'')+'>'+x.name+' · còn '+freeSlots(x).length+'</option>').join('')+'</select></div>':'')+(eff?'<p>Hệ thống gợi ý <b>'+eff+'</b> (ô trống có số nhỏ nhất). Bấm một ô trống để chọn ô khác.</p>':banner('bad','<b>'+z.name+' đã đầy ('+occ.size+'/'+zcap(z)+').</b> Không thể ghi nhận thêm.'+(zs.length>1?' Chọn khu khác ở trên.':' Hướng dẫn khách chờ xe ra hoặc sang bãi khác.')))+lotHTML(z,cells)+'<div class="legend"><span><i style="background:#1fbf73;border-radius:50%"></i>Trống</span><span><i style="background:var(--hi)"></i>Đang chọn</span></div>';
  $$('#slotCard [data-slot]').forEach(b=>b.onclick=()=>{UI.in.slot=b.dataset.slot;drawSlots()});
  const zz=$('#inZone');if(zz)zz.onchange=()=>{UI.in.zone=zz.value;UI.in.slot=null;drawSlots()};
}
async function submitIn(e){
  e.preventDefault();
  setErr('inPlate','');setErr('inNote','');$('#inBanner').innerHTML='';
  const p=normPlate($('#inPlate').value),note=$('#inNote').value.trim(),type=UI.in.type,z=curZone(type);let bad=false;
  if(!p){setErr('inPlate','Nhập biển số xe.');bad=true}
  else if(!PLATE_RE.test(p)){setErr('inPlate','Biển số chưa đúng định dạng. Ví dụ: 30A-123.45 hoặc 59X1-123.45.');bad=true}
  if(note.length>100){setErr('inNote','Ghi chú tối đa 100 ký tự (đang '+note.length+').');bad=true}
  if(bad)return focusErr();
  const sh=curShift();
  if(!sh){$('#inBanner').innerHTML=banner('bad','<b>Chưa có ca trực đang mở.</b> Chưa thể ghi nhận xe. Nhờ Giám sát ca mở ca.');return}
  if(!z){$('#inBanner').innerHTML=banner('bad','<b>Không có khu đang mở cho '+TYPE[type]+'.</b> Nhờ Quản lý mở khu.');return}
  const pass0=passAt(p,now());
  if(pass0&&pass0.type!==type){setErr('inPlate','Biển số này có vé tháng loại '+TYPE[pass0.type]+'. Chọn đúng loại xe, hoặc nhờ Giám sát ca kiểm tra vé tháng.');return focusErr()}
  const dup=inLot().find(s=>s.plate===p);
  if(dup){setErr('inPlate','Xe '+fmtPlate(p)+' đang ở trong bãi (vào lúc '+fmtDT(dup.inAt)+', vị trí '+dup.slot+'). Mỗi biển số chỉ có một lượt đang trong bãi. Nếu lượt trước nhập nhầm, nhờ Giám sát ca hủy lượt đó.');return focusErr()}
  const frees=freeSlots(z);
  if(!frees.length){$('#inBanner').innerHTML=banner('bad','<b>'+z.name+' đã đầy.</b> Dữ liệu chưa được ghi.');return}
  const slot=frees.includes(UI.in.slot)?UI.in.slot:frees[0];
  try{
    const s=await busy($('#inSubmit'),()=>simulate(()=>{const s=newSession({plate:p,type,zone:z.id,slot,inAt:now(),shiftIn:sh.id,note,inBy:curUser().name,pass:pass0?pass0.id:null});S.sessions.push(s);audit('CHECK_IN',s.ticket,fmtPlate(p)+' · '+slot+(pass0?' · vé tháng '+pass0.id:''));return s}));
    UI.in.done=s.id;toast('Đã ghi nhận '+fmtPlate(p)+' vào '+slot);renderNav();rIn();
  }catch(err){
    $('#inBanner').innerHTML=banner('bad','<b>Chưa ghi nhận được.</b> '+NETMSG+' <button class="btn sm" type="button" id="retryIn">Thử lại</button>');
    $('#retryIn').onclick=()=>$('#inForm').requestSubmit();
  }
}

/* ====== UI-03 Xe ra và thu phí ====== */
const resetOut=sel=>{UI.out={q:'',sel:sel||null,lost:false,lostNote:'',waive:false,waiveReason:'',waiveNote:'',method:'cash',recv:'',tconf:false,vc:'',vcIn:'',inv:false,invName:'',invMst:'',done:null}};
function startOut(id){resetOut(id);go('out')}
function vcCheck(code,fee,type){
  const c=String(code||'').trim().toUpperCase().replace(/\s/g,'');if(!c)return{err:'Nhập mã giảm giá.'};
  const v=S.vouchers.find(x=>x.code===c);if(!v)return{err:'Mã không tồn tại. Kiểm tra lại cách viết.'};
  if(!v.active)return{err:'Mã này đã bị tắt.'};if(v.until<now())return{err:'Mã đã hết hạn ngày '+fmtDay(v.until)+'.'};if(v.used>=v.limit)return{err:'Mã đã dùng hết lượt ('+v.limit+').'};
  if(fee<=0)return{err:'Phí đỗ xe đang bằng 0, không cần mã.'};
  const d=v.kind==='percent'?Math.floor(fee*v.value/100):v.kind==='fixed'?Math.min(v.value,fee):Math.min(fee,v.value*CFG.rates[type].hour);
  return{v,d:Math.min(d,fee)};
}
const vcDesc=v=>v.kind==='percent'?'giảm '+v.value+'%':v.kind==='fixed'?'giảm '+vnd(v.value):'miễn '+v.value+' giờ đầu';
function payCtx(){
  const u=UI.out,s=S.sessions.find(x=>x.id===u.sel&&x.status==='in');if(!s)return null;
  const r=CFG.rates[s.type],pp=s.pass?S.passes.find(x=>x.id===s.pass&&x.status==='active'):null,t=now();
  let f;
  if(pp&&t<=pp.to)f={fee:0,mins:mins(s.inAt,t),detail:'Vé tháng còn hạn đến '+fmtDay(pp.to)+' ('+esc(pp.holder)+'), không tính phí đỗ',night:0,passFree:true};
  else if(pp&&s.inAt<=pp.to){f=calcFee(s.type,pp.to+1,t);f.detail='Vé tháng hết hạn '+fmtDay(pp.to)+', chỉ tính phần sau đó: '+f.detail;f.mins=mins(s.inAt,t)}
  else f=calcFee(s.type,s.inAt,t);
  const lostFee=u.lost?r.lost:0,waive=u.waive&&can('out.waive');
  let disc=0,vErr='',vApplied=null;
  if(u.vc&&!waive){const k=vcCheck(u.vc,f.fee,s.type);if(k.err)vErr=k.err;else{disc=k.d;vApplied=k.v}}
  const total=f.fee-disc+lostFee;
  return{s,r,f,lostFee,total,waive,disc,vErr,vApplied,payable:waive?0:total,passFree:!!f.passFree};
}
function rOut(){
  const u=UI.out;
  if(u.done)return receiptView();
  $('#main').innerHTML=head('out')+noShiftBanner()+'<div class="grid2"><div class="card"><h2>Tìm xe cần cho ra</h2><div class="field"><label for="oQ">Biển số hoặc mã vé</label><input type="search" id="oQ" autocomplete="off" placeholder="VD: 30A12345 hoặc V001010" value="'+esc(u.q)+'"><div class="hint">Gõ một phần biển số cũng được.</div></div><div id="oRes"></div></div><div id="payWrap"></div></div>';
  bindGoShift($('#main'));
  $('#oQ').oninput=e=>{UI.out.q=e.target.value;drawResults()};
  drawResults();refreshPay();
}
function resRow(s){return '<button type="button" class="btn" style="width:100%;justify-content:space-between;margin-bottom:6px;text-align:left" data-pick="'+s.id+'" aria-pressed="'+(UI.out.sel===s.id)+'"><span>'+plateH(s.plate)+' <span class="muted">'+s.ticket+'</span></span><span class="muted">'+TYPE[s.type]+' · '+s.slot+' · đỗ '+fmtDur(mins(s.inAt,now()))+'</span></button>'}
function drawResults(){
  const u=UI.out,raw=u.q.trim().toUpperCase().replace(/\s/g,''),q=normPlate(u.q),inn=inLot();let h='';
  if(!raw){h='<p class="muted" style="margin:4px 0 8px">Chọn nhanh một xe để thử:</p>'+inn.slice().sort((a,b)=>b.inAt-a.inAt).slice(0,5).map(resRow).join('')}
  else{
    const m=inn.filter(s=>(q&&s.plate.includes(q))||s.ticket.includes(raw));
    if(m.length)h=m.slice(0,8).map(resRow).join('')+(m.length>8?'<p class="muted">Còn '+(m.length-8)+' kết quả, gõ thêm ký tự để thu hẹp.</p>':'');
    else{
      const ex=S.sessions.filter(s=>s.status==='out'&&((q&&s.plate===q)||s.ticket===raw)).sort((a,b)=>b.outAt-a.outAt)[0];
      h=ex?banner('info','<b>Xe '+esc(fmtPlate(ex.plate))+' đã ra lúc '+fmtDT(ex.outAt)+'</b> (vé '+ex.ticket+', thu '+vnd(ex.paid)+'). Không thu phí lần nữa.')
        :empty('Không tìm thấy xe đang trong bãi','Không có xe khớp “'+esc(u.q.trim())+'”. Kiểm tra lại biển số hoặc mã vé. Xe đã ra sẽ không hiện ở đây.');
    }
  }
  $('#oRes').innerHTML=h;
  $$('#oRes [data-pick]').forEach(b=>b.onclick=()=>{const q=u.q;resetOut(b.dataset.pick);UI.out.q=q;refreshPay();drawResults()});
}
function refreshPay(){
  const w=$('#payWrap');if(!w)return;
  const c=payCtx();
  if(!c){w.innerHTML='<div class="card"><h2>Thanh toán</h2>'+empty('Chưa chọn xe','Tìm và chọn một xe ở khung bên trái để xem phí.')+'</div>';return}
  const u=UI.out,s=c.s,sup=can('out.waive');
  const reasons=['Xe nội bộ được duyệt','Lỗi hệ thống hoặc nhập nhầm lượt','Khách khiếu nại được duyệt','Khác'];
  w.innerHTML='<div class="card" id="payPanel"><div class="row" style="justify-content:space-between"><div>'+plateH(s.plate,true)+'</div><div class="muted" style="text-align:right">'+s.ticket+'<br>'+TYPE[s.type]+' · '+s.slot+'</div></div>'
   +'<dl class="kv" style="margin:12px 0"><dt>Giờ vào</dt><dd>'+fmtDT(s.inAt)+'</dd><dt>Giờ ra</dt><dd>'+fmtDT(now())+' (hiện tại)</dd><dt>Đã đỗ</dt><dd>'+fmtDur(c.f.mins)+'</dd></dl>'
   +'<div class="tw" style="margin-bottom:12px"><table><tbody><tr><td>Phí đỗ xe<br><span class="muted" style="font-size:12.5px">'+c.f.detail+'</span></td><td class="num">'+vnd(c.f.fee)+'</td></tr>'
   +(c.disc?'<tr><td>Mã giảm giá '+esc(c.vApplied.code)+' <span class="muted">('+vcDesc(c.vApplied)+')</span></td><td class="num">− '+vnd(c.disc)+'</td></tr>':'')
   +(u.lost?'<tr><td>Phí mất vé</td><td class="num">'+vnd(c.lostFee)+'</td></tr>':'')
   +(c.waive?'<tr><td>Miễn phí (Giám sát ca)</td><td class="num">− '+vnd(c.total)+'</td></tr>':'')
   +'</tbody><tfoot><tr><td>Cần thu</td><td class="num" style="font:700 26px var(--display)" id="oPayable">'+vnd(c.payable)+'</td></tr></tfoot></table></div>'
   +'<div id="outBanner"></div>'
   +'<div class="field"><label class="opt"><input type="checkbox" id="oLost"'+(u.lost?' checked':'')+'><span><b>Khách không xuất trình vé (mất vé)</b><small>Cộng phí mất vé '+vnd(c.r.lost)+'. Bắt buộc ghi chú xác minh.</small></span></label></div>'
   +(u.lost?'<div class="field"><label for="oLostNote">Ghi chú xác minh chủ xe *</label><textarea id="oLostNote">'+esc(u.lostNote)+'</textarea>'+errH('oLostNote')+'</div>':'')
   +'<div class="field"><label class="opt"><input type="checkbox" id="oWaive"'+(c.waive?' checked':'')+(sup?'':' disabled')+'><span><b>Miễn phí</b><small>'+(sup?'Quyền riêng (mặc định chỉ Giám sát ca). Bắt buộc chọn lý do, được ghi vào nhật ký.':'Bạn chưa có quyền Miễn phí (mặc định chỉ Giám sát ca). Đăng xuất và đăng nhập bằng tài khoản Giám sát ca để thử.')+'</small></span></label></div>'
   +(c.waive?'<div class="field"><label for="oWaiveReason">Lý do miễn phí *</label><select id="oWaiveReason"><option value="">Chọn lý do</option>'+reasons.map(r=>'<option'+(u.waiveReason===r?' selected':'')+'>'+r+'</option>').join('')+'</select>'+errH('oWaiveReason')+'</div>'
     +(u.waiveReason==='Khác'?'<div class="field"><label for="oWaiveNote">Lý do cụ thể *</label><textarea id="oWaiveNote">'+esc(u.waiveNote)+'</textarea>'+errH('oWaiveNote')+'</div>':''):'')
   +(c.f.fee>0&&!c.waive?'<div class="field"><label for="oVc">Mã giảm giá (không bắt buộc)</label><div class="row" style="flex-wrap:nowrap"><input type="text" id="oVc" autocomplete="off" autocapitalize="characters" value="'+esc(u.vcIn||u.vc)+'" placeholder="VD: GIAM10"'+(c.vApplied?' readonly':'')+'>'+(c.vApplied?'<button type="button" class="btn" id="oVcOff">Bỏ mã</button>':'<button type="button" class="btn" id="oVcOn">Áp dụng</button>')+'</div>'+(c.vErr?'<div class="err" style="display:block" role="alert">'+esc(c.vErr)+'</div>':c.vApplied?'<div class="hint">Đã áp dụng: '+vcDesc(c.vApplied)+'. Chỉ giảm phí đỗ, không giảm phí mất vé.</div>':'<div class="hint">Mã chỉ giảm phí đỗ xe. Có thể thử GIAM10, HOTRO20K, MIEN1H (đã hết lượt), HETHAN50 (hết hạn).</div>')+'</div>':'')
   +(c.payable>0?'<div class="field"><span class="lab" id="lblM">Hình thức thanh toán</span><div class="opts" role="radiogroup" aria-labelledby="lblM"><label class="opt"><input type="radio" name="oM" value="cash"'+(u.method==='cash'?' checked':'')+'><span><b>Tiền mặt</b></span></label><label class="opt"><input type="radio" name="oM" value="transfer"'+(u.method==='transfer'?' checked':'')+'><span><b>Chuyển khoản</b><small>Mô phỏng, chưa nối ngân hàng</small></span></label></div></div>'
     +(u.method==='cash'?'<div class="field"><label for="oRecv">Khách đưa (đ)</label><input type="text" id="oRecv" inputmode="numeric" autocomplete="off" value="'+esc(u.recv)+'"><div class="row"><button type="button" class="btn sm" data-q="'+c.payable+'">Đúng số tiền</button>'+[50000,100000,200000,500000].map(v=>'<button type="button" class="btn sm" data-q="'+v+'">'+nf.format(v)+'</button>').join('')+'</div>'+errH('oRecv')+'<div id="oChange" style="font-weight:600"></div></div>'
       :'<div class="field"><div style="border:2px dashed var(--line);border-radius:8px;padding:18px;text-align:center" class="muted"><b>Mã QR mô phỏng</b><br>Prototype không tạo mã thanh toán thật.</div><label class="opt" style="margin-top:8px"><input type="checkbox" id="oTConf"'+(u.tconf?' checked':'')+'><span><b>Đã nhận đủ '+vnd(c.payable)+' trong tài khoản</b><small>Xác nhận thủ công. Ai xác nhận và nguồn đối chiếu: cần xác nhận.</small></span></label>'+errH('oTConf')+'</div>'):'')
   +(c.payable>0?'<div class="field"><label class="opt"><input type="checkbox" id="oInv"'+(u.inv?' checked':'')+'><span><b>Khách cần hóa đơn (mô phỏng)</b><small>Chỉ ghi thông tin lên biên lai. Chưa xuất hóa đơn điện tử thật và chưa gửi cơ quan thuế. Dùng dữ liệu giả.</small></span></label></div>'+(u.inv?'<div class="field"><label for="oInvName">Tên đơn vị *</label><input type="text" id="oInvName" autocomplete="off" value="'+esc(u.invName)+'">'+errH('oInvName')+'</div><div class="field"><label for="oInvMst">Mã số thuế *</label><input type="text" id="oInvMst" inputmode="numeric" autocomplete="off" value="'+esc(u.invMst)+'">'+errH('oInvMst')+'<div class="hint">10 số, hoặc 13 số (dạng 10 số-3 số).</div></div>':''):'')
   +'<button class="btn primary" type="button" id="oGo" style="width:100%;padding:12px">'+(c.payable>0?'Xác nhận đã thu '+vnd(c.payable)+' và cho xe ra':'Cho xe ra')+'</button></div>';
  const on=(id,ev,fn)=>{const e=document.getElementById(id);if(e)e['on'+ev]=fn};
  on('oLost','change',e=>{u.lost=e.target.checked;refreshPay()});
  on('oVc','input',e=>{u.vcIn=e.target.value});
  on('oVcOn','click',()=>{u.vcIn=$('#oVc').value;u.vc=u.vcIn.trim().toUpperCase();refreshPay()});
  on('oVcOff','click',()=>{u.vc='';u.vcIn='';refreshPay()});
  const vf=document.getElementById('oVc');if(vf)vf.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const b=$('#oVcOn');if(b)b.click()}};
  on('oInv','change',e=>{u.inv=e.target.checked;refreshPay()});
  on('oInvName','input',e=>{u.invName=e.target.value;setErr('oInvName','')});
  on('oInvMst','input',e=>{u.invMst=e.target.value;setErr('oInvMst','')});
  on('oLostNote','input',e=>{u.lostNote=e.target.value;setErr('oLostNote','')});
  on('oWaive','change',e=>{u.waive=e.target.checked;refreshPay()});
  on('oWaiveReason','change',e=>{u.waiveReason=e.target.value;refreshPay()});
  on('oWaiveNote','input',e=>{u.waiveNote=e.target.value;setErr('oWaiveNote','')});
  on('oRecv','input',e=>{u.recv=e.target.value;setErr('oRecv','');dyn()});
  on('oTConf','change',e=>{u.tconf=e.target.checked;setErr('oTConf','')});
  $$('input[name=oM]').forEach(r=>r.onchange=()=>{u.method=r.value;refreshPay()});
  $$('[data-q]').forEach(b=>b.onclick=()=>{u.recv=nf.format(+b.dataset.q);refreshPay()});
  $('#oGo').onclick=e=>confirmOut(e.currentTarget);
  dyn();
}
function dyn(){const c=payCtx(),el=$('#oChange');if(!c||!el)return;const r=num(UI.out.recv);el.textContent=isNaN(r)?'':r>=c.payable?'Tiền thừa trả khách: '+vnd(r-c.payable):'Còn thiếu: '+vnd(c.payable-r)}
async function confirmOut(btn){
  const c=payCtx(),u=UI.out;if(!c)return;
  ['oLostNote','oWaiveReason','oWaiveNote','oRecv','oTConf','oInvName','oInvMst'].forEach(i=>setErr(i,''));$('#outBanner').innerHTML='';
  const sh=curShift();
  if(!sh){$('#outBanner').innerHTML=banner('bad','<b>Chưa có ca trực đang mở.</b> Chưa thể thu phí. Dữ liệu chưa được ghi.');return}
  let bad=false;
  if(u.lost&&u.lostNote.trim().length<5){setErr('oLostNote','Nhập ghi chú xác minh (ít nhất 5 ký tự), ví dụ cách xác nhận chủ xe.');bad=true}
  if(c.waive){if(!u.waiveReason){setErr('oWaiveReason','Chọn lý do miễn phí.');bad=true}else if(u.waiveReason==='Khác'&&u.waiveNote.trim().length<5){setErr('oWaiveNote','Nhập lý do cụ thể (ít nhất 5 ký tự).');bad=true}}
  if(c.payable>0){
    if(u.method==='cash'){const r=num(u.recv);if(isNaN(r)){setErr('oRecv','Nhập số tiền khách đưa.');bad=true}else if(r<c.payable){setErr('oRecv','Khách đưa chưa đủ, còn thiếu '+vnd(c.payable-r)+'.');bad=true}}
    else if(!u.tconf){setErr('oTConf','Tick xác nhận đã nhận được tiền chuyển khoản.');bad=true}
  }
  if(c.payable>0&&u.inv){const nm=u.invName.trim(),mst=u.invMst.replace(/\s/g,'');if(nm.length<3||nm.length>100){setErr('oInvName','Tên đơn vị từ 3 đến 100 ký tự.');bad=true}if(!/^(\d{10}|\d{10}-\d{3}|\d{13})$/.test(mst)){setErr('oInvMst','Mã số thuế gồm 10 số, hoặc 13 số (10 số-3 số).');bad=true}}
  if(u.vc&&c.vErr){$('#outBanner').innerHTML=banner('bad','Mã giảm giá chưa hợp lệ: '+esc(c.vErr)+' Bỏ mã hoặc nhập mã khác.');return}
  if(bad)return focusErr();
  try{
    const res=await busy(btn,()=>simulate(()=>{
      const s=c.s;if(s.status!=='in')throw new Error('GONE');
      s.status='out';s.outAt=now();s.fee=c.f.fee;s.lost=u.lost;s.lostFee=c.lostFee;s.shiftOut=sh.id;s.outBy=curUser().name;
      if(u.lost)s.note=(s.note?s.note+' | ':'')+'Mất vé: '+u.lostNote.trim();
      let change=0;
      if(c.waive){s.waived=c.total;s.waiveReason=u.waiveReason==='Khác'?u.waiveNote.trim():u.waiveReason;s.method='waived';s.paid=0;audit('WAIVE',s.ticket,fmtPlate(s.plate)+' · miễn '+vnd(c.total)+' · '+s.waiveReason)}
      else if(c.payable>0){s.paid=c.payable;s.method=u.method;if(u.method==='cash'){s.received=num(u.recv);change=s.received-c.payable}else s.received=c.payable;audit('CHECK_OUT',s.ticket,fmtPlate(s.plate)+' · '+vnd(s.paid)+' · '+METHOD[s.method]+(s.lost?' · mất vé':'')+(s.discount||c.disc?' · mã '+c.vApplied.code+' −'+vnd(c.disc):''))}
      else{s.method=c.passFree?'pass':'none';audit('CHECK_OUT',s.ticket,fmtPlate(s.plate)+' · không thu'+(c.passFree?' (vé tháng)':''))}
      if(c.vApplied&&!c.waive){const v=S.vouchers.find(x=>x.code===c.vApplied.code);v.used++;s.voucher=v.code;s.discount=c.disc}
      if(c.payable>0&&u.inv)s.invoice={name:u.invName.trim(),mst:u.invMst.replace(/\s/g,'')};
      s.night=c.f.night||0;
      return{id:s.id,change};
    }));
    u.done=res;toast('Đã cho xe ra');renderNav();rOut();
  }catch(err){
    $('#outBanner').innerHTML=banner('bad','<b>Chưa ghi nhận được.</b> '+(err.message==='NET'?NETMSG:'Xe này không còn ở trạng thái đang trong bãi. Tải lại danh sách.')+(err.message==='NET'?' <button class="btn sm" type="button" id="retryOut">Thử lại</button>':''));
    const rb=$('#retryOut');if(rb)rb.onclick=()=>confirmOut($('#oGo'));
  }
}
function receiptView(){
  const d=UI.out.done,s=S.sessions.find(x=>x.id===d.id);
  $('#main').innerHTML=head('out')+banner('ok','<b>Đã cho xe ra.</b> '+(s.method==='waived'?'Lượt này được miễn phí.':s.paid>0?'Đã thu '+vnd(s.paid)+'.':'Không phát sinh phí.'))
   +'<div class="ticket"><div class="row" style="justify-content:space-between"><b>Biên lai '+s.ticket+'</b><span class="tag sim">Mô phỏng, chưa in thật</span></div><div style="margin:12px 0">'+plateH(s.plate,true)+'</div>'
   +'<dl class="kv"><dt>Vào / ra</dt><dd>'+fmtDT(s.inAt)+' → '+fmtDT(s.outAt)+'</dd><dt>Thời gian đỗ</dt><dd>'+fmtDur(mins(s.inAt,s.outAt))+'</dd><dt>Phí đỗ xe</dt><dd>'+vnd(s.fee)+(s.night?' <span class="muted">(gồm phụ thu đêm '+vnd(s.night)+')</span>':'')+'</dd>'+(s.discount?'<dt>Mã giảm giá '+esc(s.voucher)+'</dt><dd>− '+vnd(s.discount)+'</dd>':'')+(s.lost?'<dt>Phí mất vé</dt><dd>'+vnd(s.lostFee)+'</dd>':'')+(s.waived?'<dt>Miễn phí</dt><dd>− '+vnd(s.waived)+' ('+esc(s.waiveReason)+')</dd>':'')
   +'<dt>Đã thu</dt><dd><b>'+vnd(s.paid)+'</b> · '+METHOD[s.method]+'</dd><dt>Nhân viên thu</dt><dd>'+esc(s.outBy)+'</dd>'+(s.invoice?'<dt>Yêu cầu hóa đơn</dt><dd>'+esc(s.invoice.name)+' · MST '+esc(s.invoice.mst)+'<br><span class="muted">Mô phỏng, chưa xuất hóa đơn điện tử</span></dd>':'')+(s.method==='cash'&&s.paid?'<dt>Khách đưa / thừa</dt><dd>'+vnd(s.received)+' / '+vnd(d.change)+'</dd>':'')+'</dl></div>'
   +'<div class="row" style="margin-top:14px"><button class="btn primary" type="button" id="oNext">Xe tiếp theo</button><button class="btn" type="button" id="oPrint">In biên lai (giả lập)</button><button class="btn" type="button" id="oGate">Mở barie (giả lập)</button></div>';
  $('#oPrint').onclick=()=>toast('Đã gửi lệnh in biên lai '+s.ticket+' (giả lập, chưa nối máy in)');$('#oGate').onclick=()=>toast('Đã gửi lệnh mở barie (giả lập, chưa nối thiết bị)');
  $('#oNext').onclick=()=>{resetOut();rOut()};
}

/* ====== UI-04 Xe trong bãi ====== */
function rList(p){
  const u=UI.list;
  $('#main').innerHTML=head('list')+'<div class="filters"><div class="field"><label for="fQ">Tìm biển số hoặc mã vé</label><input type="search" id="fQ" value="'+esc(u.q)+'" autocomplete="off"></div>'
   +'<div class="field"><label for="fS">Trạng thái</label><select id="fS"><option value="in">Đang trong bãi</option><option value="out">Đã ra</option><option value="cancelled">Đã hủy</option></select></div>'
   +'<div class="field"><label for="fZ">Khu</label><select id="fZ"><option value="">Tất cả</option>'+CFG.zones.map(z=>'<option value="'+z.id+'">'+z.name+'</option>').join('')+'</select></div>'
   +'<div class="field"><label for="fT">Loại xe</label><select id="fT"><option value="">Tất cả</option><option value="car">Ô tô</option><option value="moto">Xe máy</option></select></div>'
   +'<label class="opt" style="margin-bottom:0"><input type="checkbox" id="fL"'+(u.long?' checked':'')+'><span>Chỉ xe đỗ từ 24 giờ</span></label></div><div id="lTable"></div>';
  $('#fS').value=u.status;$('#fZ').value=u.zone;$('#fT').value=u.type;
  const bind=(id,k,ev,get)=>{$(id)['on'+ev]=e=>{u[k]=get(e.target);u.lim=50;drawList()}};
  bind('#fQ','q','input',e=>e.value);bind('#fS','status','change',e=>e.value);bind('#fZ','zone','change',e=>e.value);bind('#fT','type','change',e=>e.value);bind('#fL','long','change',e=>e.checked);
  drawList();
  exportBtn(()=>({name:'xe-'+u.status,label:'danh sách xe ('+({in:'đang trong bãi',out:'đã ra',cancelled:'đã hủy'})[u.status]+')',head:['Mã vé','Biển số','Loại xe','Khu','Vị trí','Giờ vào','Giờ ra','Thời gian đỗ (phút)','Phí đỗ xe','Phí mất vé','Miễn phí','Đã thu','Hình thức','Nhân viên vào','Nhân viên thu','Ghi chú'],rows:listFilter().map(x=>[x.ticket,fmtPlate(x.plate),TYPE[x.type],x.zone,x.slot,fmtDT(x.inAt),x.outAt?fmtDT(x.outAt):'',mins(x.inAt,x.outAt||now()),x.fee,x.lostFee,x.waived,x.paid,x.method?METHOD[x.method]:'',x.inBy,x.outBy,x.note||x.cancelReason||''])}));
}
function listFilter(){
  const u=UI.list,q=normPlate(u.q),raw=u.q.trim().toUpperCase().replace(/\s/g,''),t=now();
  return S.sessions.filter(s=>s.status===u.status&&(!u.zone||s.zone===u.zone)&&(!u.type||s.type===u.type)&&(!raw||(q&&s.plate.includes(q))||s.ticket.includes(raw))&&(!u.long||(s.status==='in'&&t-s.inAt>=CFG.longMin*60000)));
}
function drawList(){
  const u=UI.list,q=normPlate(u.q),raw=u.q.trim().toUpperCase().replace(/\s/g,''),t=now();
  let a=listFilter();
  a.sort((x,y)=>(u.status==='out'?y.outAt-x.outAt:y.inAt-x.inAt));
  const total=a.length;a=a.slice(0,u.lim);
  if(!total){$('#lTable').innerHTML=empty('Không có xe khớp bộ lọc','Thử bỏ bớt điều kiện lọc.','<br><br><button class="btn" type="button" id="clrF">Xóa bộ lọc</button>');
    $('#clrF').onclick=()=>{Object.assign(u,{q:'',zone:'',type:'',long:false});rList()};return}
  let th,row;
  if(u.status==='in'){th='<th>Biển số</th><th>Mã vé</th><th>Loại</th><th>Vị trí</th><th>Giờ vào</th><th>Đã đỗ</th><th>NV vào</th><th class="num">Phí tạm tính</th>';
    row=s=>{const m=mins(s.inAt,t);return '<td>'+plateH(s.plate)+'</td><td class="mono">'+s.ticket+'</td><td>'+TYPE[s.type]+'</td><td>'+s.slot+'</td><td>'+fmtDT(s.inAt)+'</td><td>'+fmtDur(m)+(m>=CFG.longMin?' <span class="tag warn">≥ 24 giờ</span>':'')+'</td><td>'+esc(s.inBy||'—')+'</td><td class="num">'+vnd(calcFee(s.type,s.inAt,t).fee)+'</td>'}}
  else if(u.status==='out'){th='<th>Biển số</th><th>Mã vé</th><th>Loại</th><th>Giờ vào</th><th>Giờ ra</th><th>Hình thức</th><th>NV thu</th><th class="num">Đã thu</th>';
    row=s=>'<td>'+plateH(s.plate)+'</td><td class="mono">'+s.ticket+'</td><td>'+TYPE[s.type]+'</td><td>'+fmtDT(s.inAt)+'</td><td>'+fmtDT(s.outAt)+'</td><td>'+METHOD[s.method].split(' (')[0]+(s.lost?' <span class="tag warn">Mất vé</span>':'')+(s.voided?' <span class="tag bad">Đã hoàn tiền</span>':'')+'</td><td>'+esc(s.outBy||'—')+'</td><td class="num">'+vnd(s.paid)+(s.waived?'<br><span class="muted">miễn '+vnd(s.waived)+'</span>':'')+'</td>'}
  else{th='<th>Biển số</th><th>Mã vé</th><th>Loại</th><th>Giờ vào</th><th>Lý do hủy</th>';row=s=>'<td>'+plateH(s.plate)+'</td><td class="mono">'+s.ticket+'</td><td>'+TYPE[s.type]+'</td><td>'+fmtDT(s.inAt)+'</td><td>'+esc(s.cancelReason)+'</td>'}
  $('#lTable').innerHTML='<div class="tw"><table><thead><tr>'+th+'</tr></thead><tbody>'+a.map(s=>'<tr class="click" tabindex="0" data-id="'+s.id+'">'+row(s)+'</tr>').join('')+'</tbody></table></div><p class="muted" style="margin:8px 0">Hiển thị '+a.length+' / '+total+' kết quả. Bấm một dòng để xem chi tiết.'+(total>a.length?' <button class="btn sm" type="button" id="more">Xem thêm 50</button>':'')+'</p>';
  $$('#lTable tr.click').forEach(r=>{r.onclick=()=>openVehicle(r.dataset.id);r.onkeydown=e=>{if(e.key==='Enter')openVehicle(r.dataset.id)}});
  const m=$('#more');if(m)m.onclick=()=>{u.lim+=50;drawList()};
}
function openVehicle(id){
  const s=S.sessions.find(x=>x.id===id);if(!s)return;
  const t=now(),end=s.status==='in'?t:s.outAt||t,f=calcFee(s.type,s.inAt,end),outP=can('out.collect');
  let kv='<dt>Mã vé</dt><dd class="mono">'+s.ticket+'</dd><dt>Nhân viên ghi nhận vào</dt><dd>'+esc(s.inBy||'—')+'</dd>'+(s.status==='out'?'<dt>Nhân viên thu</dt><dd>'+esc(s.outBy||'—')+'</dd>':'')+'<dt>Loại xe</dt><dd>'+TYPE[s.type]+'</dd><dt>Vị trí</dt><dd>'+s.slot+'</dd><dt>Giờ vào</dt><dd>'+fmtDT(s.inAt)+'</dd>';
  if(s.status==='in')kv+='<dt>Đã đỗ</dt><dd>'+fmtDur(f.mins)+'</dd><dt>Phí tạm tính</dt><dd><b>'+vnd(f.fee)+'</b> <span class="muted">('+f.detail+')</span></dd>';
  if(s.status==='out')kv+='<dt>Giờ ra</dt><dd>'+fmtDT(s.outAt)+'</dd><dt>Phí đỗ xe</dt><dd>'+vnd(s.fee)+'</dd>'+(s.lost?'<dt>Phí mất vé</dt><dd>'+vnd(s.lostFee)+'</dd>':'')+'<dt>Đã thu</dt><dd>'+vnd(s.paid)+' · '+METHOD[s.method]+'</dd>'+(s.waived?'<dt>Miễn phí</dt><dd>'+vnd(s.waived)+' · '+esc(s.waiveReason)+'</dd>':'')+'<dt>Ca ra</dt><dd>'+s.shiftOut+'</dd>'+(s.discount?'<dt>Mã giảm giá</dt><dd>'+esc(s.voucher)+' · − '+vnd(s.discount)+'</dd>':'')+(s.night?'<dt>Phụ thu đêm</dt><dd>'+vnd(s.night)+'</dd>':'')+(s.invoice?'<dt>Hóa đơn (mô phỏng)</dt><dd>'+esc(s.invoice.name)+' · MST '+esc(s.invoice.mst)+'</dd>':'')+(s.voided?'<dt>Đã hoàn tiền</dt><dd><b>'+vnd(s.voided.amount)+'</b> lúc '+fmtDT(s.voided.at)+' bởi '+esc(s.voided.by)+' · '+esc(s.voided.reason)+'</dd>':'');
  if(s.status==='cancelled')kv+='<dt>Lý do hủy</dt><dd>'+esc(s.cancelReason)+'</dd>';
  if(s.note)kv+='<dt>Ghi chú</dt><dd>'+esc(s.note)+'</dd>';
  const acts=[{label:'Đóng'}];
  let note='';
  if(s.pass){const pp=S.passes.find(x=>x.id===s.pass);if(pp)kv+='<dt>Vé tháng</dt><dd>'+esc(pp.holder)+' · '+passTag(pp)+' · đến '+fmtDay(pp.to)+'</dd>'}
  if(s.status==='out'&&!s.voided&&s.paid>0&&can('out.void'))acts.push({label:'Hủy biên lai, hoàn tiền',kind:'danger',onClick:()=>voidModal(s)});
  if(s.status==='in'){
    if(outP)acts.push({label:'Thu phí, cho xe ra',kind:'primary',onClick:()=>startOut(s.id)});
    const ex=[],miss=[];
    if(can('session.edit'))ex.push({label:'Sửa biển số',onClick:()=>editPlate(s)});else miss.push('sửa biển số');
    if(can('session.cancel'))ex.push({label:'Hủy lượt vào',kind:'danger',onClick:()=>cancelSession(s)});else miss.push('hủy lượt vào');
    acts.splice(1,0,...ex);
    if(miss.length)note='<p class="muted" style="margin-top:12px">Bạn chưa có quyền '+miss.join(' và ')+' (mặc định chỉ Giám sát ca). Đăng xuất và đăng nhập bằng tài khoản Giám sát ca để thử, hoặc Quản lý bãi đổi quyền ở màn hình Người dùng và phân quyền.</p>';
  }
  modal({title:'Chi tiết lượt gửi xe',body:'<div class="row" style="justify-content:space-between;margin-bottom:12px">'+plateH(s.plate,true)+statusTag(s)+'</div><dl class="kv">'+kv+'</dl>'+note,actions:acts});
}
function editPlate(s){
  modal({title:'Sửa biển số',body:'<p class="muted">Biển số hiện tại: '+plateH(s.plate)+'</p><div id="mBanner"></div><div class="field"><label for="epPlate">Biển số đúng *</label><input type="text" id="epPlate" autocomplete="off">'+errH('epPlate')+'</div><div class="field"><label for="epWhy">Lý do sửa *</label><textarea id="epWhy"></textarea>'+errH('epWhy')+'</div>',
   actions:[{label:'Hủy'},{label:'Lưu thay đổi',kind:'primary',onClick:async b=>{
    setErr('epPlate','');setErr('epWhy','');$('#mBanner').innerHTML='';
    const np=normPlate($('#epPlate').value),why=$('#epWhy').value.trim();let bad=false;
    if(!np){setErr('epPlate','Nhập biển số đúng.');bad=true}else if(!PLATE_RE.test(np)){setErr('epPlate','Biển số chưa đúng định dạng. Ví dụ: 30A-123.45.');bad=true}else if(np===s.plate){setErr('epPlate','Biển số mới trùng biển số hiện tại.');bad=true}else if(inLot().some(x=>x.plate===np&&x.id!==s.id)){setErr('epPlate','Biển số này đang có một lượt khác trong bãi.');bad=true}
    if(why.length<5){setErr('epWhy','Nhập lý do (ít nhất 5 ký tự).');bad=true}
    if(bad)return focusErr();
    try{await busy(b,()=>simulate(()=>{const old=s.plate;s.plate=np;audit('EDIT_PLATE',s.ticket,fmtPlate(old)+' → '+fmtPlate(np)+' · '+why)}));closeModal();toast('Đã sửa biển số');renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
}
function cancelSession(s){
  modal({title:'Hủy lượt vào',body:'<div id="mBanner"></div><p>Hủy lượt vào của '+plateH(s.plate)+' (vé '+s.ticket+'). Chỉ dùng khi nhập nhầm. Lượt bị hủy không tính vào báo cáo và không hoàn tác được trong prototype.</p><div class="field"><label for="cxWhy">Lý do hủy *</label><textarea id="cxWhy"></textarea>'+errH('cxWhy')+'</div>',
   actions:[{label:'Giữ lại'},{label:'Hủy lượt vào',kind:'danger',onClick:async b=>{
    setErr('cxWhy','');const why=$('#cxWhy').value.trim();
    if(why.length<5){setErr('cxWhy','Nhập lý do (ít nhất 5 ký tự).');return focusErr()}
    try{await busy(b,()=>simulate(()=>{s.status='cancelled';s.cancelReason=why;audit('CANCEL',s.ticket,fmtPlate(s.plate)+' · '+why)}));closeModal();toast('Đã hủy lượt vào');renderNav();renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
}
