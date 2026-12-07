import {useState} from 'react';
import {baseLabels,unitChoices,toBase} from './quantityUnits';
export default function QuantityInput({id,base,value,onChange,label,disabled=false}:{id:string;base:string;value:number|string;onChange:(value:string)=>void;label:string;disabled?:boolean}){
 const choices=unitChoices(id,base);
 const [selected,setSelected]=useState(choices[0].id);
 const choice=choices.find(x=>x.id===selected)||choices[0];
 const [factors,setFactors]=useState<Record<string,string>>({});
 const factorText=factors[choice.id]??String(choice.factor);
 const factor=Number(factorText);
 const validFactor=Number.isFinite(factor)&&factor>0;
 const [draft,setDraft]=useState<{baseValue:string;text:string}|null>(null);
 const shown=draft&&draft.baseValue===String(value)?draft.text:value===''||!validFactor?'':String(Number((Number(value)/factor).toFixed(4)));
 function change(text:string,f= factor){
  const n=Number(text);const valid=text!==''&&Number.isFinite(n)&&n>=0&&Number.isFinite(f)&&f>0;
  const next=valid?String(toBase(n,f)):'';
  setDraft({baseValue:next,text});onChange(next);
 }
 return <div className="multi-quantity">
  <div className="quantity-controls"><input aria-label={label} type="number" min="0" step="any" disabled={disabled} value={shown} onChange={e=>change(e.target.value)}/>
  <select aria-label={label+'单位'} disabled={disabled} value={choice.id} onChange={e=>{setSelected(e.target.value);setDraft(null);}}>{choices.map((u,i)=><option key={u.id} value={u.id}>{u.label}{i===0?'（推荐）':''}</option>)}</select></div>
  {choice.estimated&&<label className="conversion-hint">估算换算：每{choice.label}<input aria-label={label+'每单位换算'} type="number" min="0.01" step="any" disabled={disabled} value={factorText} onChange={e=>{setFactors({...factors,[choice.id]:e.target.value});change(shown,Number(e.target.value));}}/>{baseLabels[base]}，可按实物修改</label>}
  {value!==''&&choice.id!==base&&<small className="subtle">{choice.estimated?'约合':'合计'} {value} {baseLabels[base]} · 按此用量规划和扣减</small>}
  {base==='piece'&&value!==''&&!Number.isInteger(Number(value))&&<small role="alert">鸡蛋库存请填写整数个。</small>}
 </div>;
}
