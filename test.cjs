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
 for(const p of [packet(0,0),packet(100,90),packet(400,90,false),packet(550,90),packet(600,1),packet(700,99),packet(700,99),packet(1800,99),Buffer.alloc(0)])assert.ok(!read(p)?.hit)
 assert.deepEqual(options.requestedMetrics,[14])
 assert.equal(options.enableTelemetry,false)
})

test('hold state survives duplicates, resets on bad data and requires a new release',()=>{
 const read=gate()
 assert.equal(read(packet(0,85)).phase,'release')
 assert.equal(read(packet(100,10)).phase,'ready')
 assert.equal(read(packet(200,90)).phase,'holding')
 assert.equal(read(packet(200,90)),null)
 assert.equal(read(Buffer.alloc(0)),null)
 assert.equal(read(packet(400,90,false)).phase,'waiting')
 assert.equal(read(packet(600,90)).phase,'release')
 assert.equal(read(packet(700,34)).phase,'ready')
 assert.equal(read(packet(800,70)).phase,'holding')
 assert.equal(read(packet(1199,70)).hit,false)
 assert.equal(read(packet(1200,70)).hit,true)
})
test('an arrival gap cancels a hold even when sample timestamps are close',()=>{
 let clock=0
 const read=gate(()=>clock)
 read(packet(0,10))
 read(packet(100,85))
 clock=1500
 assert.deepEqual(read(packet(500,85)),{hit:false,phase:'release'})
 assert.equal(read(packet(600,20)).phase,'ready')
 assert.equal(read(packet(700,85)).phase,'holding')
 assert.deepEqual(read(packet(1100,85)),{hit:true,phase:'release'})
})
test('decoder drops all numeric measurements and malformed confidence fails closed',()=>{
 const read=gate()
 for(const [i,score] of [0,2,50,89,99,NaN,Infinity,101,-1].entries()){
  const state=read(packet(i*100,score))
  assert.deepEqual(Object.keys(state).sort(),['hit','phase'])
  if(!(score>=0&&score<=100))assert.deepEqual(state,{hit:false,phase:'waiting'})
 }
})
