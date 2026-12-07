// Count/serving weights are editable prototype estimates, not measured weights.
export type Choice = {id:string; label:string; factor:number; estimated?:boolean};
export const baseLabels:Record<string,string>={g:'克',ml:'毫升',piece:'个'};
const count=(id:string,label:string,factor:number):Choice=>({id,label,factor,estimated:true});
const preferred:Record<string,Choice>={
 cabbage:count('head','颗',800),tofu:count('box','盒',300),tomato:count('count','个',150),
 potato:count('count','个',200),carrot:count('root','根',150),cucumber:count('root','根',200),
 mushroom:count('count','个',20),pepper:count('count','个',100),onion:count('count','个',200),
 zucchini:count('root','根',300),broccoli:count('head','颗',350),spinach:count('bunch','把',200),
 lettuce:count('head','颗',300),cooked_rice:count('bowl','碗',150),eggplant:count('root','根',250),
 garlic:count('clove','瓣',5),ginger:count('chunk','块',30),scallion:count('root','根',10),
 bok_choy:count('head','颗',100),
};
export function unitChoices(id:string,base:string):Choice[]{
 const standard={id:base,label:baseLabels[base]||base,factor:1};
 if(base==='piece')return [standard,{id:'dozen',label:'打',factor:12}];
 if(base==='ml')return [standard,{id:'l',label:'升',factor:1000},count('box','盒',250)];
 const options=[standard,{id:'kg',label:'千克',factor:1000},{id:'jin',label:'斤（500克）',factor:500}];
 if(preferred[id])return [preferred[id],...options];
 return [...options,count('pack','包',250)];
}
export function toBase(quantity:number,factor:number){return Math.round((quantity*factor+Number.EPSILON)*100)/100;}
