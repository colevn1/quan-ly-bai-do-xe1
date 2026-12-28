/* ====== Tiện ích mở rộng: xuất CSV, hết phiên, quên mật khẩu, đổi mật khẩu bắt buộc ====== */
function toCSV(head,rows){
  const q=v=>{if(typeof v==='string'&&/^[=+@\t\r-]/.test(v)&&!/^-?\d+([.,]\d+)?$/.test(v))v="'"+v;v=String(v==null?'':v);return /[",\r\n;]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  return '\ufeff'+[head].concat(rows).map(r=>r.map(q).join(',')).join('\r\n');
}
function logExp(x,how){audit('EXPORT',x.name,x.rows.length+' dòng · '+how)}
function exportModal(x){
  const csv=toCSV(x.head,x.rows),fname='bai-do-xe-'+x.name+'-'+dayKey(now())+'.csv';
  let DL=null;try{if(window.claude&&claude.use)claude.use('downloads').then(d=>{DL=d}).catch(()=>{})}catch(e){}
  modal({title:'Xuất CSV · '+x.label,body:'<p><b>'+x.rows.length+' dòng</b>, '+x.head.length+' cột. Mở được bằng Excel hoặc Google Sheets (mã hóa UTF-8). Việc xuất được ghi vào nhật ký.</p><p class="muted">Cột: '+x.head.map(esc).join(' · ')+'.</p>'+banner('warn','File chứa biển số xe và tên nhân viên. Chỉ chia sẻ cho người có thẩm quyền. Prototype không xuất mật khẩu.'),
   actions:[{label:'Đóng'},
    {label:'Sao chép nội dung',onClick:async()=>{try{await navigator.clipboard.writeText(csv);logExp(x,'sao chép');toast('Đã sao chép '+x.rows.length+' dòng')}catch(e){toast('Trình duyệt chặn sao chép. Dùng nút Tải file.','bad')}}},
    {label:'Tải file .csv',kind:'primary',onClick:async()=>{
      if(DL){try{await DL.save({filename:fname,data:csv});logExp(x,'tải file');closeModal();toast('Đã lưu '+fname);}catch(e){toast(e&&e.code==='declined'?'Bạn đã từ chối lưu file.':'Không lưu được file ('+(e&&e.code||'lỗi')+'). Dùng nút Sao chép nội dung.','bad')}return}
      try{const b=new Blob([csv],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=fname;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800)}catch(e){toast('Không tạo được file. Dùng nút Sao chép.','bad');return}
      logExp(x,'tải file');closeModal();toast('Đã tạo '+fname+'. Nếu không thấy file, dùng Sao chép nội dung.')}}]});
}
function exportBtn(fn){
  const f=$('#main .filters');if(!f||$('#exBtn'))return;
  const d=document.createElement('div');d.className='field';d.innerHTML='<label>&nbsp;</label><button type="button" class="btn" id="exBtn">Xuất CSV</button>';f.append(d);
  $('#exBtn').onclick=()=>exportModal(fn());
}

/* ----- Hết phiên khi không hoạt động ----- */
const IDLE={ms:15*60e3,warn:60e3};let lastAct=Date.now(),idleOpen=false;
['click','keydown','input','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{if(!idleOpen)lastAct=Date.now()},true));
function idleTick(){
  if(!S||!S.userId)return;
  const lim=S.idleShort?30e3:IDLE.ms,warn=S.idleShort?12e3:IDLE.warn,left=lim-(Date.now()-lastAct);
  if(idleOpen&&!$('#idleLeft')){idleOpen=false;lastAct=Date.now();return}
  if(left<=0){idleOpen=false;S.idleMsg=true;logout();return}
  if(left<=warn){
    if(!idleOpen){idleOpen=true;modal({title:'Phiên sắp hết hạn',body:'<p>Bạn chưa thao tác trong một lúc. Để bảo vệ dữ liệu, phiên sẽ tự đăng xuất sau <b id="idleLeft">'+Math.ceil(left/1000)+'</b> giây.</p>',actions:[{label:'Đăng xuất ngay',onClick:()=>{idleOpen=false;logout()}},{label:'Tiếp tục làm việc',kind:'primary',onClick:()=>{idleOpen=false;lastAct=Date.now();closeModal()}}]})}
    const e=$('#idleLeft');if(e)e.textContent=Math.ceil(left/1000);
  }
}
setInterval(idleTick,1000);

/* ----- Quên mật khẩu (mô phỏng: gửi yêu cầu cho Quản lý bãi) ----- */
function forgotModal(){
  modal({title:'Quên mật khẩu',body:'<div id="mBanner"></div><p class="muted">Prototype không gửi email hay tin nhắn. Yêu cầu sẽ hiện cho Quản lý bãi trong màn hình Người dùng và phân quyền; Quản lý đặt lại mật khẩu tạm và báo cho bạn.</p><div class="field"><label for="fgUser">Tài khoản *</label><input type="text" id="fgUser" autocomplete="username" autocapitalize="none">'+errH('fgUser')+'</div>',
   actions:[{label:'Hủy'},{label:'Gửi yêu cầu',kind:'primary',onClick:async b=>{
    setErr('fgUser','');const un=$('#fgUser').value.trim().toLowerCase();
    if(!un){setErr('fgUser','Nhập tài khoản cần đặt lại mật khẩu.');return focusErr()}
    try{await busy(b,()=>simulate(()=>{const u=S.users.find(x=>x.username===un);if(u&&!S.pwReqs.some(r=>r.username===un&&r.status==='open')){S.pwReqs.push({id:'YC'+(S.reqSeq++),username:un,t:now(),status:'open'});audit('PW_REQ',un,'Yêu cầu đặt lại mật khẩu (chưa đăng nhập)')}}));
      $('.m-body').innerHTML='<div class="banner ok"><div><b>Đã ghi nhận yêu cầu.</b> Nếu tài khoản tồn tại, Quản lý bãi sẽ thấy yêu cầu và liên hệ bạn. Hệ thống không cho biết tài khoản có tồn tại hay không.</div></div>';$('.m-foot').innerHTML='<button type="button" class="btn primary" id="fgOk">Đóng</button>';$('#fgOk').onclick=closeModal}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
}
function reqsHTML(){
  const a=S.pwReqs.filter(r=>r.status==='open');if(!a.length)return '';
  return '<div class="card" style="margin-bottom:12px"><h2>Yêu cầu đặt lại mật khẩu ('+a.length+')</h2>'+a.map(r=>{const u=S.users.find(x=>x.username===r.username);return '<div class="row" style="justify-content:space-between;border-top:1px solid var(--line);padding:8px 0"><span><b class="mono">'+esc(r.username)+'</b> · '+(u?esc(u.name):'')+' <span class="muted">· '+fmtDT(r.t)+'</span></span><span class="row"><button class="btn sm" type="button" data-rq="reset" data-id="'+r.id+'">Đặt lại mật khẩu</button><button class="btn sm" type="button" data-rq="skip" data-id="'+r.id+'">Bỏ qua</button></span></div>'}).join('')+'</div>';
}
function bindReqs(){
  $$('[data-rq]').forEach(b=>b.onclick=()=>{const r=S.pwReqs.find(x=>x.id===b.dataset.id),u=S.users.find(x=>x.username===r.username);
    if(b.dataset.rq==='skip'){r.status='skipped';audit('PW_REQ',r.username,'Bỏ qua yêu cầu');paintUsers(true);return}
    if(u)pwResetModal(u)});
}
function renderForcePw(){
  const cu=curUser();
  $('#main').innerHTML='<div class="login">'+loginArt()+'<form id="fpForm" novalidate><h1>Đặt mật khẩu mới</h1><p class="muted">Mật khẩu của <b>'+esc(cu.name)+'</b> là mật khẩu tạm do Quản lý cấp. Cần đổi trước khi dùng hệ thống.</p><div id="fpBanner"></div>'+pwField('fpNew','Mật khẩu mới','Tối thiểu 6 ký tự, khác mật khẩu tạm.')+pwField('fpNew2','Nhập lại mật khẩu mới')+'<button class="btn primary" type="submit" id="fpGo" style="width:100%;padding:11px">Lưu và tiếp tục</button></form></div>';
  $('#fpNew').focus();
  $('#fpForm').onsubmit=async e=>{
    e.preventDefault();['fpNew','fpNew2'].forEach(i=>setErr(i,''));const n=$('#fpNew').value,n2=$('#fpNew2').value;let bad=false;
    if(n.length<6||n.length>64){setErr('fpNew','Mật khẩu cần từ 6 đến 64 ký tự.');bad=true}else if(await H(cu.username,n)===cu.ph){setErr('fpNew','Mật khẩu mới phải khác mật khẩu tạm.');bad=true}
    if(n2!==n){setErr('fpNew2','Hai lần nhập chưa giống nhau.');bad=true}
    if(bad)return focusErr();
    const nph=await H(cu.username,n);
    try{await busy($('#fpGo'),()=>simulate(()=>{cu.ph=nph;cu.must=false;cu.t=now();audit('PW_CHANGE',cu.username,'Đổi mật khẩu tạm lần đầu')}));S.view=firstScreen();renderChrome();renderNav();renderMain();toast('Đã đổi mật khẩu')}
    catch(err){$('#fpBanner').innerHTML=banner('bad','<b>Chưa lưu.</b> '+NETMSG)}
  };
}

/* ====== UI-13 Vé tháng và cư dân ====== */
const PASS_ST={active:['ok','Hiệu lực'],soon:['warn','Sắp hết hạn'],expired:['bad','Hết hạn'],cancelled:['mute','Đã hủy']};
const passTag=p=>{const k=passState(p);return '<span class="tag '+PASS_ST[k][0]+'">'+PASS_ST[k][1]+'</span>'};
const passEnd=(from,months)=>eod(sod(from)+(30*months-1)*864e5);
function passFilter(){
  const u=UI.pass,q=normPlate(u.q),raw=u.q.trim().toLowerCase();
  return S.passes.filter(p=>(!u.st||passState(p)===u.st)&&(!u.type||p.type===u.type)&&(!raw||(q&&p.plate.includes(q))||p.holder.toLowerCase().includes(raw))).sort((a,b)=>b.to-a.to);
}
function rPass(p){
  const mg=p==='full',u=UI.pass,R=CFG.rates.pass;
  $('#main').innerHTML=head('pass',mg?'<button class="btn primary" type="button" id="pAdd">Bán vé tháng</button>':'')
   +banner('warn','Vé tháng là <b>đề xuất</b> chờ xác nhận (câu hỏi Q2). Giá bán mẫu: ô tô '+vnd(R.car)+'/tháng, xe máy '+vnd(R.moto)+'/tháng (30 ngày). Xe có vé tháng còn hạn không bị tính phí đỗ khi ra. Dùng ký hiệu căn hộ hoặc tên giả, prototype không lưu số điện thoại hay giấy tờ.')
   +'<div class="filters"><div class="field"><label for="pQ">Tìm biển số hoặc chủ xe</label><input type="search" id="pQ" value="'+esc(u.q)+'" autocomplete="off"></div><div class="field"><label for="pS">Trạng thái</label><select id="pS"><option value="">Tất cả</option><option value="active">Hiệu lực</option><option value="soon">Sắp hết hạn (≤ 7 ngày)</option><option value="expired">Hết hạn</option><option value="cancelled">Đã hủy</option></select></div><div class="field"><label for="pT">Loại xe</label><select id="pT"><option value="">Tất cả</option><option value="car">Ô tô</option><option value="moto">Xe máy</option></select></div></div><div id="pTable"></div>';
  $('#pS').value=u.st;$('#pT').value=u.type;
  $('#pQ').oninput=e=>{u.q=e.target.value;drawPass(mg)};$('#pS').onchange=e=>{u.st=e.target.value;drawPass(mg)};$('#pT').onchange=e=>{u.type=e.target.value;drawPass(mg)};
  if(mg)$('#pAdd').onclick=passSellModal;
  drawPass(mg);
  exportBtn(()=>({name:'ve-thang',label:'danh sách vé tháng',head:['Biển số','Loại xe','Chủ xe / ký hiệu','Từ ngày','Đến ngày','Trạng thái','Tổng đã thu'],rows:passFilter().map(x=>[fmtPlate(x.plate),TYPE[x.type],x.holder,fmtDay(x.from),fmtDay(x.to),PASS_ST[passState(x)][1],x.pays.reduce((a,y)=>a+y.price,0)])}));
}
function drawPass(mg){
  const a=passFilter(),inn=new Set(inLot().map(s=>s.plate));
  if(!a.length){$('#pTable').innerHTML=empty('Không có vé tháng khớp bộ lọc','Thử bỏ bớt điều kiện lọc'+(mg?' hoặc bán vé tháng mới.':'.'));return}
  $('#pTable').innerHTML='<div class="tw"><table><thead><tr><th>Biển số</th><th>Loại</th><th>Chủ xe / ký hiệu</th><th>Hiệu lực</th><th>Còn lại</th><th>Trạng thái</th>'+(mg?'<th>Thao tác</th>':'')+'</tr></thead><tbody>'
   +a.map(x=>{const k=passState(x);return '<tr><td>'+plateH(x.plate)+(inn.has(x.plate)?' <span class="tag view">Đang trong bãi</span>':'')+'</td><td>'+TYPE[x.type]+'</td><td>'+esc(x.holder)+'</td><td>'+fmtDay(x.from)+' – '+fmtDay(x.to)+'</td><td>'+(k==='active'||k==='soon'?Math.max(0,Math.ceil((x.to-now())/864e5))+' ngày':'—')+'</td><td>'+passTag(x)+'</td>'
     +(mg?'<td><div class="row">'+(k==='cancelled'?'':'<button class="btn sm" type="button" data-pa="renew" data-id="'+x.id+'">'+(k==='expired'?'Gia hạn lại':'Gia hạn')+'</button><button class="btn sm" type="button" data-pa="cancel" data-id="'+x.id+'">Hủy</button>')+'</div></td>':'')+'</tr>'}).join('')+'</tbody></table></div><p class="muted" style="margin:8px 0">'+a.length+' vé tháng. Tiền thu vé tháng được tính vào ca đang mở khi bán hoặc gia hạn.</p>';
  $$('[data-pa]').forEach(b=>b.onclick=()=>{const x=S.passes.find(y=>y.id===b.dataset.id);b.dataset.pa==='renew'?passRenewModal(x):passCancelModal(x)});
}
const payOpts=(id,sel)=>'<div class="field"><span class="lab">Hình thức thu</span><div class="opts"><label class="opt"><input type="radio" name="'+id+'" value="cash"'+(sel==='cash'?' checked':'')+'><span><b>Tiền mặt</b></span></label><label class="opt"><input type="radio" name="'+id+'" value="transfer"><span><b>Chuyển khoản</b><small>Mô phỏng, xác nhận thủ công</small></span></label></div></div><div id="'+id+'Conf" style="display:none"><label class="opt"><input type="checkbox" id="'+id+'Ok"><span><b>Đã nhận đủ tiền trong tài khoản</b></span></label>'+errH(id+'Ok')+'</div>';
function bindPay(id,upd){$$('input[name='+id+']').forEach(r=>r.onchange=()=>{$('#'+id+'Conf').style.display=r.value==='transfer'&&r.checked?'block':$('#'+id+'Conf').style.display;if(r.checked&&r.value==='cash')$('#'+id+'Conf').style.display='none';upd&&upd()})}
function passSellModal(){
  const sh=curShift();
  modal({title:'Bán vé tháng',body:'<div id="mBanner">'+(sh?'':banner('bad','<b>Chưa có ca trực đang mở.</b> Tiền thu được tính vào ca nên cần mở ca trước.'))+'</div>'
   +'<div class="field"><label for="psPlate">Biển số xe *</label><input type="text" id="psPlate" autocomplete="off" placeholder="VD: 30A-123.45">'+errH('psPlate')+'</div>'
   +'<div class="field"><span class="lab">Loại xe *</span><div class="opts"><label class="opt"><input type="radio" name="psT" value="car" checked><span><b>Ô tô</b></span></label><label class="opt"><input type="radio" name="psT" value="moto"><span><b>Xe máy</b></span></label></div></div>'
   +'<div class="field"><label for="psHolder">Chủ xe / ký hiệu căn hộ *</label><input type="text" id="psHolder" autocomplete="off">'+errH('psHolder')+'<div class="hint">3 đến 40 ký tự. Dùng ký hiệu hoặc tên giả, không nhập số điện thoại, giấy tờ.</div></div>'
   +'<div class="field"><label for="psM">Thời hạn</label><select id="psM"><option value="1">1 tháng (30 ngày)</option><option value="3">3 tháng</option><option value="6">6 tháng</option><option value="12">12 tháng</option></select></div>'
   +'<div class="tile" id="psPrice" style="margin-bottom:12px"></div>'+payOpts('psPay','cash'),
   actions:[{label:'Hủy'},{label:'Thu tiền và phát hành',kind:'primary',onClick:async b=>{
    ['psPlate','psHolder','psPayOk'].forEach(i=>setErr(i,''));
    const pl=normPlate($('#psPlate').value),type=$('input[name=psT]:checked').value,h=$('#psHolder').value.trim().replace(/\s+/g,' '),mo=+$('#psM').value,me=$('input[name=psPay]:checked').value;let bad=false;
    if(!pl){setErr('psPlate','Nhập biển số xe.');bad=true}else if(!PLATE_RE.test(pl)){setErr('psPlate','Biển số chưa đúng định dạng. Ví dụ: 30A-123.45.');bad=true}
    else{const ex=S.passes.find(x=>x.plate===pl&&x.status==='active'&&x.to>=now());if(ex){setErr('psPlate','Biển số này đang có vé tháng còn hạn đến '+fmtDay(ex.to)+'. Hãy gia hạn thay vì bán mới.');bad=true}}
    if(h.length<3||h.length>40){setErr('psHolder','Nhập chủ xe hoặc ký hiệu từ 3 đến 40 ký tự.');bad=true}
    if(me==='transfer'&&!$('#psPayOk').checked){setErr('psPayOk','Tick xác nhận đã nhận được tiền chuyển khoản.');bad=true}
    if(bad)return focusErr();
    if(!sh){$('#mBanner').innerHTML=banner('bad','<b>Chưa có ca trực đang mở.</b> Chưa thể thu tiền. Dữ liệu chưa được ghi.');return}
    const price=CFG.rates.pass[type]*mo;
    try{await busy(b,()=>simulate(()=>{const from=sod(now()),id='P'+(S.passSeq++);S.passes.push({id,plate:pl,type,holder:h,from,to:passEnd(from,mo),status:'active',t:now(),pays:[{t:now(),price,method:me,shift:sh.id,by:curUser().name,months:mo}]});audit('PASS_ADD',fmtPlate(pl),TYPE[type]+' · '+mo+' tháng · '+vnd(price)+' · '+METHOD[me])}));closeModal();toast('Đã phát hành vé tháng '+fmtPlate(pl));renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
  const upd=()=>{const t=$('input[name=psT]:checked').value,m=+$('#psM').value;$('#psPrice').innerHTML='<div class="k">Số tiền cần thu</div><div class="v">'+vnd(CFG.rates.pass[t]*m)+'</div><div class="s">'+m+' × '+vnd(CFG.rates.pass[t])+' · hiệu lực đến '+fmtDay(passEnd(now(),m))+'</div>'};
  $$('input[name=psT]').forEach(r=>r.onchange=upd);$('#psM').onchange=upd;bindPay('psPay');upd();
}
function passRenewModal(x){
  const sh=curShift();
  modal({title:'Gia hạn vé tháng · '+fmtPlate(x.plate),body:'<div id="mBanner">'+(sh?'':banner('bad','<b>Chưa có ca trực đang mở.</b> Cần mở ca để thu tiền.'))+'</div><p class="muted">'+esc(x.holder)+' · hiện '+PASS_ST[passState(x)][1].toLowerCase()+', hiệu lực đến '+fmtDay(x.to)+'.</p><div class="field"><label for="prM">Gia hạn thêm</label><select id="prM"><option value="1">1 tháng (30 ngày)</option><option value="3">3 tháng</option><option value="6">6 tháng</option><option value="12">12 tháng</option></select></div><div class="tile" id="prPrice" style="margin-bottom:12px"></div>'+payOpts('prPay','cash'),
   actions:[{label:'Hủy'},{label:'Thu tiền và gia hạn',kind:'primary',onClick:async b=>{
    setErr('prPayOk','');const mo=+$('#prM').value,me=$('input[name=prPay]:checked').value;
    if(me==='transfer'&&!$('#prPayOk').checked){setErr('prPayOk','Tick xác nhận đã nhận được tiền chuyển khoản.');return focusErr()}
    if(!sh){$('#mBanner').innerHTML=banner('bad','<b>Chưa có ca trực đang mở.</b> Chưa thể thu tiền.');return}
    const price=CFG.rates.pass[x.type]*mo;
    try{await busy(b,()=>simulate(()=>{const was=passState(x)==='expired';if(was){x.from=sod(now());x.to=passEnd(x.from,mo)}else x.to=eod(sod(x.to)+30*mo*864e5);x.pays.push({t:now(),price,method:me,shift:sh.id,by:curUser().name,months:mo});audit('PASS_RENEW',fmtPlate(x.plate),'+'+mo+' tháng · '+vnd(price)+' · đến '+fmtDay(x.to))}));closeModal();toast('Đã gia hạn đến '+fmtDay(x.to));renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
  const upd=()=>{const m=+$('#prM').value,exp=passState(x)==='expired',to=exp?passEnd(now(),m):eod(sod(x.to)+30*m*864e5);$('#prPrice').innerHTML='<div class="k">Số tiền cần thu</div><div class="v">'+vnd(CFG.rates.pass[x.type]*m)+'</div><div class="s">Hiệu lực mới đến '+fmtDay(to)+(exp?' (tính từ hôm nay vì vé đã hết hạn)':'')+'</div>'};
  $('#prM').onchange=upd;bindPay('prPay');upd();
}
function passCancelModal(x){
  modal({title:'Hủy vé tháng · '+fmtPlate(x.plate),body:'<div id="mBanner"></div><p>'+esc(x.holder)+' · hiệu lực đến '+fmtDay(x.to)+'. Sau khi hủy, xe tính phí như xe thường, kể cả xe đang trong bãi. <b>Prototype không tính hoàn tiền</b> phần chưa dùng (cần xác nhận chính sách).</p><div class="field"><label for="pcWhy">Lý do hủy *</label><textarea id="pcWhy"></textarea>'+errH('pcWhy')+'</div>',
   actions:[{label:'Giữ lại'},{label:'Hủy vé tháng',kind:'danger',onClick:async b=>{
    setErr('pcWhy','');const w=$('#pcWhy').value.trim();if(w.length<5){setErr('pcWhy','Nhập lý do (ít nhất 5 ký tự).');return focusErr()}
    try{await busy(b,()=>simulate(()=>{x.status='cancelled';x.cancelReason=w;audit('PASS_CANCEL',fmtPlate(x.plate),w)}));closeModal();toast('Đã hủy vé tháng');renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
}

/* ====== Hủy biên lai và hoàn tiền ====== */
function voidModal(s){
  const sh=curShift();
  modal({title:'Hủy biên lai '+s.ticket,body:'<div id="mBanner">'+(sh?'':banner('bad','<b>Chưa có ca trực đang mở.</b> Khoản hoàn được ghi vào ca hiện tại nên cần mở ca trước.'))+'</div><p>Hoàn lại <b>'+vnd(s.paid)+'</b> cho khách ('+METHOD[s.method]+'). '+(s.method==='cash'?'Số tiền được trừ khỏi két của ca hiện tại.':'Chuyển khoản hoàn thủ công ngoài hệ thống (prototype không nối ngân hàng).')+' Xe đã ra nên không quay lại bãi. Không hoàn tác được trong prototype.</p><div class="field"><label for="vdWhy">Lý do *</label><textarea id="vdWhy"></textarea>'+errH('vdWhy')+'</div><label class="opt"><input type="checkbox" id="vdOk"><span><b>Đã hoàn tiền cho khách</b></span></label>'+errH('vdOk'),
   actions:[{label:'Giữ nguyên'},{label:'Hủy biên lai',kind:'danger',onClick:async b=>{
    setErr('vdWhy','');setErr('vdOk','');const w=$('#vdWhy').value.trim();let bad=false;
    if(w.length<5){setErr('vdWhy','Nhập lý do (ít nhất 5 ký tự).');bad=true}if(!$('#vdOk').checked){setErr('vdOk','Tick xác nhận đã hoàn tiền cho khách.');bad=true}
    if(bad)return focusErr();
    if(!sh){$('#mBanner').innerHTML=banner('bad','<b>Chưa có ca trực đang mở.</b> Chưa thể ghi nhận khoản hoàn.');return}
    try{await busy(b,()=>simulate(()=>{s.voided={at:now(),by:curUser().name,reason:w,shift:sh.id,amount:s.paid};if(s.voucher){const v=S.vouchers.find(x=>x.code===s.voucher);if(v&&v.used>0)v.used--}audit('VOID',s.ticket,fmtPlate(s.plate)+' · hoàn '+vnd(s.paid)+' · '+METHOD[s.method]+' · '+w)}));closeModal();toast('Đã hủy biên lai và ghi nhận hoàn '+vnd(s.paid));renderNav();renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
}

/* ====== UI-07 Bảng giá, vé tháng, phụ thu đêm, mã giảm giá ====== */
function rRates(p){
  const edit=p==='full',R=CFG.rates,dis=edit?'':' disabled',N=R.night;
  const f=(id,label,val,hint)=>'<div class="field"><label for="'+id+'">'+label+'</label><input type="text" id="'+id+'" inputmode="numeric" value="'+val+'"'+dis+'>'+errH(id)+(hint?'<div class="hint">'+hint+'</div>':'')+'</div>';
  const g3='<div class="grid3" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">';
  const grp=(k,pre)=>'<h3>'+TYPE[k]+'</h3>'+g3+f(pre+'Hour','Giá mỗi giờ (đ)',nf.format(R[k].hour))+f(pre+'Cap','Trần mỗi 24 giờ (đ)',nf.format(R[k].cap))+f(pre+'Lost','Phí mất vé (đ)',nf.format(R[k].lost))+'</div>';
  $('#main').innerHTML=head('rates')+banner('warn','Toàn bộ giá trên đây là <b>giá mẫu để demo</b>, chưa phải bảng giá của bãi. Cần xác nhận mô hình tính phí thực tế.')+'<div class="grid2"><form class="card" id="rForm" novalidate><h2>Bảng giá đang áp dụng</h2><div id="rBanner"></div>'+grp('car','rc')+grp('moto','rm')
   +'<h3>Chung</h3>'+f('rGrace','Thời gian miễn phí (phút)',R.grace,'Từ 0 đến 60 phút.')
   +'<h3>Phụ thu đêm (22:00 đến 06:00)</h3><label class="opt" style="margin-bottom:10px"><input type="checkbox" id="rnOn"'+(N.on?' checked':'')+dis+'><span><b>Bật phụ thu đêm</b><small>Mỗi đêm xe còn trong bãi qua khung giờ này cộng một khoản cố định, không bị trần ngày giới hạn.</small></span></label>'+g3+f('rnCar','Ô tô (đ/đêm)',nf.format(N.car))+f('rnMoto','Xe máy (đ/đêm)',nf.format(N.moto))+'</div>'
   +'<h3>Giá vé tháng (30 ngày)</h3>'+g3+f('rpCar','Ô tô (đ/tháng)',nf.format(R.pass.car))+f('rpMoto','Xe máy (đ/tháng)',nf.format(R.pass.moto))+'</div>'
   +(edit?'<button class="btn primary" type="submit" id="rSave" style="margin-top:6px">Lưu bảng giá</button><p class="muted" style="margin-bottom:0">Giá mới chỉ áp dụng cho lần thu phí sau khi lưu. Lượt đã thu không đổi.</p>':'<p class="muted" style="margin-bottom:0">Chỉ người có quyền sửa bảng giá (mặc định Quản lý bãi) được lưu thay đổi. Vai trò hiện tại chỉ xem.</p>')+'</form>'
   +'<div class="card"><h2>Thử tính phí</h2><p class="muted">Dùng bảng giá đang lưu: tính theo giờ, làm tròn lên, có trần mỗi 24 giờ, cộng phụ thu đêm nếu bật.</p><div class="grid3" style="grid-template-columns:repeat(auto-fit,minmax(100px,1fr))"><div class="field"><label for="cT">Loại xe</label><select id="cT"><option value="car">Ô tô</option><option value="moto">Xe máy</option></select></div><div class="field"><label for="cS">Giờ vào (0–23)</label><input type="text" id="cS" inputmode="numeric" value="8"></div><div class="field"><label for="cH">Đỗ (giờ)</label><input type="text" id="cH" inputmode="numeric" value="3"></div><div class="field"><label for="cM">Đỗ (phút)</label><input type="text" id="cM" inputmode="numeric" value="0"></div></div><div id="cOut" class="tile"></div></div></div>'
   +'<div class="card" style="margin-top:16px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Mã giảm giá</h2>'+(edit?'<button class="btn primary" type="button" id="vAdd">Thêm mã</button>':'')+'</div><p class="muted">Áp dụng ở màn hình Xe ra, chỉ giảm phí đỗ xe (không giảm phí mất vé), không dùng cùng miễn phí. Mã và mức giảm ở đây là dữ liệu mẫu.</p><div id="vTable"></div></div>';
  const calc=()=>{const h=num($('#cH').value),m=num($('#cM').value),st=num($('#cS').value),el=$('#cOut');if(isNaN(h)||isNaN(m)||isNaN(st)||st>23){el.innerHTML='<div class="k">Phí</div><div class="s">Nhập giờ vào từ 0 đến 23, giờ và phút đỗ là số nguyên không âm.</div>';return}const a=new Date();a.setHours(st,0,0,0);const dur=(h*60+m)*60000,fe=calcFee($('#cT').value,a.getTime(),a.getTime()+dur);el.innerHTML='<div class="k">Phí cho '+fmtDur(h*60+m)+' (vào '+pad(st)+':00)</div><div class="v">'+vnd(fe.fee)+'</div><div class="s">'+fe.detail+'</div>'};
  ['cT','cS','cH','cM'].forEach(i=>$('#'+i).oninput=calc);calc();
  drawVouchers(edit);
  if(edit)$('#vAdd').onclick=voucherModal;
  if(!edit)return;
  $('#rForm').onsubmit=async e=>{
    e.preventDefault();const ids=['rcHour','rcCap','rcLost','rmHour','rmCap','rmLost','rGrace','rnCar','rnMoto','rpCar','rpMoto'];ids.forEach(i=>setErr(i,''));$('#rBanner').innerHTML='';
    const v={};ids.forEach(i=>v[i]=num($('#'+i).value));let bad=false;
    ids.forEach(i=>{const lim=i.startsWith('rp')?100000000:10000000;if(isNaN(v[i])||v[i]>lim){setErr(i,'Nhập số nguyên từ 0 đến '+nf.format(lim)+'.');bad=true}});
    if(!bad){[['rc','car'],['rm','moto']].forEach(([x])=>{if(v[x+'Hour']<1){setErr(x+'Hour','Giá mỗi giờ phải lớn hơn 0.');bad=true}else if(v[x+'Cap']<v[x+'Hour']){setErr(x+'Cap','Trần ngày phải từ giá mỗi giờ trở lên.');bad=true}});if(v.rGrace>60){setErr('rGrace','Tối đa 60 phút.');bad=true}
      if(v.rnCar>1000000){setErr('rnCar','Phụ thu đêm tối đa 1.000.000 đ.');bad=true}if(v.rnMoto>1000000){setErr('rnMoto','Phụ thu đêm tối đa 1.000.000 đ.');bad=true}
      if(v.rpCar<1000){setErr('rpCar','Giá vé tháng từ 1.000 đ trở lên.');bad=true}if(v.rpMoto<1000){setErr('rpMoto','Giá vé tháng từ 1.000 đ trở lên.');bad=true}}
    if(bad)return focusErr();
    const nr={car:{hour:v.rcHour,cap:v.rcCap,lost:v.rcLost},moto:{hour:v.rmHour,cap:v.rmCap,lost:v.rmLost},grace:v.rGrace,night:{on:$('#rnOn').checked,car:v.rnCar,moto:v.rnMoto},pass:{car:v.rpCar,moto:v.rpMoto}};
    if(JSON.stringify(nr)===JSON.stringify(CFG.rates)){$('#rBanner').innerHTML=banner('info','Không có thay đổi để lưu.');return}
    try{await busy($('#rSave'),()=>simulate(()=>{const o=CFG.rates;audit('RATE_UPDATE','Bảng giá','Ô tô '+vnd(o.car.hour)+'/giờ → '+vnd(nr.car.hour)+'/giờ; xe máy '+vnd(o.moto.hour)+'/giờ → '+vnd(nr.moto.hour)+'/giờ; miễn phí '+o.grace+' → '+nr.grace+' phút; phụ thu đêm '+(o.night.on?'bật':'tắt')+' → '+(nr.night.on?'bật':'tắt')+'; vé tháng ô tô '+vnd(nr.pass.car)+', xe máy '+vnd(nr.pass.moto));CFG.rates=nr}));toast('Đã lưu bảng giá. Áp dụng cho lần thu phí tiếp theo.');rRates(p)}
    catch(err){$('#rBanner').innerHTML=banner('bad','<b>Chưa lưu.</b> '+NETMSG)}
  };
}
function vcState(v){return !v.active?['mute','Đã tắt']:v.until<now()?['bad','Hết hạn']:v.used>=v.limit?['warn','Hết lượt']:['ok','Đang dùng']}
function drawVouchers(edit){
  $('#vTable').innerHTML='<div class="tw"><table><thead><tr><th>Mã</th><th>Ưu đãi</th><th>Hiệu lực đến</th><th class="num">Đã dùng / giới hạn</th><th>Trạng thái</th>'+(edit?'<th>Thao tác</th>':'')+'</tr></thead><tbody>'+S.vouchers.map(v=>{const st=vcState(v);return '<tr><td class="mono"><b>'+esc(v.code)+'</b></td><td>'+vcDesc(v)+'</td><td>'+fmtDay(v.until)+'</td><td class="num">'+v.used+' / '+v.limit+'</td><td><span class="tag '+st[0]+'">'+st[1]+'</span></td>'+(edit?'<td><button class="btn sm" type="button" data-vt="'+v.code+'">'+(v.active?'Tắt mã':'Bật mã')+'</button></td>':'')+'</tr>'}).join('')+'</tbody></table></div>';
  $$('[data-vt]').forEach(b=>b.onclick=async()=>{const v=S.vouchers.find(x=>x.code===b.dataset.vt);try{await busy(b,()=>simulate(()=>{v.active=!v.active;audit('VOUCHER_TOGGLE',v.code,v.active?'Bật':'Tắt')}));toast((v.active?'Đã bật ':'Đã tắt ')+v.code);drawVouchers(edit)}catch(e){toast('Chưa lưu được (mất kết nối mô phỏng)','bad')}});
}
function voucherModal(){
  modal({title:'Thêm mã giảm giá',body:'<div id="mBanner"></div><div class="field"><label for="vcCode">Mã *</label><input type="text" id="vcCode" autocomplete="off" autocapitalize="characters">'+errH('vcCode')+'<div class="hint">3 đến 12 ký tự chữ hoa hoặc số, không trùng mã đã có.</div></div><div class="field"><label for="vcKind">Loại ưu đãi</label><select id="vcKind"><option value="percent">Giảm theo phần trăm</option><option value="fixed">Giảm số tiền cố định</option><option value="hours">Miễn số giờ đầu</option></select></div><div class="field"><label for="vcVal" id="vcValL">Phần trăm giảm *</label><input type="text" id="vcVal" inputmode="numeric" autocomplete="off">'+errH('vcVal')+'</div><div class="field"><label for="vcUntil">Hiệu lực đến ngày *</label><input type="date" id="vcUntil">'+errH('vcUntil')+'</div><div class="field"><label for="vcLim">Số lượt dùng tối đa *</label><input type="text" id="vcLim" inputmode="numeric" value="100" autocomplete="off">'+errH('vcLim')+'</div>',
   actions:[{label:'Hủy'},{label:'Thêm mã',kind:'primary',onClick:async b=>{
    ['vcCode','vcVal','vcUntil','vcLim'].forEach(i=>setErr(i,''));const c=$('#vcCode').value.trim().toUpperCase(),k=$('#vcKind').value,val=num($('#vcVal').value),lim=num($('#vcLim').value),ud=$('#vcUntil').value;let bad=false;
    if(!/^[A-Z0-9]{3,12}$/.test(c)){setErr('vcCode','Mã gồm 3 đến 12 ký tự chữ hoa hoặc số.');bad=true}else if(S.vouchers.some(x=>x.code===c)){setErr('vcCode','Mã này đã có.');bad=true}
    const rg={percent:[1,100,'Phần trăm từ 1 đến 100.'],fixed:[1000,1000000,'Số tiền từ 1.000 đến 1.000.000 đ.'],hours:[1,24,'Số giờ từ 1 đến 24.']}[k];
    if(isNaN(val)||val<rg[0]||val>rg[1]){setErr('vcVal',rg[2]);bad=true}
    if(!ud){setErr('vcUntil','Chọn ngày hết hạn.');bad=true}else if(eod(new Date(ud+'T12:00:00').getTime())<now()){setErr('vcUntil','Ngày hết hạn phải từ hôm nay trở đi.');bad=true}
    if(isNaN(lim)||lim<1||lim>10000){setErr('vcLim','Số lượt từ 1 đến 10.000.');bad=true}
    if(bad)return focusErr();
    try{await busy(b,()=>simulate(()=>{S.vouchers.push({code:c,kind:k,value:val,until:eod(new Date(ud+'T12:00:00').getTime()),limit:lim,used:0,active:true});audit('VOUCHER_ADD',c,vcDesc({kind:k,value:val})+' · đến '+fmtDay(new Date(ud+'T12:00:00').getTime())+' · tối đa '+lim+' lượt')}));closeModal();toast('Đã thêm mã '+c);drawVouchers(true)}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
  $('#vcKind').onchange=e=>{$('#vcValL').textContent={percent:'Phần trăm giảm *',fixed:'Số tiền giảm (đ) *',hours:'Số giờ miễn *'}[e.target.value]};
}

/* ====== UI-14 Khu bãi và chỗ đỗ ====== */
const maxOcc=z=>inLot().filter(s=>s.zone===z.id).reduce((a,s)=>Math.max(a,parseInt(s.slot.split('-')[1],10)||0),0);
function rZones(p){
  const mg=p==='full',inn=inLot();
  $('#main').innerHTML=head('zones',mg?'<button class="btn primary" type="button" id="zAdd">Thêm khu</button>':'')
   +banner('info','Khu bãi theo loại xe. Khu <b>không xóa được</b> (còn lịch sử), chỉ đóng khi không còn xe. Chỗ hỏng không nhận xe và không tính vào sức chứa. Số liệu là dữ liệu mẫu.')
   +'<div class="tw"><table><thead><tr><th>Khu</th><th>Loại xe</th><th class="num">Sức chứa</th><th class="num">Chỗ hỏng</th><th class="num">Đang đỗ</th><th class="num">Còn trống</th><th>Trạng thái</th>'+(mg?'<th>Thao tác</th>':'')+'</tr></thead><tbody>'
   +CFG.zones.map(z=>{const o=inn.filter(s=>s.zone===z.id).length;return '<tr><td><b>'+esc(z.name)+'</b> <span class="mono muted">'+z.id+'</span></td><td>'+TYPE[z.type]+'</td><td class="num">'+z.cap+'</td><td class="num">'+z.broken.length+'</td><td class="num">'+o+'</td><td class="num">'+(z.open?Math.max(0,zcap(z)-o):'—')+'</td><td>'+(z.open?'<span class="tag ok">Đang mở</span>':'<span class="tag mute">Đã đóng</span>')+'</td>'
     +(mg?'<td><div class="row"><button class="btn sm" type="button" data-za="edit" data-id="'+z.id+'">Sửa</button><button class="btn sm" type="button" data-za="slots" data-id="'+z.id+'"'+(z.open?'':' disabled')+'>Chỗ hỏng</button><button class="btn sm" type="button" data-za="tog" data-id="'+z.id+'">'+(z.open?'Đóng khu':'Mở lại')+'</button></div></td>':'')+'</tr>'}).join('')+'</tbody></table></div>'
   +'<div class="card" style="margin-top:16px;max-width:560px"><h2>Ngưỡng cảnh báo</h2><form id="wForm" novalidate><div class="field"><label for="wFree">Cảnh báo khi một khu còn từ … chỗ trở xuống</label><input type="text" id="wFree" inputmode="numeric" value="'+CFG.warnFree+'"'+(mg?'':' disabled')+'>'+errH('wFree')+'<div class="hint">Từ 0 đến 20. Hiện ở màn hình Tổng quan. Ngưỡng xe đỗ lâu cố định 24 giờ (giá trị mẫu).</div></div>'+(mg?'<button class="btn" type="submit" id="wSave">Lưu ngưỡng</button>':'')+'</form></div>';
  if(!mg)return;
  $('#zAdd').onclick=zoneAddModal;
  $$('[data-za]').forEach(b=>b.onclick=()=>{const z=CFG.zones.find(x=>x.id===b.dataset.id),a=b.dataset.za;a==='edit'?zoneEditModal(z):a==='slots'?slotsModal(z):zoneToggle(z)});
  $('#wForm').onsubmit=async e=>{e.preventDefault();setErr('wFree','');const v=num($('#wFree').value);if(isNaN(v)||v>20){setErr('wFree','Nhập số nguyên từ 0 đến 20.');return focusErr()}
    if(v===CFG.warnFree){toast('Không có thay đổi để lưu');return}
    try{await busy($('#wSave'),()=>simulate(()=>{audit('SETTINGS_UPDATE','Ngưỡng cảnh báo','Còn ≤ '+CFG.warnFree+' chỗ → ≤ '+v+' chỗ');CFG.warnFree=v}));toast('Đã lưu ngưỡng cảnh báo');rZones(p)}catch(err){toast('Chưa lưu được (mất kết nối mô phỏng)','bad')}};
}
function zoneAddModal(){
  const used=new Set(CFG.zones.map(z=>z.id)),id='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find(c=>!used.has(c));
  if(!id){toast('Đã dùng hết mã khu A–Z.','bad');return}
  modal({title:'Thêm khu mới',body:'<div id="mBanner"></div><div class="field"><span class="lab">Loại xe *</span><div class="opts"><label class="opt"><input type="radio" name="zaT" value="car" checked><span><b>Ô tô</b></span></label><label class="opt"><input type="radio" name="zaT" value="moto"><span><b>Xe máy</b></span></label></div></div><div class="field"><label for="zaName">Tên khu *</label><input type="text" id="zaName" autocomplete="off" value="Khu '+id+' · Ô tô">'+errH('zaName')+'<div class="hint">3 đến 40 ký tự, không trùng tên đã có. Mã khu: '+id+'.</div></div><div class="grid3" style="grid-template-columns:1fr 1fr"><div class="field"><label for="zaCap">Sức chứa *</label><input type="text" id="zaCap" inputmode="numeric" value="20">'+errH('zaCap')+'</div><div class="field"><label for="zaCols">Số cột sơ đồ *</label><input type="text" id="zaCols" inputmode="numeric" value="8">'+errH('zaCols')+'</div></div>',
   actions:[{label:'Hủy'},{label:'Thêm khu',kind:'primary',onClick:async b=>{
    ['zaName','zaCap','zaCols'].forEach(i=>setErr(i,''));const n=$('#zaName').value.trim().replace(/\s+/g,' '),cap=num($('#zaCap').value),cols=num($('#zaCols').value),type=$('input[name=zaT]:checked').value;let bad=false;
    if(n.length<3||n.length>40){setErr('zaName','Tên khu từ 3 đến 40 ký tự.');bad=true}else if(CFG.zones.some(z=>z.name.toLowerCase()===n.toLowerCase())){setErr('zaName','Tên khu này đã có.');bad=true}
    if(isNaN(cap)||cap<1||cap>200){setErr('zaCap','Sức chứa từ 1 đến 200.');bad=true}if(isNaN(cols)||cols<4||cols>20){setErr('zaCols','Số cột từ 4 đến 20.');bad=true}
    if(bad)return focusErr();
    try{await busy(b,()=>simulate(()=>{CFG.zones.push({id,name:n,type,cap,cols,open:true,broken:[]});audit('ZONE_ADD','Khu '+id,n+' · '+TYPE[type]+' · '+cap+' chỗ')}));closeModal();toast('Đã thêm '+n);renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
  $$('input[name=zaT]').forEach(r=>r.onchange=()=>{const v=$('#zaName').value;if(/^Khu [A-Z] · (Ô tô|Xe máy)$/.test(v))$('#zaName').value='Khu '+id+' · '+(r.value==='car'?'Ô tô':'Xe máy')});
}
function zoneEditModal(z){
  const mo=maxOcc(z);
  modal({title:'Sửa '+z.name,body:'<div id="mBanner"></div><div class="field"><label for="zeName">Tên khu *</label><input type="text" id="zeName" autocomplete="off" value="'+esc(z.name)+'">'+errH('zeName')+'</div><div class="grid3" style="grid-template-columns:1fr 1fr"><div class="field"><label for="zeCap">Sức chứa *</label><input type="text" id="zeCap" inputmode="numeric" value="'+z.cap+'">'+errH('zeCap')+'<div class="hint">'+(mo?'Không nhỏ hơn '+mo+' (ô số '+mo+' đang có xe).':'Từ 1 đến 200.')+'</div></div><div class="field"><label for="zeCols">Số cột sơ đồ *</label><input type="text" id="zeCols" inputmode="numeric" value="'+z.cols+'">'+errH('zeCols')+'</div></div><p class="muted">Loại xe ('+TYPE[z.type]+') không đổi được sau khi tạo.</p>',
   actions:[{label:'Hủy'},{label:'Lưu',kind:'primary',onClick:async b=>{
    ['zeName','zeCap','zeCols'].forEach(i=>setErr(i,''));const n=$('#zeName').value.trim().replace(/\s+/g,' '),cap=num($('#zeCap').value),cols=num($('#zeCols').value);let bad=false;
    if(n.length<3||n.length>40){setErr('zeName','Tên khu từ 3 đến 40 ký tự.');bad=true}else if(CFG.zones.some(x=>x.id!==z.id&&x.name.toLowerCase()===n.toLowerCase())){setErr('zeName','Tên khu này đã có.');bad=true}
    if(isNaN(cap)||cap<1||cap>200){setErr('zeCap','Sức chứa từ 1 đến 200.');bad=true}else if(cap<mo){setErr('zeCap','Ô số '+mo+' đang có xe, sức chứa không được nhỏ hơn '+mo+'.');bad=true}
    if(isNaN(cols)||cols<4||cols>20){setErr('zeCols','Số cột từ 4 đến 20.');bad=true}
    if(bad)return focusErr();
    if(n===z.name&&cap===z.cap&&cols===z.cols){$('#mBanner').innerHTML=banner('info','Không có thay đổi để lưu.');return}
    try{await busy(b,()=>simulate(()=>{const d=[];if(n!==z.name)d.push('tên '+z.name+' → '+n);if(cap!==z.cap)d.push('sức chứa '+z.cap+' → '+cap);if(cols!==z.cols)d.push('cột '+z.cols+' → '+cols);z.name=n;z.cap=cap;z.cols=cols;z.broken=z.broken.filter(x=>x<=cap);audit('ZONE_UPDATE','Khu '+z.id,d.join('; '))}));closeModal();toast('Đã lưu khu '+z.id);renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
}
function slotsModal(z){
  const occ=new Set(inLot().filter(s=>s.zone===z.id).map(s=>parseInt(s.slot.split('-')[1],10))),draft=new Set(z.broken);
  const grid=()=>{const c=[];for(let n=1;n<=z.cap;n++){const bk=draft.has(n);c.push(occ.has(n)?'<div class="slot occ" title="Đang có xe">'+pad(n)+vehSvg(z.type,z.id+n)+'</div>':'<button type="button" class="slot '+(bk?'broken':'free')+'" data-n="'+n+'" aria-pressed="'+bk+'">'+pad(n)+'<span>'+(bk?'hỏng':'tốt')+'</span></button>')}
    $('#szGrid').innerHTML=lotHTML(z,c);$('#szInfo').textContent='Đang chọn '+draft.size+' ô hỏng. Sức chứa sau khi lưu: '+(z.cap-draft.size)+'.';$$('#szGrid [data-n]').forEach(b=>b.onclick=()=>{const n=+b.dataset.n;draft.has(n)?draft.delete(n):draft.add(n);grid()})};
  modal({title:'Chỗ hỏng · '+z.name,wide:true,body:'<div id="mBanner"></div><p class="muted">Bấm ô để đánh dấu hỏng hoặc bỏ đánh dấu. Ô đang có xe không đánh dấu được. Ô hỏng không nhận xe mới.</p><div id="szGrid"></div><p id="szInfo" style="margin-top:10px;font-weight:600"></p>',
   actions:[{label:'Hủy'},{label:'Lưu',kind:'primary',onClick:async b=>{
    const nb=[...draft].sort((a,c)=>a-c);if(JSON.stringify(nb)===JSON.stringify(z.broken)){$('#mBanner').innerHTML=banner('info','Không có thay đổi để lưu.');return}
    try{await busy(b,()=>simulate(()=>{z.broken=nb;audit('SLOT_UPDATE','Khu '+z.id,nb.length?'Ô hỏng: '+nb.join(', '):'Không còn ô hỏng')}));closeModal();toast('Đã lưu chỗ hỏng của khu '+z.id);renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
  grid();
}
function zoneToggle(z){
  const n=inLot().filter(s=>s.zone===z.id).length;
  if(z.open&&n){toast('Khu '+z.id+' còn '+n+' xe. Chờ xe ra hết rồi mới đóng được.','bad');return}
  const last=z.open&&zonesOf(z.type).length===1;
  modal({title:z.open?'Đóng '+z.name+'?':'Mở lại '+z.name+'?',body:'<div id="mBanner"></div><p>'+(z.open?'Khu đóng sẽ không nhận xe mới và không tính vào sức chứa.':'Khu sẽ nhận xe trở lại.')+'</p>'+(last?banner('warn','Đây là khu đang mở duy nhất của '+TYPE[z.type]+'. Sau khi đóng, cổng không ghi nhận được loại xe này.'):''),
   actions:[{label:'Hủy'},{label:z.open?'Đóng khu':'Mở khu',kind:z.open?'danger':'primary',onClick:async b=>{
    try{await busy(b,()=>simulate(()=>{z.open=!z.open;audit('ZONE_UPDATE','Khu '+z.id,z.open?'Mở lại':'Đóng khu')}));closeModal();toast(z.open?'Đã mở lại '+z.name:'Đã đóng '+z.name);renderNav();renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
}

/* ====== Vai trò tự tạo (UI-11) ====== */
function roleAddModal(){
  modal({title:'Thêm vai trò',body:'<div id="mBanner"></div><div class="field"><label for="raName">Tên vai trò *</label><input type="text" id="raName" autocomplete="off">'+errH('raName')+'<div class="hint">3 đến 30 ký tự, không trùng vai trò đã có.</div></div><div class="field"><label for="raFrom">Sao chép quyền từ</label><select id="raFrom">'+roleOpts('gate')+'</select><div class="hint">Sau đó chỉnh quyền ở ma trận và bấm Lưu.</div></div>',
   actions:[{label:'Hủy'},{label:'Thêm vai trò',kind:'primary',onClick:async b=>{
    setErr('raName','');const n=$('#raName').value.trim().replace(/\s+/g,' '),from=$('#raFrom').value;
    if(n.length<3||n.length>30){setErr('raName','Tên vai trò từ 3 đến 30 ký tự.');return focusErr()}
    if(ROLE_KEYS.some(k=>ROLES[k].name.toLowerCase()===n.toLowerCase())){setErr('raName','Tên vai trò này đã có.');return focusErr()}
    try{await busy(b,()=>simulate(()=>{const key='c'+(S.roleSeq++);S.customRoles.push({key,name:n,from});S.matrix[key]=clone(S.matrix[from]);if(UI.users.draft)UI.users.draft[key]=clone(S.matrix[key]);syncRoles();audit('ROLE_ADD',n,'Sao chép quyền từ '+ROLES[from].name)}));closeModal();toast('Đã thêm vai trò '+n);renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
}
function roleDelModal(){
  const opts=S.customRoles.map(r=>'<option value="'+r.key+'">'+esc(r.name)+'</option>').join('');
  modal({title:'Xóa vai trò đã tạo',body:'<div id="mBanner"></div><div class="field"><label for="rdRole">Vai trò *</label><select id="rdRole">'+opts+'</select>'+errH('rdRole')+'<div class="hint">Chỉ xóa được vai trò chưa có người dùng và chưa từng xuất hiện trong nhật ký. Ba vai trò gốc không xóa được.</div></div>',
   actions:[{label:'Hủy'},{label:'Xóa vai trò',kind:'danger',onClick:async b=>{
    setErr('rdRole','');const k=$('#rdRole').value,r=S.customRoles.find(x=>x.key===k),nu=S.users.filter(u=>u.role===k).length;
    if(nu){setErr('rdRole','Còn '+nu+' người dùng đang giữ vai trò này. Đổi vai trò của họ trước.');return focusErr()}
    if(S.audit.some(a=>a.role===k)){setErr('rdRole','Vai trò này đã có trong nhật ký thao tác nên không xóa được (để giữ lịch sử).');return focusErr()}
    try{await busy(b,()=>simulate(()=>{S.customRoles=S.customRoles.filter(x=>x.key!==k);delete S.matrix[k];if(UI.users.draft)delete UI.users.draft[k];syncRoles();audit('ROLE_DEL',r.name,'Xóa vai trò')}));closeModal();toast('Đã xóa vai trò '+r.name);renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
}
