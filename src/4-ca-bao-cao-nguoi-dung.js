
/* ====== UI-05 Ca trực và đối soát ====== */
const diffTag=d=>d===0?'<span class="tag ok">Khớp</span>':'<span class="tag bad">'+(d>0?'Thừa ':'Thiếu ')+vnd(Math.abs(d))+'</span>';
function rShift(p){
  const sup=can('shift.manage'),sh=curShift();let cur;
  if(sh){const t=shiftTotals(sh);
    cur='<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Ca đang mở · '+sh.id+'</h2><span class="tag ok">Đang mở</span></div><dl class="kv" style="margin:12px 0"><dt>Nhân viên trực</dt><dd>'+esc(sh.user)+'</dd><dt>Mở lúc</dt><dd>'+fmtDT(sh.openAt)+'</dd><dt>Tiền đầu ca</dt><dd>'+vnd(sh.float)+'</dd><dt>Lượt vào / ra</dt><dd>'+t.ins+' / '+t.outs+'</dd><dt>Thu tiền mặt</dt><dd>'+vnd(t.cash)+'</dd><dt>Thu chuyển khoản</dt><dd>'+vnd(t.transfer)+'</dd>'+(t.passN?'<dt>Trong đó bán vé tháng</dt><dd>'+t.passN+' lượt · tiền mặt '+vnd(t.passCash)+' · chuyển khoản '+vnd(t.passTr)+'</dd>':'')+(t.refN?'<dt>Đã trừ hoàn tiền</dt><dd>'+t.refN+' biên lai · tiền mặt '+vnd(t.refundCash)+' · chuyển khoản '+vnd(t.refundTr)+'</dd>':'')+'<dt>Phí được miễn</dt><dd>'+vnd(t.waived)+'</dd><dt>Lượt mất vé</dt><dd>'+t.lost+'</dd><dt>Tiền mặt dự kiến trong két</dt><dd><b>'+vnd(t.expected)+'</b> <span class="muted">= tiền đầu ca + thu tiền mặt</span></dd></dl>'
     +(sup?'<button class="btn primary" type="button" id="closeSh">Đóng ca và đối soát</button>':'<button class="btn" type="button" disabled>Đóng ca và đối soát</button><p class="muted" style="margin:8px 0 0">Bạn chưa có quyền mở, đóng ca (mặc định chỉ Giám sát ca). Đăng xuất và đăng nhập bằng tài khoản Giám sát ca để thử.</p>')+'</div>';
  }else cur='<div class="card">'+empty('Chưa có ca đang mở','Cổng không ghi nhận được xe vào/ra khi chưa mở ca.',sup?'<br><br><button class="btn primary" type="button" id="openSh">Mở ca mới</button>':'<br><br><span class="muted">Bạn chưa có quyền mở ca.</span>')+'</div>';
  const hist=S.shifts.filter(s=>s.status==='closed').sort((a,b)=>b.closeAt-a.closeAt);
  $('#main').innerHTML=head('shift')+'<div class="grid2">'+cur+'<div class="card"><h2>Quy tắc đối soát (đề xuất)</h2><ul class="steps"><li>Tiền mặt dự kiến = tiền đầu ca + tiền mặt đã thu trong ca.</li><li>Chuyển khoản và phí miễn không nằm trong két, chỉ hiện để đối chiếu.</li><li>Nếu tiền đếm được khác dự kiến, bắt buộc ghi chú.</li><li>Xe còn trong bãi khi đóng ca được chuyển sang ca sau.</li></ul><p class="muted">Ai mở, ai đóng, ai đếm tiền và có cần người thứ hai xác nhận hay không: cần xác nhận.</p></div></div>'
   +'<h2 style="margin:22px 0 10px;font-size:24px">Lịch sử ca</h2>'+(hist.length?'<div class="tw"><table><thead><tr><th>Ca</th><th>Nhân viên</th><th>Mở</th><th>Đóng</th><th class="num">Dự kiến</th><th class="num">Đếm được</th><th>Chênh lệch</th><th>Ghi chú</th></tr></thead><tbody>'+hist.map(h=>'<tr><td class="mono">'+h.id+'</td><td>'+esc(h.user)+'</td><td>'+fmtDT(h.openAt)+'</td><td>'+fmtDT(h.closeAt)+'</td><td class="num">'+vnd(h.expected)+'</td><td class="num">'+vnd(h.counted)+'</td><td>'+diffTag(h.diff)+'</td><td>'+esc(h.note)+'</td></tr>').join('')+'</tbody></table></div>':empty('Chưa có ca nào đã đóng',''));
  const c=$('#closeSh');if(c)c.onclick=()=>closeShiftModal(sh);const o=$('#openSh');if(o)o.onclick=openShiftModal;
}
function shiftStaffOpts(){const cu=curUser(),a=S.users.filter(u=>u.active&&canIn(S.matrix,u.role,'in.create'));return a.map(u=>'<option'+(u.id===cu.id?' selected':'')+'>'+esc(u.name)+'</option>').join('')||'<option>'+esc(cu.name)+'</option>'}
function openShiftModal(){
  modal({title:'Mở ca trực',body:'<div id="mBanner"></div><div class="field"><label for="osUser">Nhân viên trực cổng *</label><select id="osUser">'+shiftStaffOpts()+'</select></div><div class="field"><label for="osFloat">Tiền đầu ca (đ) *</label><input type="text" id="osFloat" inputmode="numeric" value="500.000" autocomplete="off">'+errH('osFloat')+'<div class="hint">Tiền lẻ để thối. Tối đa 5.000.000 đ.</div></div>',
   actions:[{label:'Hủy'},{label:'Mở ca',kind:'primary',onClick:async b=>{
    setErr('osFloat','');const f=num($('#osFloat').value);
    if(isNaN(f)||f>5000000){setErr('osFloat','Nhập số tiền hợp lệ từ 0 đến 5.000.000 đ.');return focusErr()}
    if(curShift()){$('#mBanner').innerHTML=banner('bad','Đã có một ca đang mở.');return}
    try{await busy(b,()=>simulate(()=>{const k='CA-'+dayKey(now())+'-',id=k+(S.shifts.filter(x=>x.id.startsWith(k)).length+1);S.shifts.push({id,user:$('#osUser').value,openedBy:curUser().name,openAt:now(),closeAt:null,float:f,status:'open'});audit('SHIFT_OPEN',id,$('#osUser').value+' trực · tiền đầu ca '+vnd(f))}));closeModal();toast('Đã mở ca');renderChrome();renderNav();renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
}
function closeShiftModal(sh){
  const t=shiftTotals(sh),left=inLot().length;
  modal({title:'Đóng ca '+sh.id,body:'<div id="mBanner"></div><dl class="kv" style="margin-bottom:12px"><dt>Tiền đầu ca</dt><dd>'+vnd(sh.float)+'</dd><dt>Thu tiền mặt</dt><dd>'+vnd(t.cash)+'</dd><dt>Dự kiến trong két</dt><dd><b>'+vnd(t.expected)+'</b></dd></dl><div class="field"><label for="csCash">Tiền mặt đếm được (đ) *</label><input type="text" id="csCash" inputmode="numeric" autocomplete="off">'+errH('csCash')+'<div id="csDiff" style="font-weight:600"></div></div><div class="field"><label for="csNote">Ghi chú chênh lệch (bắt buộc nếu lệch)</label><textarea id="csNote"></textarea>'+errH('csNote')+'</div><p class="muted">Còn '+left+' xe đang trong bãi, sẽ chuyển sang ca sau.</p>',
   actions:[{label:'Hủy'},{label:'Đóng ca',kind:'primary',onClick:async b=>{
    setErr('csCash','');setErr('csNote','');const c=num($('#csCash').value),note=$('#csNote').value.trim();
    if(isNaN(c)){setErr('csCash','Nhập số tiền đếm được (số nguyên không âm).');return focusErr()}
    const diff=c-t.expected;
    if(diff!==0&&note.length<5){setErr('csNote','Tiền đếm được lệch '+vnd(Math.abs(diff))+'. Nhập ghi chú giải thích (ít nhất 5 ký tự).');return focusErr()}
    try{await busy(b,()=>simulate(()=>{Object.assign(sh,{status:'closed',closeAt:now(),expected:t.expected,counted:c,diff,note});audit('SHIFT_CLOSE',sh.id,'Dự kiến '+vnd(t.expected)+' · đếm '+vnd(c)+(diff?' · lệch '+vnd(diff):' · khớp'))}));closeModal();toast('Đã đóng ca '+sh.id);renderChrome();renderNav();renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
  $('#csCash').oninput=e=>{setErr('csCash','');const c=num(e.target.value);$('#csDiff').textContent=isNaN(c)?'':c===t.expected?'Khớp với dự kiến':'Chênh lệch: '+(c>t.expected?'thừa ':'thiếu ')+vnd(Math.abs(c-t.expected))};
}

/* ====== UI-06 Báo cáo ====== */
function reportDays(type){
  const n=UI.rep.period==='today'?1:7,days=[];
  for(let i=n-1;i>=0;i--){const d=new Date(now());d.setHours(0,0,0,0);d.setDate(d.getDate()-i);days.push({key:dayKey(d),t:d.getTime(),ins:0,outs:0,cash:0,transfer:0,waived:0})}
  const idx={};days.forEach(d=>idx[d.key]=d);
  S.sessions.forEach(s=>{if(s.status==='cancelled'||(type!=='all'&&s.type!==type))return;
    const a=idx[dayKey(s.inAt)];if(a)a.ins++;
    if(s.status==='out'){const b=idx[dayKey(s.outAt)];if(b){b.outs++;if(s.voided){b.refund=(b.refund||0)+s.paid}else{if(s.method==='cash')b.cash+=s.paid;else if(s.method==='transfer')b.transfer+=s.paid}b.waived+=s.waived}}});
  return days;
}
const sumDays=(days,k)=>days.reduce((a,d)=>a+d[k],0);
const fmtK=v=>v>=1e6?(v/1e6).toFixed(v%1e6?1:0).replace('.',',')+' tr':Math.round(v/1000)+'k';
function rReport(){
  const u=UI.rep;
  $('#main').innerHTML=head('report')+'<div class="filters"><div class="field"><label for="rP">Kỳ báo cáo</label><select id="rP"><option value="today">Hôm nay</option><option value="7d">7 ngày gần nhất</option></select></div><div class="field"><label for="rT">Loại xe</label><select id="rT"><option value="all">Tất cả</option><option value="car">Ô tô</option><option value="moto">Xe máy</option></select></div></div><div id="rBody"></div>';
  $('#rP').value=u.period;$('#rT').value=u.type;
  $('#rP').onchange=e=>{u.period=e.target.value;paintReport(true)};$('#rT').onchange=e=>{u.type=e.target.value;paintReport(true)};
  paintReport(true);
  exportBtn(()=>{const days=reportDays(u.type);return{name:'bao-cao',label:'báo cáo theo ngày',head:['Ngày','Lượt vào','Lượt ra','Tiền mặt','Chuyển khoản','Tổng thu','Phí miễn'],rows:days.map(d=>[fmtDay(d.t),d.ins,d.outs,d.cash,d.transfer,d.cash+d.transfer,d.waived]).concat(staffRows(u.type).map(r=>['Nhân viên: '+r.name,'',r.outs,r.cash,r.transfer,r.cash+r.transfer,r.waived]))}});
}
function repExtra(days){
  const keys=days.map(d=>d.key),pays=[].concat(...S.passes.map(p=>p.pays)).filter(y=>keys.includes(dayKey(y.t))),ref=S.sessions.filter(x=>x.voided&&keys.includes(dayKey(x.outAt))),dsc=S.sessions.filter(x=>x.status==='out'&&x.discount&&keys.includes(dayKey(x.outAt)));
  const sm=(a,f)=>a.reduce((t,x)=>t+f(x),0);
  return '<ul class="steps" style="margin:6px 0 12px"><li>Bán vé tháng trong kỳ: <b>'+vnd(sm(pays,y=>y.price))+'</b> ('+pays.length+' lượt). Khoản này <b>không</b> nằm trong Thu thực tế ở trên, nhưng có trong tiền của ca.</li><li>Đã hoàn tiền (hủy biên lai) với xe ra trong kỳ: <b>'+vnd(sm(ref,x=>x.paid))+'</b> ('+ref.length+' biên lai), đã loại khỏi Thu thực tế.</li><li>Giảm giá bằng mã: <b>'+vnd(sm(dsc,x=>x.discount))+'</b> ('+dsc.length+' lượt), đã trừ trong số tiền thu.</li></ul>';
}
function staffRows(type){
  const keys=reportDays(type).map(d=>d.key),m={};
  S.sessions.forEach(s=>{if(s.status!=='out'||s.voided||(type!=='all'&&s.type!==type)||!keys.includes(dayKey(s.outAt)))return;
    const n=s.outBy||'(không rõ)',r=m[n]=m[n]||{name:n,outs:0,cash:0,transfer:0,waived:0,lost:0};r.outs++;if(s.method==='cash')r.cash+=s.paid;else if(s.method==='transfer')r.transfer+=s.paid;r.waived+=s.waived;if(s.lost)r.lost++});
  return Object.values(m).sort((a,b)=>b.cash+b.transfer-a.cash-a.transfer);
}
function paintReport(load){
  const body=$('#rBody');if(!body)return;
  if(load){body.innerHTML='<div class="grid3"><div class="tile"><div class="sk"></div><div class="sk"></div></div><div class="tile"><div class="sk"></div><div class="sk"></div></div><div class="tile"><div class="sk"></div><div class="sk"></div></div></div><div class="sk" style="height:180px;margin-top:16px"></div>';setTimeout(()=>{if(S.view==='report'&&$('#rBody')===body)paintReport(false)},450);return}
  const u=UI.rep,days=reportDays(u.type),tot={ins:sumDays(days,'ins'),outs:sumDays(days,'outs'),cash:sumDays(days,'cash'),transfer:sumDays(days,'transfer'),waived:sumDays(days,'waived')};
  if(!tot.ins&&!tot.outs){body.innerHTML=empty('Chưa có dữ liệu trong kỳ này','Chọn kỳ hoặc loại xe khác.');return}
  const revenue=tot.cash+tot.transfer,max=Math.max(1,...days.map(d=>d.cash+d.transfer)),pw=Math.pow(10,Math.floor(Math.log10(max))),nn=max/pw,nice=(nn<=1?1:nn<=2?2:nn<=5?5:10)*pw,H=165;
  const bars=days.map(d=>{const c=Math.round(d.cash/nice*H),tr=Math.round(d.transfer/nice*H);return '<div class="col" title="'+fmtDay(d.t)+': tiền mặt '+vnd(d.cash)+', chuyển khoản '+vnd(d.transfer)+'"><div class="tot">'+fmtK(d.cash+d.transfer)+'</div><div class="stack"><i style="height:'+c+'px;background:var(--accent)"></i><i style="height:'+tr+'px;background:var(--teal)"></i></div></div>'}).join('');
  const gl=[.5,1].map(f=>'<div class="gl" style="bottom:'+Math.round(f*H)+'px"><span>'+fmtK(nice*f)+'</span></div>').join('');
  const direct=S.sessions.filter(s=>s.status==='out'&&(u.type==='all'||s.type===u.type)&&days.some(d=>d.key===dayKey(s.outAt))).reduce((a,s)=>a+(s.voided?0:s.paid),0);
  const byType=['car','moto'].map(k=>{const d=reportDays(k);return{k,ins:sumDays(d,'ins'),outs:sumDays(d,'outs'),rev:sumDays(d,'cash')+sumDays(d,'transfer'),w:sumDays(d,'waived')}});
  body.innerHTML='<div class="grid3" style="margin-bottom:16px"><div class="tile"><div class="k">Lượt vào</div><div class="v">'+tot.ins+'</div></div><div class="tile"><div class="k">Lượt ra</div><div class="v">'+tot.outs+'</div></div><div class="tile"><div class="k">Thu thực tế</div><div class="v money">'+vnd(revenue)+'</div><div class="s">Tiền mặt '+vnd(tot.cash)+' · Chuyển khoản '+vnd(tot.transfer)+'</div></div><div class="tile"><div class="k">Phí được miễn</div><div class="v money">'+vnd(tot.waived)+'</div><div class="s">Không nằm trong thu thực tế</div></div></div>'
   +'<div class="card" style="margin-bottom:16px"><h2>Thu thực tế theo ngày</h2><div class="bars">'+gl+bars+'</div><div class="xl">'+days.map((d,i)=>'<span>'+fmtDay(d.t)+(i===days.length-1?' (nay)':'')+'</span>').join('')+'</div><div class="legend"><span><i style="background:var(--accent)"></i>Tiền mặt</span><span><i style="background:var(--teal)"></i>Chuyển khoản</span><span>Số trên đầu cột là tổng thu của ngày, đơn vị nghìn đồng (k) hoặc triệu (tr)</span></div></div>'
   +'<div class="tw"><table><thead><tr><th>Ngày</th><th class="num">Lượt vào</th><th class="num">Lượt ra</th><th class="num">Tiền mặt</th><th class="num">Chuyển khoản</th><th class="num">Tổng thu</th><th class="num">Phí miễn</th></tr></thead><tbody>'+days.slice().reverse().map(d=>'<tr><td>'+fmtDay(d.t)+'</td><td class="num">'+d.ins+'</td><td class="num">'+d.outs+'</td><td class="num">'+vnd(d.cash)+'</td><td class="num">'+vnd(d.transfer)+'</td><td class="num"><b>'+vnd(d.cash+d.transfer)+'</b></td><td class="num">'+vnd(d.waived)+'</td></tr>').join('')+'</tbody><tfoot><tr><td>Tổng</td><td class="num">'+tot.ins+'</td><td class="num">'+tot.outs+'</td><td class="num">'+vnd(tot.cash)+'</td><td class="num">'+vnd(tot.transfer)+'</td><td class="num">'+vnd(revenue)+'</td><td class="num">'+vnd(tot.waived)+'</td></tr></tfoot></table></div>'
   +'<p style="margin:10px 0">Đối chiếu: tổng bảng theo ngày '+vnd(revenue)+' và tổng cộng từ danh sách lượt ra '+vnd(direct)+' '+(direct===revenue?'<span class="tag ok">Khớp</span>':'<span class="tag bad">Lệch '+vnd(Math.abs(direct-revenue))+'</span>')+'</p>'
   +repExtra(days)
   +'<h3 style="margin:16px 0 6px">Theo nhân viên thu</h3><div class="tw"><table><thead><tr><th>Nhân viên</th><th class="num">Lượt ra</th><th class="num">Tiền mặt</th><th class="num">Chuyển khoản</th><th class="num">Phí miễn</th><th class="num">Mất vé</th></tr></thead><tbody>'+staffRows(u.type).map(r=>'<tr><td>'+esc(r.name)+'</td><td class="num">'+r.outs+'</td><td class="num">'+vnd(r.cash)+'</td><td class="num">'+vnd(r.transfer)+'</td><td class="num">'+vnd(r.waived)+'</td><td class="num">'+r.lost+'</td></tr>').join('')+'</tbody></table></div>'
   +(u.type==='all'?'<div class="tw" style="margin:12px 0"><table><thead><tr><th>Loại xe</th><th class="num">Lượt vào</th><th class="num">Lượt ra</th><th class="num">Thu thực tế</th><th class="num">Phí miễn</th></tr></thead><tbody>'+byType.map(b=>'<tr><td>'+TYPE[b.k]+'</td><td class="num">'+b.ins+'</td><td class="num">'+b.outs+'</td><td class="num">'+vnd(b.rev)+'</td><td class="num">'+vnd(b.w)+'</td></tr>').join('')+'</tbody></table></div>':'')
   +'<details><summary>Định nghĩa chỉ số (đề xuất, cần xác nhận)</summary><ul class="steps"><li><b>Lượt vào</b>: số lượt có giờ vào trong ngày, không tính lượt đã hủy.</li><li><b>Lượt ra</b>: số lượt có giờ ra trong ngày.</li><li><b>Thu thực tế</b>: tiền mặt + chuyển khoản của các lượt ra trong ngày, gồm cả phí mất vé, không gồm phí được miễn.</li><li><b>Phí được miễn</b>: số tiền lẽ ra phải thu nhưng Giám sát ca đã miễn.</li><li>Ngày tính theo khung 00:00–24:00 của giờ vào hoặc giờ ra. Xe qua đêm tính doanh thu vào ngày ra. Có thể muốn tính theo ca: cần xác nhận.</li><li>Dữ liệu nguồn: các lượt gửi xe trong hệ thống.</li></ul></details>';
}

/* ====== UI-08 Nhật ký ====== */
function rAudit(){
  const u=UI.audit;
  $('#main').innerHTML=head('audit')+'<div class="filters"><div class="field"><label for="aF">Loại thao tác</label><select id="aF"><option value="">Tất cả</option>'+Object.keys(ACT).map(k=>'<option value="'+k+'">'+ACT[k]+'</option>').join('')+'</select></div></div><div id="aT"></div>';
  $('#aF').value=u.act;$('#aF').onchange=e=>{u.act=e.target.value;draw()};
  function draw(){
    const a=S.audit.filter(x=>!u.act||x.act===u.act).sort((x,y)=>y.t-x.t),tot=a.length,sh=a.slice(0,100);
    $('#aT').innerHTML=tot?'<div class="tw"><table><thead><tr><th>Thời điểm</th><th>Người thao tác</th><th>Thao tác</th><th>Đối tượng</th><th>Chi tiết</th></tr></thead><tbody>'+sh.map(x=>'<tr><td>'+fmtDT(x.t)+'</td><td>'+esc(x.user)+'<br><span class="muted">'+(ROLES[x.role]||{name:'Chưa đăng nhập'}).name+'</span></td><td><span class="tag '+(['WAIVE','CANCEL','EDIT_PLATE','RATE_UPDATE','USER_ROLE','USER_LOCK','PERM_UPDATE','VOID','PASS_CANCEL','ZONE_UPDATE','SLOT_UPDATE','ROLE_DEL'].includes(x.act)?'warn':'mute')+'">'+ACT[x.act]+'</span></td><td class="mono">'+esc(x.obj)+'</td><td>'+esc(x.detail)+'</td></tr>').join('')+'</tbody></table></div><p class="muted" style="margin:8px 0">Hiển thị '+sh.length+' / '+tot+' dòng, mới nhất trước. Nhật ký chỉ xem, không sửa hay xóa được.</p>':empty('Chưa có thao tác nào','Thử ghi nhận một xe vào hoặc đổi bảng giá, thao tác sẽ hiện ở đây.');
  }
  draw();
  exportBtn(()=>({name:'nhat-ky',label:'nhật ký thao tác',head:['Thời điểm','Người thao tác','Vai trò','Thao tác','Đối tượng','Chi tiết'],rows:S.audit.filter(x=>!u.act||x.act===u.act).sort((x,y)=>y.t-x.t).map(x=>[fmtDT(x.t),x.user,(ROLES[x.role]||{name:'Chưa đăng nhập'}).name,ACT[x.act]||x.act,x.obj,x.detail])}));
}


/* ====== UI-10 Trợ lý AI (mô phỏng bằng quy tắc) ====== */
function aiAnswer(q){
  const s=q.toLowerCase(),t=now(),ok=S.sessions.filter(x=>x.status!=='cancelled');
  if(/đông|cao điểm|giờ nào/.test(s)){
    const h=Array(24).fill(0),from=t-7*86400e3;ok.filter(x=>x.inAt>=from).forEach(x=>h[new Date(x.inAt).getHours()]++);
    const top=h.map((c,i)=>({c,i})).sort((a,b)=>b.c-a.c).slice(0,3);
    return '<b>Giờ xe vào đông nhất 7 ngày qua:</b><ul class="steps">'+top.map(x=>'<li>'+pad(x.i)+':00–'+pad(x.i+1)+':00: '+x.c+' lượt vào</li>').join('')+'</ul>Gợi ý: cân nhắc tăng nhân viên cổng và xem lại giá giờ cao điểm (Quản lý quyết định).'}
  if(/doanh thu|thu |tiền|so với/.test(s+' ')){
    const day=k=>S.sessions.filter(x=>x.status==='out'&&dayKey(x.outAt)===dayKey(t-k*86400e3)).reduce((a,x)=>a+x.paid,0),a=day(0),b=day(1),d=a-b;
    return '<b>Thu thực tế hôm nay '+vnd(a)+'</b>, hôm qua '+vnd(b)+'. '+(b?(d>=0?'Cao hơn ':'Thấp hơn ')+vnd(Math.abs(d))+' ('+Math.round(Math.abs(d)/b*100)+'%).':'')+' Hôm nay mới tính đến '+fmtTime(t)+', nên so sánh chưa công bằng.'}
  if(/đầy|lấp|trống|chỗ/.test(s)){
    return '<b>Mức lấp đầy hiện tại:</b><ul class="steps">'+CFG.zones.map(z=>{const o=inLot().filter(x=>x.zone===z.id).length;return '<li>'+z.name+': '+o+'/'+z.cap+' ('+Math.round(o/z.cap*100)+'%)</li>'}).join('')+'</ul>'}
  if(/miễn|mất vé/.test(s)){
    const from=t-7*86400e3,o=S.sessions.filter(x=>x.status==='out'&&x.outAt>=from),w=o.filter(x=>x.waived),l=o.filter(x=>x.lost);
    return '<b>7 ngày qua:</b> '+w.length+' lượt được miễn phí (tổng '+vnd(w.reduce((a,x)=>a+x.waived,0))+'), '+l.length+' lượt mất vé trên '+o.length+' lượt ra ('+(o.length?(l.length/o.length*100).toFixed(1):0)+'%).'}
  return 'Trợ lý mới hiểu các câu hỏi về: giờ đông nhất, doanh thu so với hôm qua, mức lấp đầy, miễn phí và mất vé. Thử bấm một câu gợi ý bên trên.'}
function aiExtra(){
  const sum=(a,f)=>a.reduce((x,s)=>x+f(s),0);
  const rows=S.shifts.slice().sort((a,b)=>b.openAt-a.openAt).slice(0,6).map(sh=>{
    const o=S.sessions.filter(x=>x.status==='out'&&x.shiftOut===sh.id),exp=sum(o,x=>x.fee+x.lostFee),got=sum(o,x=>x.paid+x.waived),d=got-exp;
    return '<tr><td class="mono">'+sh.id+'</td><td class="num">'+o.length+'</td><td class="num">'+vnd(exp)+'</td><td class="num">'+vnd(got)+'</td><td>'+(d===0?'<span class="tag ok">Khớp</span>':'<span class="tag warn">Lệch '+vnd(Math.abs(d))+'</span>')+'</td></tr>'}).join('');
  const inn=inLot(),pairs=[];
  for(let i=0;i<inn.length;i++)for(let j=i+1;j<inn.length;j++){const a=inn[i].plate,b=inn[j].plate;if(a.length===b.length){let k=0;for(let n=0;n<a.length;n++)if(a[n]!==b[n])k++;if(k===1)pairs.push([inn[i],inn[j]])}}
  const sim=pairs.length?pairs.slice(0,5).map(p=>'<div class="row" style="margin-bottom:6px">'+plateH(p[0].plate)+plateH(p[1].plate)+'<span class="muted">chỉ khác 1 ký tự, có thể nhập nhầm</span></div>').join(''):'<p class="muted">Không có hai xe nào trong bãi có biển số chỉ khác một ký tự.</p>';
  return '<div class="grid2" style="margin-top:16px"><div class="card"><h2>Đối chiếu doanh thu với lượt ra</h2><p class="muted">Phí lẽ ra phải thu (phí đỗ và phí mất vé của các lượt ra) so với tiền đã thu cộng phí được miễn, theo từng ca.</p><div class="tw"><table><thead><tr><th>Ca</th><th class="num">Lượt ra</th><th class="num">Lẽ ra thu</th><th class="num">Đã thu + miễn</th><th>Kết quả</th></tr></thead><tbody>'+rows+'</tbody></table></div></div><div class="card"><h2>Biển số gần giống và xe bỏ quên</h2>'+sim+'<p class="muted">Xe đỗ từ 24 giờ trở lên xem ở khung Phát hiện bất thường. Đề xuất hủy hoặc sửa do Giám sát ca duyệt.</p></div></div>'
}
function rAI(){
  const sh=curShift(),t=now();
  const qs=['Tuần này giờ nào đông nhất?','Doanh thu hôm nay so với hôm qua thế nào?','Bãi đang đầy bao nhiêu phần trăm?','Có bao nhiêu lượt miễn phí và mất vé?'];
  const cnt={};S.audit.filter(a=>['WAIVE','CANCEL','EDIT_PLATE'].includes(a.act)).forEach(a=>{(cnt[a.user]=cnt[a.user]||{w:0,c:0,e:0});cnt[a.user][a.act==='WAIVE'?'w':a.act==='CANCEL'?'c':'e']++});
  const users=Object.keys(cnt),long=inLot().filter(s=>t-s.inAt>=CFG.longMin*60000),bad=S.shifts.filter(s=>s.status==='closed'&&s.diff!==0),ok7=S.sessions.filter(s=>s.status==='out'&&s.outAt>=t-7*86400e3),lost7=ok7.filter(s=>s.lost).length;
  const find=[];
  users.forEach(u=>{const c=cnt[u],n=c.w+c.c+c.e;find.push([n>=3?'warn':'ok',n>=3?'Nên xem':'Bình thường',u+': '+c.w+' miễn phí, '+c.c+' hủy lượt, '+c.e+' sửa biển số trong nhật ký.'])});
  bad.forEach(s=>find.push(['warn','Nên xem','Ca '+s.id+' lệch '+vnd(Math.abs(s.diff))+' ('+(s.diff<0?'thiếu':'thừa')+'). '+(s.note?esc(s.note):'Chưa có ghi chú.')]));
  if(long.length)find.push(['warn','Nên xem',long.length+' xe đỗ từ 24 giờ trở lên, nên kiểm tra xe bỏ quên hoặc nhập nhầm.']);
  if(ok7.length&&lost7/ok7.length>0.05)find.push(['warn','Nên xem','Tỷ lệ mất vé 7 ngày là '+(lost7/ok7.length*100).toFixed(1)+'%, cao hơn ngưỡng 5%.']);
  if(!find.length)find.push(['ok','Bình thường','Chưa thấy điểm bất thường theo các quy tắc.']);
  let rec='<p class="muted">Chưa có ca đang mở để đối soát.</p>';
  if(sh){const tt=shiftTotals(sh),ss=S.sessions.filter(x=>x.status==='out'&&x.shiftOut===sh.id);
    rec='<dl class="kv" style="margin-bottom:12px"><dt>Tiền mặt dự kiến</dt><dd><b>'+vnd(tt.expected)+'</b></dd><dt>Lượt cần chú ý</dt><dd>'+ss.filter(x=>x.lost).length+' mất vé · '+ss.filter(x=>x.waived).length+' miễn phí · '+ss.filter(x=>x.method==='transfer').length+' chuyển khoản (xác nhận thủ công)</dd></dl><div class="field"><label for="aiCash">Tiền mặt đếm được (đ)</label><input type="text" id="aiCash" inputmode="numeric" autocomplete="off"></div><div id="aiDraft"></div>'}
  $('#main').innerHTML=head('ai',' <span class="tag sim">Mô phỏng AI</span>')+banner('warn','Trợ lý chạy bằng quy tắc tính sẵn, chưa gọi mô hình AI thật. Trợ lý chỉ gợi ý, người dùng luôn là bên quyết định và xác nhận.')
   +'<div class="grid2"><div class="card"><h2>Trợ lý đối soát cuối ca</h2>'+rec+'</div><div class="card"><h2>Phát hiện bất thường</h2>'+find.map(f=>'<div class="row" style="align-items:flex-start;margin-bottom:8px"><span class="tag '+f[0]+'">'+f[1]+'</span><span style="flex:1;min-width:0">'+f[2]+'</span></div>').join('')+'</div></div>'
   +aiExtra()+'<div class="card" style="margin-top:16px"><h2>Hỏi đáp số liệu</h2><div class="row" style="margin-bottom:10px">'+qs.map(q=>'<button class="btn sm" type="button" data-q="'+esc(q)+'">'+q+'</button>').join('')+'</div><form class="row" id="aiForm" style="flex-wrap:nowrap"><input type="text" id="aiQ" autocomplete="off" placeholder="Hỏi bằng tiếng Việt, ví dụ: giờ nào đông nhất?" aria-label="Câu hỏi"><button class="btn primary" type="submit">Hỏi</button></form><div id="aiA" style="margin-top:12px" aria-live="polite"></div></div>'
   +'<p class="muted" style="margin-top:12px">Chưa dựng: nhận diện biển số bằng camera (cần thiết bị, liên quan câu hỏi Q3), dự báo lấp đầy và gợi ý giá, gợi ý xử lý ngoại lệ (phụ thuộc Q5).</p>';
  const ask=q=>{$('#aiA').innerHTML='<div class="banner info"><div><div class="muted" style="font-size:12.5px">Bạn hỏi: '+esc(q)+'</div>'+aiAnswer(q)+'</div></div>'};
  $$('#main [data-q]').forEach(b=>b.onclick=()=>ask(b.dataset.q));
  $('#aiForm').onsubmit=e=>{e.preventDefault();const q=$('#aiQ').value.trim();if(q)ask(q)};
  const c=$('#aiCash');if(c)c.oninput=()=>{
    const v=num(c.value),tt=shiftTotals(sh),ss=S.sessions.filter(x=>x.status==='out'&&x.shiftOut===sh.id),el=$('#aiDraft');
    if(isNaN(v)){el.innerHTML='';return}
    const d=v-tt.expected,l=ss.filter(x=>x.lost),w=ss.filter(x=>x.waived),n=ss.filter(x=>x.method==='transfer').length;
    const draft=d===0?'Tiền đếm được khớp dự kiến '+vnd(tt.expected)+'.':'Tiền đếm được '+vnd(v)+', '+(d<0?'thiếu ':'thừa ')+vnd(Math.abs(d))+' so với dự kiến '+vnd(tt.expected)+'. Trong ca có '+l.length+' lượt mất vé, '+w.length+' lượt miễn phí, '+n+' lượt chuyển khoản. Đề nghị kiểm tra lại tiền thối và các lượt này.';
    el.innerHTML='<div class="lab" style="margin-bottom:4px">Ghi chú nháp để dán khi đóng ca</div><textarea readonly style="min-height:90px">'+esc(draft)+'</textarea>'+(d!==0?'<p class="muted" style="margin:6px 0 0">Nháp này chỉ dựa trên số liệu hệ thống, chưa biết nguyên nhân thật. Giám sát ca cần kiểm tra và sửa trước khi dùng.</p>':'')};
}

/* ====== UI-11 Người dùng và phân quyền ====== */
function rUsers(p){
  const u=UI.users;
  $('#main').innerHTML=head('users')+'<div class="tabs" role="tablist"><button type="button" role="tab" aria-selected="'+(u.tab==='users')+'" data-ut="users">Người dùng ('+S.users.length+')</button><button type="button" role="tab" aria-selected="'+(u.tab==='matrix')+'" data-ut="matrix">Ma trận quyền</button></div><div id="uBody"></div>';
  $$('[data-ut]').forEach(b=>b.onclick=()=>{u.tab=b.dataset.ut;rUsers(p)});
  if(u.tab==='matrix'){if(!u.draft)u.draft=clone(S.matrix);paintMatrix(p==='full')}else paintUsers(p==='full');
}
function paintUsers(mg){
  const me=curUser();
  $('#uBody').innerHTML=banner('info','Muốn xem hệ thống dưới quyền người khác, đăng xuất rồi đăng nhập tài khoản đó; không thể đổi vai trò giữa phiên. Dùng tên giả, không nhập thông tin cá nhân thật.')
   +(mg?reqsHTML()+'<div class="row" style="margin-bottom:10px"><button class="btn primary" type="button" id="uAdd">Thêm người dùng</button></div>':'')
   +'<div class="tw"><table><thead><tr><th>Tên</th><th>Tài khoản</th><th>Vai trò</th><th>Trạng thái</th><th>Cập nhật</th>'+(mg?'<th>Thao tác</th>':'')+'</tr></thead><tbody>'
   +S.users.map(x=>'<tr><td><b>'+esc(x.name)+'</b>'+(x.id===me.id?' <span class="tag view">Bạn</span>':'')+'</td><td class="mono">'+esc(x.username)+'</td><td>'+ROLES[x.role].name+'</td><td>'+(x.active?'<span class="tag ok">Hoạt động</span>':'<span class="tag bad">Đã khóa</span>')+(x.must?' <span class="tag warn">Chờ đổi mật khẩu</span>':'')+(S.pwReqs.some(r=>r.username===x.username&&r.status==='open')?' <span class="tag view">Xin đặt lại</span>':'')+'</td><td>'+fmtDT(x.t)+'</td>'
     +(mg?'<td><div class="row"><button class="btn sm" type="button" data-ua="pw" data-id="'+x.id+'">Đặt lại mật khẩu</button><button class="btn sm" type="button" data-ua="role" data-id="'+x.id+'">Đổi vai trò</button><button class="btn sm" type="button" data-ua="lock" data-id="'+x.id+'">'+(x.active?'Khóa':'Mở khóa')+'</button></div></td>':'')+'</tr>').join('')
   +'</tbody></table></div><p class="muted" style="margin:8px 0">Quy tắc (đề xuất): mỗi người một vai trò; luôn còn ít nhất một người hoạt động có quyền quản lý phân quyền; không tự khóa hoặc đổi vai trò của chính mình; mọi thay đổi ghi nhật ký.</p>';
  if(!mg)return;
  $('#uAdd').onclick=addUserModal;bindReqs();
  $$('[data-ua]').forEach(b=>b.onclick=()=>{const x=S.users.find(y=>y.id===b.dataset.id),a=b.dataset.ua;if(a==='pw')pwResetModal(x);else if(a==='role')roleModal(x);else lockUser(x)});
}
const roleOpts=sel=>ROLE_KEYS.map(k=>'<option value="'+k+'"'+(k===sel?' selected':'')+'>'+ROLES[k].name+'</option>').join('');
const pwField=(id,label,hint)=>'<div class="field"><label for="'+id+'">'+label+' *</label><input type="password" id="'+id+'" autocomplete="off">'+errH(id)+(hint?'<div class="hint">'+hint+'</div>':'')+'</div>';
function addUserModal(){
  modal({title:'Thêm người dùng',body:'<div id="mBanner"></div><div class="field"><label for="auName">Tên hiển thị *</label><input type="text" id="auName" autocomplete="off">'+errH('auName')+'<div class="hint">3 đến 40 ký tự, không trùng tên đã có. Dùng tên giả hoặc ký hiệu.</div></div><div class="field"><label for="auUser">Tài khoản đăng nhập *</label><input type="text" id="auUser" autocomplete="off" autocapitalize="none">'+errH('auUser')+'<div class="hint">3 đến 20 ký tự gồm chữ thường, số, dấu chấm, gạch ngang hoặc gạch dưới.</div></div>'+pwField('auPw','Mật khẩu tạm','Tối thiểu 6 ký tự. Người dùng bắt buộc đổi ở lần đăng nhập đầu.')+'<div class="field"><label for="auRole">Vai trò *</label><select id="auRole">'+roleOpts('gate')+'</select></div>',
   actions:[{label:'Hủy'},{label:'Thêm',kind:'primary',onClick:async b=>{
    ['auName','auUser','auPw'].forEach(i=>setErr(i,''));const n=$('#auName').value.trim().replace(/\s+/g,' '),un=$('#auUser').value.trim().toLowerCase(),pw=$('#auPw').value;let bad=false;
    if(n.length<3||n.length>40){setErr('auName','Tên cần từ 3 đến 40 ký tự.');bad=true}else if(S.users.some(x=>x.name.toLowerCase()===n.toLowerCase())){setErr('auName','Tên này đã có. Chọn tên khác.');bad=true}
    if(!/^[a-z0-9._-]{3,20}$/.test(un)){setErr('auUser','Tài khoản cần 3 đến 20 ký tự: chữ thường, số, dấu chấm, gạch ngang, gạch dưới.');bad=true}else if(S.users.some(x=>x.username===un)){setErr('auUser','Tài khoản này đã có. Chọn tài khoản khác.');bad=true}
    if(pw.length<6||pw.length>64){setErr('auPw','Mật khẩu cần từ 6 đến 64 ký tự.');bad=true}
    if(bad)return focusErr();
    const role=$('#auRole').value,nph0=await H(un,pw);
    try{await busy(b,()=>simulate(()=>{S.users.push({id:'U'+(S.uSeq++),name:n,username:un,ph:nph0,must:true,role,active:true,t:now()});audit('USER_ADD',un,n+' · '+ROLES[role].name)}));closeModal();toast('Đã thêm '+n);renderChrome();renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
}
function pwResetModal(x){
  modal({title:'Đặt lại mật khẩu · '+x.name,body:'<div id="mBanner"></div>'+(x.id===S.userId?banner('warn','Đây là tài khoản của bạn. Dùng nút Đổi mật khẩu ở góc trên.'):'<p class="muted">Tài khoản <b class="mono">'+esc(x.username)+'</b>. Mật khẩu không được ghi vào nhật ký.</p>')+pwField('prPw','Mật khẩu mới','Tối thiểu 6 ký tự.'),
   actions:[{label:'Hủy'},{label:'Đặt lại',kind:'primary',onClick:async b=>{
    setErr('prPw','');const pw=$('#prPw').value;
    if(x.id===S.userId){setErr('prPw','Không đặt lại mật khẩu của chính mình ở đây. Dùng Đổi mật khẩu.');return focusErr()}
    if(pw.length<6||pw.length>64){setErr('prPw','Mật khẩu cần từ 6 đến 64 ký tự.');return focusErr()}
    const nph=await H(x.username,pw);
    try{await busy(b,()=>simulate(()=>{x.ph=nph;x.must=true;x.t=now();delete S.fails[x.username];S.pwReqs.forEach(r=>{if(r.username===x.username&&r.status==='open')r.status='done'});audit('USER_PW',x.username,'Quản lý đặt lại mật khẩu (phải đổi ở lần đăng nhập sau)')}));closeModal();toast('Đã đặt lại mật khẩu của '+x.name);renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
}
function changePwModal(){
  const cu=curUser();
  modal({title:'Đổi mật khẩu',body:'<div id="mBanner"></div>'+pwField('cpOld','Mật khẩu hiện tại')+pwField('cpNew','Mật khẩu mới','Tối thiểu 6 ký tự, khác mật khẩu cũ.')+pwField('cpNew2','Nhập lại mật khẩu mới'),
   actions:[{label:'Hủy'},{label:'Đổi mật khẩu',kind:'primary',onClick:async b=>{
    ['cpOld','cpNew','cpNew2'].forEach(i=>setErr(i,''));const o=$('#cpOld').value,n=$('#cpNew').value,n2=$('#cpNew2').value;let bad=false;
    if(await H(cu.username,o)!==cu.ph){setErr('cpOld','Mật khẩu hiện tại không đúng.');bad=true}
    if(n.length<6||n.length>64){setErr('cpNew','Mật khẩu cần từ 6 đến 64 ký tự.');bad=true}else if(n===o){setErr('cpNew','Mật khẩu mới phải khác mật khẩu cũ.');bad=true}
    if(n2!==n){setErr('cpNew2','Hai lần nhập chưa giống nhau.');bad=true}
    if(bad)return focusErr();
    const nph=await H(cu.username,n);
    try{await busy(b,()=>simulate(()=>{cu.ph=nph;cu.must=false;cu.t=now();audit('PW_CHANGE',cu.username,'Tự đổi mật khẩu')}));closeModal();toast('Đã đổi mật khẩu')}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
}
function roleModal(x){
  modal({title:'Đổi vai trò · '+x.name,body:'<div id="mBanner"></div><p class="muted">Vai trò hiện tại: <b>'+ROLES[x.role].name+'</b>. Quyền mới có hiệu lực ngay.</p><div class="field"><label for="rmRole">Vai trò mới *</label><select id="rmRole">'+roleOpts(x.role)+'</select>'+errH('rmRole')+'</div>',
   actions:[{label:'Hủy'},{label:'Đổi vai trò',kind:'primary',onClick:async b=>{
    setErr('rmRole','');const nr=$('#rmRole').value;
    if(nr===x.role){setErr('rmRole','Chọn vai trò khác vai trò hiện tại.');return focusErr()}
    if(x.id===S.userId){setErr('rmRole','Không thể tự đổi vai trò của tài khoản đang dùng. Nhờ người khác thực hiện.');return focusErr()}
    if(x.active&&canIn(S.matrix,x.role,'users.manage')&&!canIn(S.matrix,nr,'users.manage')&&activeAdmins(x.id)===0){setErr('rmRole','Đây là người cuối cùng có quyền quản lý phân quyền. Phải còn ít nhất một người.');return focusErr()}
    try{await busy(b,()=>simulate(()=>{const o=x.role;x.role=nr;x.t=now();audit('USER_ROLE',x.name,ROLES[o].name+' → '+ROLES[nr].name)}));closeModal();toast('Đã đổi vai trò của '+x.name);renderChrome();renderMain()}
    catch(e){$('#mBanner').innerHTML=banner('bad',NETMSG)}
   }}]});
}
function lockUser(x){
  if(x.active){
    if(x.id===S.userId){toast('Không thể tự khóa tài khoản đang dùng.','bad');return}
    if(canIn(S.matrix,x.role,'users.manage')&&activeAdmins(x.id)===0){toast('Đây là người cuối cùng có quyền quản lý phân quyền, không thể khóa.','bad');return}
  }
  const doIt=async b=>{try{await busy(b,()=>simulate(()=>{x.active=!x.active;x.t=now();audit(x.active?'USER_UNLOCK':'USER_LOCK',x.name,ROLES[x.role].name)}));closeModal();toast(x.active?'Đã mở khóa '+x.name:'Đã khóa '+x.name);renderChrome();renderMain()}catch(e){const mb=$('#mBanner');if(mb)mb.innerHTML=banner('bad',NETMSG);else toast('Chưa lưu được (mất kết nối mô phỏng)','bad')}};
  if(!x.active){const t=document.createElement('button');t.className='btn';t.style.display='none';document.body.append(t);doIt(t).finally(()=>t.remove());return}
  modal({title:'Khóa tài khoản?',body:'<div id="mBanner"></div><p>Khóa <b>'+esc(x.name)+'</b> ('+ROLES[x.role].name+'). Người này sẽ không dùng được chức năng nào cho đến khi được mở khóa. Dữ liệu và nhật ký cũ vẫn được giữ.</p>',actions:[{label:'Hủy'},{label:'Khóa tài khoản',kind:'danger',onClick:doIt}]});
}
function matrixChanges(d){const c=[];ROLE_KEYS.forEach(r=>PERMS.forEach(pm=>{const a=canIn(S.matrix,r,pm[0]),b=canIn(d,r,pm[0]);if(a!==b)c.push({r,p:pm,on:b})}));return c}
function paintMatrix(mg){
  const u=UI.users,d=u.draft,ch=matrixChanges(d);let rows='',g='';
  PERMS.forEach(pm=>{
    if(pm[2]!==g){g=pm[2];rows+='<tr><td colspan="4" style="background:var(--bg);font-weight:600">'+g+'</td></tr>'}
    rows+='<tr><td>'+pm[1]+'</td>'+ROLE_KEYS.map(r=>{
      const on=canIn(d,r,pm[0]),was=canIn(S.matrix,r,pm[0]),lock=r==='mgr';
      return '<td style="text-align:center'+(on!==was?';background:var(--warn-soft)':'')+'"><input type="checkbox" data-r="'+r+'" data-p="'+pm[0]+'" aria-label="'+ROLES[r].name+': '+pm[1]+'"'+(on?' checked':'')+(!mg||lock?' disabled':'')+(lock?' title="Quản lý bãi luôn có đầy đủ quyền, không chỉnh được"':'')+'></td>'}).join('')+'</tr>'});
  const sum=ROLE_KEYS.map(r=>{const items=SCREENS.map(sc=>({sc,v:permFor(r,sc,d)})).filter(x=>x.v!=='none');return '<div class="card" style="padding:12px"><b>'+ROLES[r].name+'</b><p style="margin:6px 0 0;font-size:13.5px">'+items.map(x=>esc(x.sc.label)+(x.v==='view'&&x.sc.id!=='docs'?' <span class="muted">(xem)</span>':'')).join(' · ')+'</p></div>'}).join('');
  $('#uBody').innerHTML=(mg?'':banner('info','Bạn chỉ xem ma trận quyền. Chỉ người có quyền quản lý phân quyền (mặc định: Quản lý bãi) được sửa.'))
   +(mg?'<div class="row" style="margin-bottom:10px"><button class="btn" type="button" id="rlAdd">Thêm vai trò</button>'+(S.customRoles.length?'<button class="btn" type="button" id="rlDel">Xóa vai trò đã tạo</button>':'')+'</div>':'')
   +'<p class="muted" style="margin:0 0 10px">Tick để cấp quyền cho vai trò. Bật quyền sửa sẽ tự bật quyền xem tương ứng; tắt quyền xem sẽ tắt các quyền phụ thuộc. Thay đổi chỉ có hiệu lực sau khi bấm Lưu.</p><div class="tw"><table><thead><tr><th>Quyền</th>'+ROLE_KEYS.map(r=>'<th style="text-align:center">'+ROLES[r].name+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>'
   +'<div id="mxBanner" style="margin-top:12px"></div>'
   +(mg?'<div class="row" style="margin:12px 0"><button class="btn primary" type="button" id="mxSave"'+(ch.length?'':' disabled')+'>Lưu thay đổi'+(ch.length?' ('+ch.length+')':'')+'</button><button class="btn" type="button" id="mxCancel"'+(ch.length?'':' disabled')+'>Hủy thay đổi</button><button class="btn ghost" type="button" id="mxDef">Về mặc định đề xuất</button></div>':'')
   +'<h2 style="margin:18px 0 8px;font-size:22px">Màn hình mỗi vai trò truy cập được'+(ch.length?' (theo thay đổi đang chọn)':'')+'</h2><div class="grid3" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">'+sum+'</div>';
  $$('#uBody [data-p]').forEach(c=>c.onchange=()=>{const r=c.dataset.r,p=c.dataset.p;d[r]=togglePerm(d[r],p,c.checked);paintMatrix(mg);const n=document.querySelector('#uBody [data-r="'+r+'"][data-p="'+p+'"]');if(n)n.focus()});
  if(!mg)return;
  $('#rlAdd').onclick=roleAddModal;const rd=$('#rlDel');if(rd)rd.onclick=roleDelModal;
  $('#mxCancel').onclick=()=>{u.draft=clone(S.matrix);paintMatrix(mg)};
  $('#mxDef').onclick=()=>{u.draft=Object.assign(clone(S.matrix),clone(DEF_MATRIX));paintMatrix(mg)};
  $('#mxSave').onclick=async e=>{
    $('#mxBanner').innerHTML='';
    const c=matrixChanges(d);if(!c.length)return;
    try{await busy(e.currentTarget,()=>simulate(()=>{
      S.matrix=clone(d);
      const txt=c.map(x=>ROLES[x.r].name+': '+(x.on?'+':'−')+x.p[1]).join('; ');
      audit('PERM_UPDATE','Ma trận quyền',txt.length>240?txt.slice(0,237)+'…':txt)}));
      u.draft=null;toast('Đã lưu ma trận quyền ('+c.length+' thay đổi). Có hiệu lực ngay.');renderChrome();renderNav();renderMain()}
    catch(err){$('#mxBanner').innerHTML=banner('bad','<b>Chưa lưu.</b> '+NETMSG)}
  };
}

/* ====== UI-12 Đăng nhập ====== */
function firstScreen(){const sc=SCREENS.find(x=>x.id==='dash'&&permOf(x)!=='none')||SCREENS.find(x=>permOf(x)!=='none');return sc?sc.id:'dash'}
function login(u){
  const pf=S.prefill;S.prefill=null;S.userId=u.id;S.role=u.role;resetUI();
  const want=pf&&pf.u===u.username?SCREENS.find(x=>x.id===pf.go):null;
  S.view=want&&permOf(want)!=='none'?want.id:firstScreen();
  audit('LOGIN',u.username,ROLES[u.role].name);lastAct=Date.now();
  renderChrome();renderNav();renderMain();toast('Xin chào '+u.name);
}
function logout(){
  const u=curUser();if(u)audit('LOGOUT',u.username,ROLES[u.role].name);
  S.userId=null;S.role=null;S.view='dash';closeModal();resetUI();renderChrome();renderNav();renderMain();window.scrollTo(0,0);
}
const LOGIN_ACCTS=[['nvcong01','123456'],['admin','123456'],['qlbai','123456'],['gscasang','123456']];
function renderLogin(){
  const pf=S.prefill;
  $('#main').innerHTML='<div class="login">'+loginArt()+'<form id="lgForm" novalidate><div class="mark" aria-hidden="true">P</div><h1>Quản lý bãi đỗ xe</h1><p class="muted" style="margin:6px 0 24px">Đăng nhập để bắt đầu ca làm việc.</p>'
   +(S.idleMsg?banner('warn','<b>Phiên đã hết hạn</b> vì không thao tác trong một lúc. Đăng nhập lại để tiếp tục.'):'')
   +'<div id="lgBanner"></div><div class="field"><label for="lgUser">Tài khoản</label><input type="text" id="lgUser" autocomplete="username" autocapitalize="none" spellcheck="false" value="'+esc(pf?pf.u:'')+'">'+errH('lgUser')+'</div>'
   +'<div class="field"><label for="lgPass">Mật khẩu</label><input type="password" id="lgPass" autocomplete="current-password">'+errH('lgPass')+'</div>'
   +'<label class="row" style="gap:6px;margin-bottom:14px;font-size:14px"><input type="checkbox" id="lgShow"> Hiện mật khẩu</label><button class="btn primary" type="submit" id="lgGo" style="width:100%;padding:11px">Đăng nhập</button><button class="btn ghost" type="button" id="lgForgot" style="width:100%;margin-top:8px">Quên mật khẩu?</button>'
   +'<div class="accts"><p class="muted">Tài khoản đăng nhập (bấm để điền)</p>'+LOGIN_ACCTS.map(([un,pw],i)=>{const x=S.users.find(y=>y.username===un);return x?'<button type="button" data-acct="'+i+'"><b class="mono">'+esc(un)+'</b><span class="mono">'+esc(pw)+'</span><small>'+esc(ROLES[x.role].name)+'</small></button>':''}).join('')+'</div></form>'
   +'</div>';
  $('#lgShow').onchange=e=>{$('#lgPass').type=e.target.checked?'text':'password'};
  S.idleMsg=false;
  $('#lgForgot').onclick=forgotModal;
  document.querySelectorAll('[data-acct]').forEach(b=>b.onclick=()=>{const [un,pw]=LOGIN_ACCTS[b.dataset.acct];$('#lgUser').value=un;$('#lgPass').value=pw;setErr('lgUser','');setErr('lgPass','');$('#lgGo').focus()});
  $('#lgForm').onsubmit=doLogin;
  (pf?$('#lgPass'):$('#lgUser')).focus();
}
async function doLogin(e){
  e.preventDefault();['lgUser','lgPass'].forEach(i=>setErr(i,''));$('#lgBanner').innerHTML='';
  const un=$('#lgUser').value.trim().toLowerCase(),pw=$('#lgPass').value;let bad=false;
  if(!un){setErr('lgUser','Nhập tài khoản.');bad=true}
  if(!pw){setErr('lgPass','Nhập mật khẩu.');bad=true}
  if(bad)return focusErr();
  const f=S.fails[un];
  if(f&&Date.now()<f.until){$('#lgBanner').innerHTML=banner('bad','Đã nhập sai nhiều lần. Thử lại sau '+Math.ceil((f.until-Date.now())/1000)+' giây.');return}
  try{
    const ph=await H(un,pw);
    const r=await busy($('#lgGo'),()=>simulate(()=>{
      const u=S.users.find(x=>x.username===un);
      if(!u||u.ph!==ph){const ff=S.fails[un]=S.fails[un]||{n:0,until:0};ff.n++;if(ff.n>=5){ff.n=0;ff.until=Date.now()+30000;return{err:'wait'}}return{err:'bad',left:5-ff.n}}
      if(!u.active)return{err:'locked'};
      delete S.fails[un];return{user:u};
    },600));
    if(r.user)return login(r.user);
    $('#lgPass').value='';
    $('#lgBanner').innerHTML=r.err==='locked'?banner('bad','<b>Tài khoản đã bị khóa.</b> Liên hệ Quản lý bãi để mở khóa.')
      :r.err==='wait'?banner('bad','Đã nhập sai 5 lần. Thử lại sau 30 giây.')
      :banner('bad','Tài khoản hoặc mật khẩu không đúng. Còn '+r.left+' lần thử trước khi bị chặn tạm.');
    $('#lgPass').focus();
  }catch(err){$('#lgBanner').innerHTML=banner('bad','<b>Chưa đăng nhập được.</b> Không kết nối được máy chủ (mô phỏng). Kiểm tra kết nối rồi bấm Đăng nhập lại.')}
}

/* ====== Khởi động ====== */
seed();renderChrome();renderNav();renderMain();
setInterval(()=>{const e=$('#clk');if(e)e.textContent=fmtDT(now())},15000);
})();
