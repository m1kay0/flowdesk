import {test,expect} from 'vitest';
import {en,ru} from './i18n';
test('locale keys match',()=>expect(Object.keys(ru).sort()).toEqual(Object.keys(en).sort()));
