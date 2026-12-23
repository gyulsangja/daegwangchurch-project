import {z} from 'zod';
import {attendanceBatch,attendanceQuery} from './ministry-pastoral';
const year=z.number().int().min(1900).max(2200);
const scope={organizationId:z.string().trim().min(1).max(100),year};
export const unitRequest=z.discriminatedUnion('action',[
 z.strictObject({action:z.literal('list')}),
 z.strictObject({action:z.literal('registry')}),
 z.strictObject({action:z.literal('finance'),year}),
 z.strictObject({action:z.literal('minutes'),...scope,page:z.number().int().min(0).max(10000)}),
 z.strictObject({action:z.literal('detail'),...scope,id:z.uuid()}),
 z.strictObject({action:z.literal('write'),...scope,id:z.uuid().optional(),version:z.number().int().nonnegative(),title:z.string().trim().min(1).max(100),date:z.iso.date(),body:z.string().trim().min(1).max(12000),published:z.boolean()}),
 attendanceQuery.extend({...scope,action:z.literal('roster')}),
 attendanceBatch.extend({...scope,action:z.literal('save')})
]).refine(p=>!('date' in p)||Number(p.date.slice(0,4))===p.year);
export type UnitRequest=z.input<typeof unitRequest>;
export type Unit={id:string;year:number;name:string;officer:boolean};
export type Minute={id:string;version:number;date:string;title:string;body:string;published:boolean};
export type Roll={revision:number;rows:{memberId:string;name:string;value:z.infer<typeof attendanceBatch>['rows'][number]['value']}[]};