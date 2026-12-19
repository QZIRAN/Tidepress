const {MetricType,decodeMetrics}=require('@smartspectra/node-sdk')
const {presage}=require('@smartspectra/node-sdk/messages')
const options={requestedMetrics:[MetricType.EXPRESSIONS],enableTelemetry:false,enableAccumulatedOutput:false}
function gate(now=()=>performance.now()){
 let last=-Infinity, since=null, armed=false, received=-Infinity
 return buffer=>{
  const arrival=now()
  // Packet time alone cannot detect a stalled transport replaying a short hold.
  if(arrival-received>=1500){since=null;armed=false}
  let hit=false, valid=false, fresh=false
  for(const item of decodeMetrics(buffer).face?.expression??[]){
   const t=Number(item.timestamp)
   if(!Number.isSafeInteger(t)||t<=last)continue
   fresh=true
   valid=false
   if(t-last>650000){since=null;armed=false}
   last=t
   const score=item.scores.find(s=>s.type===presage.smartspectra.ExpressionType.HAPPY)?.confidence
   if(!item.stable||!(score>=0&&score<=100)){since=null;armed=false;continue}
   valid=true
   if(score<35)armed=true
   if(score<70||!armed){since=null;continue}
   since??=t
   if(t-since>=400000){hit=true;armed=false;since=null}
  }
  // Empty and repeated packets do not change the renderer's hold timer.
  if(!fresh)return null
  received=arrival
  const phase=!valid?'waiting':since!==null?'holding':armed?'ready':'release'
  return {hit,phase}
 }
}
module.exports={options,gate}
