import test from 'node:test';
import assert from 'node:assert/strict';
import { create } from '../src/index.js';
class Node { constructor(tag, doc){this.tagName=tag;this.ownerDocument=doc;this.attributes={};this.children=[];this.parentNode=null;this.textContent='';this.listeners={};} setAttribute(k,v){this.attributes[k]=String(v)} getAttribute(k){return this.attributes[k]??null} append(...xs){for(const x of xs){x.parentNode=this;this.children.push(x)}} appendChild(x){this.append(x);return x} replaceChildren(...xs){this.children=[];this.append(...xs)} addEventListener(k,fn){(this.listeners[k]??=[]).push(fn)} remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(x=>x!==this)} }
const doc={createElementNS(ns,tag){return new Node(tag,doc)}};
function fixture(){const container=new Node('div',doc);container.ownerDocument=doc;return container}
const graph={nodes:[{id:'a',label:'Alpha',x:100,y:100},{id:'b',label:'Beta',x:350,y:100}],edges:[{from:'a',to:'b',label:'next',animated:true}]};
test('creates SVG graph with edge and nodes',()=>{const c=fixture();const d=create({container:c,...graph});assert.equal(c.children.length,1);assert.equal(d.element.tagName,'svg');assert.equal(d.element.children[1].children.length,2);assert.equal(d.element.children[2].children.length,2)});
test('select returns matching node',()=>{const d=create({container:fixture(),...graph});assert.equal(d.select('b').getAttribute('data-node-id'),'b');assert.equal(d.select('missing'),null)});
test('rejects dangling edges',()=>{assert.throws(()=>create({container:fixture(),nodes:graph.nodes,edges:[{from:'a',to:'z'}]}),/existing/)});
test('rejects duplicate ids',()=>{assert.throws(()=>create({container:fixture(),nodes:[graph.nodes[0],graph.nodes[0]],edges:[]}),/Duplicate/)});
test('updates graph and removes svg on destroy',()=>{const c=fixture();const d=create({container:c,...graph});d.update({nodes:[{id:'x',x:10,y:10}],edges:[]});assert.equal(d.select('x').getAttribute('data-node-id'),'x');d.destroy();assert.equal(c.children.length,0);assert.throws(()=>d.update({}),/destroyed/)});
test('requires a container',()=>{assert.throws(()=>create({}),/container/)});
test('node labels are assigned as text, not markup',()=>{const d=create({container:fixture(),nodes:[{id:'x',label:'<script>alert(1)</script>',x:1,y:1}],edges:[]});assert.equal(d.element.children[2].children[0].children[1].textContent,'<script>alert(1)</script>')});
