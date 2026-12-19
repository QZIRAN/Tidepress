const test=require('node:test'),assert=require('node:assert/strict')
const {Metrics}=require('@smartspectra/node-sdk/messages')
const {gate,options}=require('./signal.cjs')
const packet=(ms,confidence,stable=true)=>Metrics.encode({face:{expression:[{timestamp:ms*1000,stable,scores:[{type:5,confidence}]}]}}).finish()
test('synthetic protobuf • release required, sustained only, one press per hold',()=>{
 const read=gate()
 const sequence=[90,90,90,10,85,85,85,85,10,85,85,85]
 assert.deepEqual(sequence.map((s,i)=>read(packet(i*200,s)).hit),sequence.map((_,i)=>i===6||i===11))
})
test('synthetic protobuf • stale, unstable, replay and missing data',()=>{
 const read=gate()
 for(const p of [packet(0,0),packet(100,90),packet(400,90,false),packet(550,90),packet(600,1),packet(700,99),packet(700,99),packet(1800,99),Buffer.alloc(0)])assert.equal(read(p).hit,false)
 assert.deepEqual(options.requestedMetrics,[14])
 assert.equal(options.enableTelemetry,false)
})
