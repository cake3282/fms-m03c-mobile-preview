(function (root) {
  'use strict';
  const labels={PASS:'正常',NG:'異常',NA:'不適用'};
  function addMonths(date,months){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return null;
    const [y,m,d]=date.split('-').map(Number),src=new Date(Date.UTC(y,m-1,d));
    if(src.toISOString().slice(0,10)!==date)return null;
    const t=new Date(Date.UTC(y,m-1+months,1));
    const max=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate();
    t.setUTCDate(Math.min(max,d));return t.toISOString().slice(0,10);
  }
  function pressure(asset,day){
    if(asset.template_id!=='WD-v2')return null;
    const due=addMonths(asset.lastTankChange,24);
    const invalid=!due||!asset.tankDue||asset.tankDue!==due||asset.lastTankChange>day;
    return {due,ng:invalid||day>=due,reason:invalid?'更換／到期資料缺失或不一致':day>=due?'壓力桶到期未換':'更換期限內'};
  }
  function validate(items,answers,asset,day){
    const errors=[];let filled=0,ng=0,na=0;
    for(const item of items){const a=answers[item.item_code]||{};
      const allowed=item.allow_na?['PASS','NG','NA']:['PASS','NG'];
      if(!allowed.includes(a.result)){errors.push(`${item.label}：請選擇結果`);continue;}
      filled++;if(a.result==='NG')ng++;if(a.result==='NA')na++;
      if(['NG','NA'].includes(a.result)&&!(a.note||'').trim())errors.push(`${item.label}：請填寫說明`);
      if(a.result==='NG'&&item.photo_on_ng&&!a.photo)errors.push(`${item.label}：請提供照片`);
      if(item.item_code==='WD-07'&&pressure(asset,day)?.ng&&a.result==='PASS')errors.push('壓力桶資料異常或已到期，不可判為正常');
    }
    return {errors,filled,ng,na,result:errors.length?null:ng?'NG':na===items.length?'NA':'PASS'};
  }
  const api={labels,addMonths,pressure,validate};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FMSCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);
