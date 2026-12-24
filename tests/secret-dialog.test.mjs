import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const section=html.slice(html.indexOf('const secretOverlay ='),html.indexOf('/* =========================================================\n   SECRET ACTIONS'));
function setup(){
 const document={body:{},activeElement:null};document.activeElement=document.body;
 function el(){const set=new Set(),attrs=new Map(),handlers={};return {isConnected:true,attrs,handlers,classList:{add:k=>set.add(k),remove:k=>set.delete(k),contains:k=>set.has(k)},setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k),focus(){document.activeElement=this},addEventListener:(k,v)=>handlers[k]=v};}
 const overlay=el(),close=el(),terminal=el(),page=el(),download=el(),last=el();
 overlay.querySelectorAll=()=>[close,last];
 const els={'#secretOverlay':overlay,'#closeSecret':close,'#secretTerminal':terminal,'main.page':page};
 let keydown;const window={addEventListener:(name,fn)=>{if(name==='keydown')keydown=fn}};
 vm.runInNewContext(section,{$:s=>els[s],downloadBtn:download,document,window});
 const key=(key,mod={})=>{let prevented=false;keydown({key,preventDefault(){prevented=true},stopPropagation(){},...mod});return prevented};
 return {document,overlay,close,page,download,last,key};
}
test('dialog is named, modal and inert while closed',()=>{
 assert.match(html,/id="secretOverlay" aria-hidden="true" inert/);
 assert.match(html,/role="dialog" aria-modal="true" aria-labelledby="secretTitle"/);
});
test('opening and closing transfers focus and makes the page inert',()=>{
 const d=setup();d.download.focus();d.key('h',{ctrlKey:true});assert.equal(d.document.activeElement,d.close);assert.equal(d.page.attrs.has('inert'),true);assert.equal(d.overlay.attrs.get('aria-hidden'),'false');
 d.key('h',{ctrlKey:true});assert.equal(d.key('Escape'),true);assert.equal(d.document.activeElement,d.download);assert.equal(d.overlay.attrs.get('aria-hidden'),'true');assert.equal(d.page.attrs.has('inert'),false);
});
test('tab and shift-tab wrap within the dialog',()=>{
 const d=setup();d.key('h',{ctrlKey:true});assert.equal(d.key('Tab',{shiftKey:true}),true);assert.equal(d.document.activeElement,d.last);assert.equal(d.key('Tab'),true);assert.equal(d.document.activeElement,d.close);d.close.handlers.click();assert.equal(d.document.activeElement,d.download);
});
