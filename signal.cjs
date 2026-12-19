const {MetricType,decodeMetrics}=require('@smartspectra/node-sdk')
const {presage}=require('@smartspectra/node-sdk/messages')
const options={requestedMetrics:[MetricType.EXPRESSIONS],enableTelemetry:false,enableAccumulatedOutput:false}
function gate(){
 let last=-Infinity, since=null, armed=false
 return buffer=>{
  let hit=false, value=null
  for(const item of decodeMetrics(buffer).face?.expression??[]){
   const t=Number(item.timestamp)
   if(!Number.isSafeInteger(t)||t<=last)continue
   if(t-last>650000){since=null;armed=false}
   last=t
   const score=item.scores.find(s=>s.type===presage.smartspectra.ExpressionType.HAPPY)?.confidence
   if(!item.stable||!(score>=0&&score<=100)){since=null;armed=false;continue}
   value=Math.round(score)
   if(score<35)armed=true
   if(score<70||!armed){since=null;continue}
   since??=t
   if(t-since>=400000){hit=true;armed=false;since=null}
  }
  return {hit,value}
 }
}
module.exports={options,gate}
