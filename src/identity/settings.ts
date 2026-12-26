export type Theme='system'|'light'|'dark';
export type Identity={version:1;name:string;theme:Theme};
export const DEFAULT_IDENTITY:Identity={version:1,name:'Sonar',theme:'system'};
export function validateIdentity(value:unknown):Identity{
  if(!value||typeof value!=='object')return DEFAULT_IDENTITY;
  const v=value as Partial<Identity>;
  return {version:1,name:typeof v.name==='string'&&v.name.trim()?v.name.trim().slice(0,30):DEFAULT_IDENTITY.name,theme:['system','light','dark'].includes(v.theme??'')?v.theme!:DEFAULT_IDENTITY.theme};
}
export function readIdentity(){try{return validateIdentity(JSON.parse(localStorage.getItem('sonar-identity')??'null'));}catch{return DEFAULT_IDENTITY}}
export function writeIdentity(value:Identity){localStorage.setItem('sonar-identity',JSON.stringify(validateIdentity(value)));}
