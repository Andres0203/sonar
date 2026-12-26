import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateIdentity,DEFAULT_IDENTITY,mascotLabel} from '../src/identity/settings';
test('identity preferences validate name, length and theme',()=>{
  assert.deepEqual(validateIdentity(null),DEFAULT_IDENTITY);
  assert.deepEqual(validateIdentity({name:'  Luna  ',theme:'dark'}),{version:1,name:'Luna',secondName:'Nieve',theme:'dark'});
  assert.equal(validateIdentity({name:'',theme:'alien'}).theme,'system');
  assert.equal(validateIdentity({name:'x'.repeat(80)}).name.length,30);
});

test('two mascots have independent names and old preferences retain their first name',()=>{
  const pair=validateIdentity({version:1,name:'Luna',secondName:' Nube ',theme:'dark'});
  assert.equal(mascotLabel(pair),'Luna y Nube');
  assert.equal(mascotLabel(DEFAULT_IDENTITY),'Sasha y Nieve');
  assert.equal(mascotLabel(validateIdentity({name:'Luna'})),'Luna y Nieve');
  assert.equal(validateIdentity({secondName:42}).secondName,'Nieve');
  assert.equal(validateIdentity({secondName:'x'.repeat(80)}).secondName.length,30);
});
