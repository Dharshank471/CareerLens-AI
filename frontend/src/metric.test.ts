import {expect,test} from 'vitest'
import {difference} from './metric'
test('scenario delta in points',()=>expect(difference(62.4,70)).toBe('-7.60'))
