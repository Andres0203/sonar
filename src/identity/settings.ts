export type Theme='system'|'light'|'dark';
export type Identity={version:1;name:string;secondName:string;theme:Theme};
export const DEFAULT_IDENTITY:Identity={version:1,name:'Sasha',secondName:'Nieve',theme:'system'};
const petName=(value:unknown)=>typeof value==='string'?value.trim().slice(0,30):'';
export function mascotLabel(identity:Identity):string{
  return [identity.name,identity.secondName].filter(Boolean).join(' y ')||'Tus compañeras';
}
export function validateIdentity(value:unknown):Identity{
  if(!value||typeof value!=='object')return DEFAULT_IDENTITY;
  const v=value as Partial<Identity>;
  return {version:1,name:petName(v.name)||DEFAULT_IDENTITY.name,secondName:petName(v.secondName)||DEFAULT_IDENTITY.secondName,theme:['system','light','dark'].includes(v.theme??'')?v.theme!:DEFAULT_IDENTITY.theme};
}
export function readIdentity(){try{return validateIdentity(JSON.parse(localStorage.getItem('sonar-identity')??'null'));}catch{return DEFAULT_IDENTITY}}
export function writeIdentity(value:Identity){localStorage.setItem('sonar-identity',JSON.stringify(validateIdentity(value)));}
